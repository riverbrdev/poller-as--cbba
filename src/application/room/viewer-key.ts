import type { RoomRecord, RoomSecrets } from "@/application/ports/room-repository";
import { isGuestSecret } from "@/domain/room/room";

export type RoomIdentity = {
  /** Id de la sesión, o null sin sesión. */
  userId: string | null;
  /** Valor de la cookie de invitado, o null. */
  guestSecret: string | null;
};

/** Quien creó la sala se reconoce por su cuenta; cualquier otra persona, por su cookie. */
export function viewerKeyHash(
  secrets: RoomSecrets,
  token: string,
  room: Pick<RoomRecord, "creatorId">,
  identity: RoomIdentity,
): string | null {
  if (identity.userId === room.creatorId) return secrets.keyHash(token, `user:${room.creatorId}`);
  return isGuestSecret(identity.guestSecret) ? secrets.keyHash(token, identity.guestSecret) : null;
}
