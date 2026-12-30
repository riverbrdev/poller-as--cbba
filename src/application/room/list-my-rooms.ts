import type { RoomRepository } from "@/application/ports/room-repository";
import { toMyRooms } from "./to-dto";
import type { MyRoom } from "./types";

export function createListMyRooms(deps: { rooms: RoomRepository; now: () => Date }) {
  return async function listMyRooms(userId: string): Promise<MyRoom[]> {
    return toMyRooms(await deps.rooms.listByCreator(userId), deps.now());
  };
}
