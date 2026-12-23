// Validación en el borde (CLAUDE.md, regla 4). La normalización y la validación real
// (nombre y celular boliviano) las hace el dominio vía joinRaffle; aquí solo se acota el tamaño.
import { z } from "zod";

export const RAFFLE_FIELD_MAX_LENGTH = 200;

export const raffleFormSchema = z.object({
  fullName: z.string().max(RAFFLE_FIELD_MAX_LENGTH),
  phone: z.string().max(RAFFLE_FIELD_MAX_LENGTH),
});

export type RaffleFormInput = z.infer<typeof raffleFormSchema>;
