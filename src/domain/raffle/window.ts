/**
 * Ventana del sorteo de Navidad. Termina el 30 de diciembre de 2026 a las 23:59 hora Bolivia (UTC-4),
 * así que el cierre es exclusivo: a partir de las 00:00 del 31 ya no se participa.
 */
export const RAFFLE_CLOSES_AT = new Date("2026-12-31T04:00:00Z");

/** Está abierto mientras `now` sea anterior al cierre. */
export function isRaffleOpen(now: Date, closesAt: Date = RAFFLE_CLOSES_AT): boolean {
  return now.getTime() < closesAt.getTime();
}

/** 00:00 del 23 de diciembre de 2026 hora Bolivia (UTC-4): solo cuenta la actividad desde esta fecha. */
export const RAFFLE_STARTS_AT = new Date("2026-12-23T04:00:00Z");
