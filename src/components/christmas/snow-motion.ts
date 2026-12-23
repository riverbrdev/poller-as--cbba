// Estado de la nieve, luces y adornos animados del Especial Navidad: corriendo o en pausa (WCAG 2.2.2).

export type SnowMotion = "playing" | "paused";

/** Atributo de <html> que guarda la elección. Lo lee el CSS (globals.css) y lo comparten todos los bloques de nieve. */
export const SNOW_ATTRIBUTE = "data-snow";

/**
 * Estado efectivo de la nieve. Si la persona ya eligió (atributo puesto), manda su elección.
 * Si no, empieza en pausa cuando el sistema pide reducir movimiento y corriendo en cualquier otro caso.
 */
export function resolveSnowMotion(attribute: string | null, prefersReducedMotion: boolean): SnowMotion {
  if (attribute === "playing" || attribute === "paused") return attribute;
  return prefersReducedMotion ? "paused" : "playing";
}

export function toggleSnowMotion(current: SnowMotion): SnowMotion {
  return current === "playing" ? "paused" : "playing";
}
