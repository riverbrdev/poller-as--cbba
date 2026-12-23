/**
 * Panetones del Especial Navidad: fuente de verdad de los slugs válidos para la votación.
 * La UI y la base de datos se alinean con esta lista (sin duplicar reglas en componentes).
 */
export const PANETTONE_SLUGS = ["donofrio", "arcor", "pil", "hipermaxi", "la-suprema"] as const;

export type PanettoneSlug = (typeof PANETTONE_SLUGS)[number];

/** Valida un slug externo (formulario, base de datos) sin asumir que viene de un enum de TS. */
export function isPanettoneSlug(value: unknown): value is PanettoneSlug {
  return typeof value === "string" && (PANETTONE_SLUGS as readonly string[]).includes(value);
}
