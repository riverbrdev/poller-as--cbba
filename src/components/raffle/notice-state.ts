/** Parámetro que marca que la persona llegó desde la pantalla del sorteo. Solo vale el valor exacto. */
export const RAFFLE_FROM_PARAM = "from";
export const RAFFLE_FROM_VALUE = "sorteo";
/** Destino fijo del botón "Volver al sorteo": nunca sale de un parámetro, así no hay redirecciones abiertas. */
export const RAFFLE_HOME_HREF = "/sorteo";
/** Enlace al ranking que usa el sorteo, con la marca de procedencia. */
export const RAFFLE_RANKING_HREF = `/ranking?${RAFFLE_FROM_PARAM}=${RAFFLE_FROM_VALUE}`;

/** Cierto solo si `from` es exactamente "sorteo" (un valor repetido o distinto no cuenta). */
export function isFromRaffle(value: string | string[] | undefined): boolean {
  return value === RAFFLE_FROM_VALUE;
}

export type RaffleNoticeContent =
  | { kind: "pending"; missing: "rate" | "comment" | "both" }
  | { kind: "success" };

/**
 * Qué muestra el aviso. Pendiente: siempre. Confirmada: solo si llegó desde el sorteo, para no repetir
 * un aviso de éxito a quien ya lo sabe.
 */
export function getRaffleNoticeContent(hasRating: boolean, hasComment: boolean, fromRaffle: boolean): RaffleNoticeContent | null {
  if (hasRating && hasComment) return fromRaffle ? { kind: "success" } : null;
  const missing = !hasRating && !hasComment ? "both" : !hasRating ? "rate" : "comment";
  return { kind: "pending", missing };
}
