/**
 * Celular boliviano para el sorteo: 8 dígitos que empiezan con 6 o 7.
 * Acepta espacios, guiones y paréntesis, y un prefijo +591, 591 o 00591.
 */

const SEPARATOR_PATTERN = /[\s\-()]/g;
const COUNTRY_PREFIX_PATTERN = /^(?:\+591|00591|591)/;
const MOBILE_PATTERN = /^[67]\d{7}$/;

/** Devuelve los 8 dígitos del celular, o null si no es un celular boliviano válido. */
export function normalizeBolivianMobile(input: string): string | null {
  const compact = input.replace(SEPARATOR_PATTERN, "");
  const withoutPrefix = compact.replace(COUNTRY_PREFIX_PATTERN, "");
  return MOBILE_PATTERN.test(withoutPrefix) ? withoutPrefix : null;
}
