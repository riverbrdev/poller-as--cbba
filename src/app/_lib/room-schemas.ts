// Validación en el borde (CLAUDE.md, regla 4) de las salas.
import { z } from "zod";
import { ROOM_MAX_OPTIONS, isRoomToken } from "@/domain/room/room";

const slug = z.string().max(120).regex(/^[a-z0-9-]+$/);
const token = z.string().refine(isRoomToken);

// El mínimo, el máximo y los repetidos los decide el caso de uso (mensaje propio); aquí solo se acota.
export const createRoomSchema = z.object({ slugs: z.array(slug).max(20) });

export const voteRoomSchema = z.object({
  token,
  // La regla del apodo está en el dominio; aquí solo se corta una entrada desmedida.
  nickname: z.string().max(100).optional(),
  selected: z.array(slug).min(1).max(ROOM_MAX_OPTIONS),
});

export const closeRoomSchema = z.object({ token });
