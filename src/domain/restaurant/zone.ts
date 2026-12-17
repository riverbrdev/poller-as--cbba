/** Zonas de la ciudad de Cochabamba (spec 005, FR-003). Única fuente: las usan el formulario y la revisión. */
export const ZONES = ["Centro", "Norte", "Sur", "Este", "Oeste", "Sarco"] as const;

export type Zone = (typeof ZONES)[number];

export function isZone(value: string): value is Zone {
  return (ZONES as readonly string[]).includes(value);
}
