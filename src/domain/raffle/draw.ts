/**
 * Reglas del sorteo que no dependen de la base de datos ni del reloj.
 * El generador de números aleatorios se inyecta para que el resultado sea verificable en los tests.
 */

export const DRAW_REASON_MIN_LENGTH = 5;
export const DRAW_REASON_MAX_LENGTH = 200;

/**
 * Devuelve el índice ganador entre 0 y count - 1.
 * `randomInt(maxExclusive)` debe devolver un entero en [0, maxExclusive).
 */
export function pickWinnerIndex(count: number, randomInt: (maxExclusive: number) => number): number {
  if (!Number.isInteger(count) || count < 1) {
    throw new Error("No se puede sortear sin participantes");
  }
  const index = randomInt(count);
  if (!Number.isInteger(index) || index < 0 || index >= count) {
    throw new Error("El generador aleatorio devolvió un índice fuera de rango");
  }
  return index;
}

/** Un re-sorteo (ya hubo al menos uno antes) exige una razón escrita. */
export function requiresDrawReason(previousDrawCount: number): boolean {
  return previousDrawCount > 0;
}

/** La razón debe tener entre 5 y 200 caracteres tras recortar espacios. */
export function isValidDrawReason(reason: string): boolean {
  const length = [...reason.trim()].length;
  return length >= DRAW_REASON_MIN_LENGTH && length <= DRAW_REASON_MAX_LENGTH;
}
