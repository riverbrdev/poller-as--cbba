import { connection } from "next/server";

/**
 * Fin de la temporada del Especial Navidad: 28 de diciembre de 2026 a las 00:00 hora de Bolivia (UTC-4).
 * Es la única fecha que hay que cambiar para extender o acortar la temporada.
 */
export const CHRISTMAS_SEASON_END = new Date("2026-12-28T04:00:00Z");

/** Función pura: true mientras `now` sea anterior al fin de temporada. */
export function isChristmasSeason(now: Date): boolean {
  return now.getTime() < CHRISTMAS_SEASON_END.getTime();
}

/**
 * Si el Especial Navidad sigue vigente en este pedido. `connection()` saca la lectura de la hora del
 * prerender (si no, la fecha quedaría congelada en el build), así que debe llamarse desde un componente
 * dentro de <Suspense> o desde una página que ya sea dinámica.
 */
export async function isChristmasSeasonNow(): Promise<boolean> {
  await connection();
  return isChristmasSeason(new Date());
}
