import { randomInt } from "node:crypto";

// node:crypto exige que el rango sea menor que 2^48.
const MAX_RANGE = 2 ** 48;

/** Entero uniforme en [0, maxExclusive) con el generador criptográfico del sistema. */
export function secureRandomInt(maxExclusive: number): number {
  if (!Number.isSafeInteger(maxExclusive) || maxExclusive < 1 || maxExclusive >= MAX_RANGE) {
    throw new RangeError("maxExclusive debe ser un entero entre 1 y 2^48 - 1");
  }
  return randomInt(0, maxExclusive);
}
