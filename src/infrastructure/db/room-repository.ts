import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";
import type {
  CreateRoomRepositoryResult,
  MyRoomRecord,
  RoomRecord,
  RoomRepository,
  RoomVoteOutcome,
} from "@/application/ports/room-repository";
import {
  ROOM_DURATION_HOURS,
  ROOM_MAX_OPEN_PER_CREATOR,
  ROOM_MAX_PARTICIPANTS,
} from "@/domain/room/room";
import type { Db } from "./client";
import { restaurants, roomChoices, roomOptions, roomParticipants, rooms } from "./schema";

/** clock_timestamp() y no now(): una sentencia que esperó un bloqueo tiene que ver la hora real. */
const openRoom = sql`closed_at is null and expires_at > clock_timestamp()`;

function firstRow<T>(result: unknown): T | undefined {
  return (result as { rows: T[] }).rows[0];
}

/**
 * Atomicidad: el driver es neon-http (sin transacciones interactivas). `db.batch` corre las sentencias en
 * una sola transacción (read committed). La primera bloquea una fila y la segunda, que toma una foto
 * nueva después del bloqueo, ya ve lo que confirmó quien iba antes.
 */
export function createDrizzleRoomRepository(db: Db): RoomRepository {
  return {
    async create({ token, creatorId, restaurantIds }): Promise<CreateRoomRepositoryResult> {
      const picked: SQL[] = restaurantIds.map((id, index) => sql`(${id}::uuid, ${index + 1}::smallint)`);
      const [, result] = await db.batch([
        // Las creaciones de una misma persona hacen fila aquí (FR-017).
        db.execute(sql`select id from users where id = ${creatorId}::uuid for no key update`),
        db.execute(sql`
          with open_rooms as (
            select count(*)::int as total from rooms where creator_id = ${creatorId}::uuid and ${openRoom}
          ),
          picked(restaurant_id, position) as (values ${sql.join(picked, sql`, `)}),
          valid as (
            select count(*)::int as total from picked p
            join restaurants r on r.id = p.restaurant_id and r.status = 'active'
          ),
          created as (
            insert into rooms (token, creator_id, expires_at)
            select ${token}, ${creatorId}::uuid, now() + make_interval(hours => ${ROOM_DURATION_HOURS}::int)
            from open_rooms, valid
            where open_rooms.total < ${ROOM_MAX_OPEN_PER_CREATOR}::int and valid.total = ${restaurantIds.length}::int
            returning id
          ),
          options as (
            insert into room_options (room_id, restaurant_id, position)
            select created.id, picked.restaurant_id, picked.position from created, picked
          )
          select open_rooms.total as open_total, (select count(*)::int from created) as created
          from open_rooms
        `),
      ]);
      const row = firstRow<{ open_total: number; created: number }>(result);
      if (row && Number(row.created) === 1) return { ok: true };
      const full = Number(row?.open_total) >= ROOM_MAX_OPEN_PER_CREATOR;
      return { ok: false, reason: full ? "too_many_rooms" : "restaurant_unavailable" };
    },

    async findByToken(token): Promise<RoomRecord | null> {
      const [roomRows, optionRows, participantRows] = await db.batch([
        db
          .select({
            creatorId: rooms.creatorId,
            createdAt: rooms.createdAt,
            expiresAt: rooms.expiresAt,
            closedAt: rooms.closedAt,
          })
          .from(rooms)
          .where(eq(rooms.token, token)),
        db
          .select({
            slug: restaurants.slug,
            name: restaurants.name,
            zone: restaurants.zone,
            category: restaurants.category,
            photoUrl: restaurants.photoUrl,
            mapsUrl: restaurants.mapsUrl,
            status: restaurants.status,
          })
          .from(roomOptions)
          .innerJoin(rooms, eq(rooms.id, roomOptions.roomId))
          .innerJoin(restaurants, eq(restaurants.id, roomOptions.restaurantId))
          .where(eq(rooms.token, token))
          .orderBy(asc(roomOptions.position)),
        db
          .select({ keyHash: roomParticipants.keyHash, nickname: roomParticipants.nickname, slug: restaurants.slug })
          .from(roomParticipants)
          .innerJoin(rooms, eq(rooms.id, roomParticipants.roomId))
          .leftJoin(roomChoices, eq(roomChoices.participantId, roomParticipants.id))
          .leftJoin(restaurants, eq(restaurants.id, roomChoices.restaurantId))
          .where(eq(rooms.token, token))
          .orderBy(asc(roomParticipants.slot)),
      ]);
      const room = roomRows[0];
      if (!room) return null;

      const participants = new Map<string, RoomRecord["participants"][number]>();
      for (const { keyHash, nickname, slug } of participantRows) {
        const participant = participants.get(keyHash) ?? { keyHash, nickname, selected: [] };
        if (slug) participant.selected.push(slug);
        participants.set(keyHash, participant);
      }
      return {
        ...room,
        options: optionRows.map(({ status, ...option }) => ({ ...option, available: status === "active" })),
        participants: [...participants.values()],
      };
    },

    async vote({ token, keyHash, nickname, slugs }): Promise<RoomVoteOutcome> {
      const chosen: SQL[] = slugs.map((slug) => sql`(${slug}::text)`);
      const [, result] = await db.batch([
        // Todos los votos de una sala (y su cierre) hacen fila aquí: tope, apodo y cierre quedan en serie.
        db.execute(sql`select id from rooms where token = ${token} for update`),
        db.execute(sql`
          with room as (
            select id, (${openRoom}) as is_open from rooms where token = ${token}
          ),
          me as (
            select p.slot, p.nickname from room_participants p
            join room on room.id = p.room_id where p.key_hash = ${keyHash}
          ),
          chosen(slug) as (values ${sql.join(chosen, sql`, `)}),
          wanted as (
            select o.restaurant_id from room
            join room_options o on o.room_id = room.id
            join restaurants r on r.id = o.restaurant_id and r.status = 'active'
            join chosen on chosen.slug = r.slug
          ),
          verdict as (
            select room.id as room_id, case
              when not room.is_open then 'closed'
              when not exists (select 1 from me)
                and (select count(*) from room_participants p where p.room_id = room.id) >= ${ROOM_MAX_PARTICIPANTS}::int
                then 'full'
              when ${nickname}::text is null and not exists (select 1 from me) then 'nickname_required'
              when exists (
                select 1 from room_participants p
                where p.room_id = room.id and p.key_hash <> ${keyHash} and lower(p.nickname) = lower(${nickname}::text)
              ) then 'nickname_taken'
              when (select count(*) from wanted) <> ${slugs.length}::int then 'option_unavailable'
              else 'ok'
            end as outcome
            from room
          ),
          saved as (
            insert into room_participants (room_id, slot, nickname, key_hash)
            select verdict.room_id,
              coalesce(
                (select slot from me),
                (select min(free)::smallint from generate_series(1, ${ROOM_MAX_PARTICIPANTS}::int) as free
                  where not exists (
                    select 1 from room_participants p where p.room_id = verdict.room_id and p.slot = free
                  ))
              ),
              coalesce(${nickname}::text, (select nickname from me)),
              ${keyHash}
            from verdict where verdict.outcome = 'ok'
            on conflict (room_id, key_hash) do update set nickname = excluded.nickname
            returning id, room_id
          ),
          removed as (
            delete from room_choices
            where participant_id in (select id from saved)
              and restaurant_id not in (select restaurant_id from wanted)
          ),
          added as (
            insert into room_choices (participant_id, restaurant_id, room_id)
            select saved.id, wanted.restaurant_id, saved.room_id from saved, wanted
            on conflict (participant_id, restaurant_id) do nothing
          )
          select outcome from verdict
        `),
      ]);
      return firstRow<{ outcome: RoomVoteOutcome }>(result)?.outcome ?? "not_found";
    },

    async close(token, creatorId) {
      // El UPDATE bloquea la fila, así que espera a los votos en curso y deja fuera a los siguientes.
      await db
        .update(rooms)
        .set({ closedAt: sql`clock_timestamp()` })
        .where(and(eq(rooms.token, token), eq(rooms.creatorId, creatorId), openRoom));
    },

    async listByCreator(creatorId): Promise<MyRoomRecord[]> {
      const [roomRows, nameRows, countRows] = await db.batch([
        db
          .select({
            token: rooms.token,
            createdAt: rooms.createdAt,
            expiresAt: rooms.expiresAt,
            closedAt: rooms.closedAt,
          })
          .from(rooms)
          .where(eq(rooms.creatorId, creatorId))
          .orderBy(desc(rooms.createdAt), desc(rooms.id)),
        db
          .select({ token: rooms.token, name: restaurants.name })
          .from(roomOptions)
          .innerJoin(rooms, eq(rooms.id, roomOptions.roomId))
          .innerJoin(restaurants, eq(restaurants.id, roomOptions.restaurantId))
          .where(eq(rooms.creatorId, creatorId))
          .orderBy(asc(roomOptions.position)),
        db
          .select({ token: rooms.token, total: sql<number>`count(*)::int` })
          .from(roomParticipants)
          .innerJoin(rooms, eq(rooms.id, roomParticipants.roomId))
          .where(eq(rooms.creatorId, creatorId))
          .groupBy(rooms.token),
      ]);
      const counts = new Map(countRows.map((row) => [row.token, Number(row.total)]));
      return roomRows.map((room) => ({
        ...room,
        optionNames: nameRows.filter((row) => row.token === room.token).map((row) => row.name),
        participantCount: counts.get(room.token) ?? 0,
      }));
    },

    async deleteFinishedBefore(cutoff) {
      // least() ignora los NULL: sin cierre manual manda el vencimiento.
      await db.delete(rooms).where(sql`least(${rooms.closedAt}, ${rooms.expiresAt}) < ${cutoff.toISOString()}::timestamptz`);
    },
  };
}
