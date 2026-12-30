import type { RoomRepository } from "@/application/ports/room-repository";
import { isRoomExpiredForGood, isRoomToken } from "@/domain/room/room";
import { toSnapshot } from "./to-dto";
import type { RoomSnapshot } from "./types";

export type CloseRoomResult = { ok: true; snapshot: RoomSnapshot } | { ok: false; error: "not_found" };

/** Solo quien creó la sala la cierra; a los demás se les responde como si no existiera. Repetirlo no falla. */
export function createCloseRoom(deps: { rooms: RoomRepository; now: () => Date }) {
  return async function closeRoom(userId: string, token: string): Promise<CloseRoomResult> {
    if (!isRoomToken(token)) return { ok: false, error: "not_found" };
    const room = await deps.rooms.findByToken(token);
    if (!room || room.creatorId !== userId || isRoomExpiredForGood(room, deps.now())) {
      return { ok: false, error: "not_found" };
    }
    await deps.rooms.close(token, userId);
    const closed = await deps.rooms.findByToken(token);
    return closed ? { ok: true, snapshot: toSnapshot(closed, deps.now()) } : { ok: false, error: "not_found" };
  };
}
