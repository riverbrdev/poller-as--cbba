import type { RoomRepository, RoomSecrets } from "@/application/ports/room-repository";
import { isRoomExpiredForGood, isRoomToken } from "@/domain/room/room";
import { toSnapshot, toViewer } from "./to-dto";
import type { RoomSnapshot, RoomViewer } from "./types";
import { viewerKeyHash, type RoomIdentity } from "./viewer-key";

export type RoomView = { snapshot: RoomSnapshot; viewer: RoomViewer };

/** Solo lee: abrir o previsualizar el link no crea ni cambia nada (FR-007). */
export function createGetRoom(deps: { rooms: RoomRepository; secrets: RoomSecrets; now: () => Date }) {
  return async function getRoom(token: string, identity: RoomIdentity): Promise<RoomView | null> {
    if (!isRoomToken(token)) return null;
    const room = await deps.rooms.findByToken(token);
    const now = deps.now();
    if (!room || isRoomExpiredForGood(room, now)) return null;
    const keyHash = viewerKeyHash(deps.secrets, token, room, identity);
    return { snapshot: toSnapshot(room, now), viewer: toViewer(room, identity.userId, keyHash) };
  };
}
