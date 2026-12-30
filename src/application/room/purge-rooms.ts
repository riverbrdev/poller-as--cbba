import type { RoomRepository } from "@/application/ports/room-repository";
import { roomRetentionCutoff } from "@/domain/room/room";

/** FR-015: borra las salas (y sus participantes) 7 días después de cerradas o vencidas. */
export function createPurgeRooms(deps: { rooms: RoomRepository; now: () => Date }) {
  return async function purgeRooms(): Promise<void> {
    await deps.rooms.deleteFinishedBefore(roomRetentionCutoff(deps.now()));
  };
}
