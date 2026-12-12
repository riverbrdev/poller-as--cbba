/**
 * Convierte el nombre de una pollería en un slug para su URL.
 * "Chicken's Kingdom" → "chickens-kingdom", "Pollos Vizzio's" → "pollos-vizzios".
 */
export function toSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Cuántas direcciones web se prueban antes de pedirle al admin que cambie el nombre. */
export const MAX_SLUG_CANDIDATES = 10;

/**
 * Direcciones web posibles para una pollería nueva, en orden de preferencia:
 * "vizzios", "vizzios-sur" (con la zona, útil para sucursales), "vizzios-sur-2", "vizzios-sur-3"…
 */
export function slugCandidates(name: string, zone: string): string[] {
  const base = toSlug(name);
  const withZone = `${base}-${toSlug(zone)}`;
  const numbered = Array.from({ length: MAX_SLUG_CANDIDATES - 2 }, (_, index) => `${withZone}-${index + 2}`);
  return [base, withZone, ...numbered];
}
