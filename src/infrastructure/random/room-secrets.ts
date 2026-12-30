import { createHash, randomBytes } from "node:crypto";
import type { RoomSecrets } from "@/application/ports/room-repository";

// 128 bits en base64url (22 caracteres).
const newSecret = () => randomBytes(16).toString("base64url");

export const roomSecrets: RoomSecrets = {
  newToken: newSecret,
  newGuestSecret: newSecret,
  keyHash: (token, secret) => createHash("sha256").update(`${token}:${secret}`).digest("hex"),
};
