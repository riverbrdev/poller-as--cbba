import type { FoodCategory } from "../restaurant/category";

/** Premio del sorteo: 100 pollos, uno por persona, con 48 horas para reclamarlo. */
/** El sorteo es de pollos: solo cuentan las calificaciones de locales de esta categoría (spec 006, FR-013). */
export const RAFFLE_CATEGORY: FoodCategory = "chicken";

export const RAFFLE_PRIZE_COUNT = 100;
export const RAFFLE_CLAIM_HOURS = 48;

const MS_PER_HOUR = 60 * 60 * 1000;

/** Fecha límite para reclamar un premio sorteado en `drawnAt`. */
export function claimDeadlineFrom(drawnAt: Date): Date {
  return new Date(drawnAt.getTime() + RAFFLE_CLAIM_HOURS * MS_PER_HOUR);
}

export type RaffleWinnerStatus = "pending" | "claimed" | "expired";

/** Estado derivado: reclamado gana sobre vencido; el plazo vence exactamente en la fecha límite. */
export function winnerStatus(
  winner: { claimedAt: Date | null; claimDeadlineAt: Date },
  now: Date,
): RaffleWinnerStatus {
  if (winner.claimedAt !== null) return "claimed";
  return now.getTime() >= winner.claimDeadlineAt.getTime() ? "expired" : "pending";
}
