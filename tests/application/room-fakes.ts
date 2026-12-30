import type {
  MyRoomRecord,
  RoomOptionRecord,
  RoomRecord,
  RoomRepository,
  RoomSecrets,
} from "@/application/ports/room-repository";
import {
  ROOM_DURATION_HOURS,
  ROOM_MAX_OPEN_PER_CREATOR,
  ROOM_MAX_PARTICIPANTS,
  roomStatus,
} from "@/domain/room/room";

export function createFakeRoomSecrets(): RoomSecrets {
  let count = 0;
  const next = (prefix: string) => `${prefix}${String(++count).padStart(22 - prefix.length, "0")}`;
  return {
    newToken: () => next("token"),
    newGuestSecret: () => next("guest"),
    keyHash: (token, secret) => `${token}|${secret}`,
  };
}

/** Repositorio en memoria con las mismas reglas que la base. `catalog` va por id de local. */
export function createFakeRoomRepository(
  catalog: Map<string, RoomOptionRecord>,
  now: () => Date,
): RoomRepository & { rooms: Map<string, RoomRecord> } {
  const rooms = new Map<string, RoomRecord>();
  const mine = (creatorId: string) => [...rooms].filter(([, room]) => room.creatorId === creatorId);

  return {
    rooms,
    async create({ token, creatorId, restaurantIds }) {
      const open = mine(creatorId).filter(([, room]) => roomStatus(room, now()) === "open");
      if (open.length >= ROOM_MAX_OPEN_PER_CREATOR) return { ok: false, reason: "too_many_rooms" };
      const options = restaurantIds.flatMap((id) => catalog.get(id) ?? []);
      if (options.length !== restaurantIds.length) return { ok: false, reason: "restaurant_unavailable" };
      rooms.set(token, {
        creatorId,
        createdAt: now(),
        expiresAt: new Date(now().getTime() + ROOM_DURATION_HOURS * 3_600_000),
        closedAt: null,
        options,
        participants: [],
      });
      return { ok: true };
    },
    async findByToken(token) {
      return rooms.get(token) ?? null;
    },
    async vote({ token, keyHash, nickname, slugs }) {
      const room = rooms.get(token);
      if (!room) return "not_found";
      if (roomStatus(room, now()) === "closed") return "closed";
      const own = room.participants.find((p) => p.keyHash === keyHash);
      if (!own && room.participants.length >= ROOM_MAX_PARTICIPANTS) return "full";
      if (!own && !nickname) return "nickname_required";
      const taken = room.participants.some(
        (p) => p.keyHash !== keyHash && p.nickname.toLowerCase() === nickname?.toLowerCase(),
      );
      if (taken) return "nickname_taken";
      if (!slugs.every((slug) => room.options.some((o) => o.slug === slug && o.available))) return "option_unavailable";
      if (own) {
        own.nickname = nickname ?? own.nickname;
        own.selected = slugs;
      } else {
        room.participants.push({ keyHash, nickname: nickname as string, selected: slugs });
      }
      return "ok";
    },
    async close(token, creatorId) {
      const room = rooms.get(token);
      if (room && room.creatorId === creatorId && roomStatus(room, now()) === "open") room.closedAt = now();
    },
    async listByCreator(creatorId): Promise<MyRoomRecord[]> {
      return mine(creatorId)
        .reverse()
        .map(([token, room]) => ({
          token,
          createdAt: room.createdAt,
          expiresAt: room.expiresAt,
          closedAt: room.closedAt,
          optionNames: room.options.map((o) => o.name),
          participantCount: room.participants.length,
        }));
    },
    async deleteFinishedBefore(cutoff) {
      for (const [token, room] of rooms) {
        if ((room.closedAt ?? room.expiresAt) < cutoff) rooms.delete(token);
      }
    },
  };
}
