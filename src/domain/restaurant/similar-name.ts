import { toSlug } from "./slug";

/** Palabras que no distinguen a una pollería de otra: "Pollos Vizzio's" y "Vizzio's" son la misma. */
const GENERIC_WORDS = new Set([
  "pollo", "pollos", "polleria", "pollerias", "chicken", "chickens", "chiken", "fried", "broaster", "restaurante",
  "el", "la", "los", "las", "de", "del", "y",
]);

/** Palabras del nombre sin tildes, signos ni genéricas. Si solo hay genéricas, se dejan todas. */
function nameWords(name: string): string[] {
  const words = toSlug(name).split("-").filter(Boolean);
  const distinctive = words.filter((word) => !GENERIC_WORDS.has(word));
  return distinctive.length > 0 ? distinctive : words;
}

/** Clave para saber si dos nombres son el mismo aunque cambien mayúsculas, tildes, signos o palabras genéricas. */
export function normalizedNameKey(name: string): string {
  return nameWords(name).join("");
}
