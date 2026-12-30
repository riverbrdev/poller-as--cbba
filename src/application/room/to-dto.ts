import type { MyRoomRecord, RoomRecord } from "@/application/ports/room-repository";
import { ROOM_MAX_PARTICIPANTS, isRoomExpiredForGood, roomStatus, roomWinners } from "@/domain/room/room";
import type { MyRoom, RoomSnapshot, RoomViewer } from "./types";

export function toSnapshot(room: RoomRecord, now: Date): RoomSnapshot {
  const status = roomStatus(room, now);
  const options = room.options.map((option) => ({
    slug: option.slug,
    name: option.name,
    zone: option.zone,
    category: option.category,
    photoUrl: option.photoUrl,
    mapsUrl: option.mapsUrl,
    available: option.available,
    voters: room.participants.filter((p) => p.selected.includes(option.slug)).map((p) => p.nickname),
  }));
  const tallies = options.map(({ slug, available, voters }) => ({ slug, available, voteCount: voters.length }));
  return {
    status,
    expiresAt: room.expiresAt.toISOString(),
    participantCount: room.participants.length,
    isFull: room.participants.length >= ROOM_MAX_PARTICIPANTS,
    options,
    winners: status === "closed" ? roomWinners(tallies) : [],
  };
}

export function toViewer(room: RoomRecord, userId: string | null, keyHash: string | null): RoomViewer {
  const own = keyHash ? room.participants.find((p) => p.keyHash === keyHash) : undefined;
  return {
    isCreator: userId === room.creatorId,
    nickname: own?.nickname ?? null,
    selected: own ? [...own.selected] : [],
  };
}

/** Salas que todavía existen para su dueño (las que ya deberían estar borradas no se muestran). */
export function toMyRooms(records: MyRoomRecord[], now: Date): MyRoom[] {
  return records
    .filter((room) => !isRoomExpiredForGood(room, now))
    .map((room) => ({
      token: room.token,
      status: roomStatus(room, now),
      createdAt: room.createdAt.toISOString(),
      optionNames: room.optionNames,
      participantCount: room.participantCount,
    }));
}
