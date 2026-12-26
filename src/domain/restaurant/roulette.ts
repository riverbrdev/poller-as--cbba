import type { FoodCategory } from "./category";

/** Ruleta "No sé qué comer" (spec 006, FR-003b a FR-003d y FR-014). */

/** Mínimo de calificaciones para entrar en "Algo seguro". No cambia el mínimo del ranking. */
export const ROULETTE_SAFE_MIN_RATINGS = 3;
/** "Algo seguro" elige entre los mejores N. */
export const ROULETTE_SAFE_POOL_SIZE = 10;

export type RouletteMode = "any" | "safe";

export type RouletteEntry = {
  slug: string;
  category: FoodCategory;
  /** Nota sin redondear; null si no tiene votos. */
  score: number | null;
  ratingCount: number;
};

type RatedEntry<T> = T & { score: number };

/**
 * Quiénes pueden salir. "any": todos los del filtro. "safe": los 10 de mejor nota con 3 calificaciones
 * o más; en empate gana quien tiene más calificaciones (y después el slug, para que sea estable).
 */
export function rouletteCandidates<T extends RouletteEntry>(
  entries: readonly T[],
  filter: FoodCategory | "any",
  mode: RouletteMode,
): T[] {
  const filtered = entries.filter((entry) => filter === "any" || entry.category === filter);
  if (mode === "any") return filtered;
  return filtered
    .filter((entry): entry is RatedEntry<T> => entry.score !== null && entry.ratingCount >= ROULETTE_SAFE_MIN_RATINGS)
    .sort((a, b) => b.score - a.score || b.ratingCount - a.ratingCount || a.slug.localeCompare(b.slug))
    .slice(0, ROULETTE_SAFE_POOL_SIZE);
}

/**
 * Elige un candidato. `random` devuelve un número en [0, 1), como Math.random.
 * Si hay candidatos de varias comidas, primero sortea la comida (todas con igual probabilidad, sin importar
 * cuántos locales tenga cada una) y después un local de esa comida. Con una sola, sortea entre sus locales.
 * `previousSlug` evita repetir el resultado anterior si hay otro. Sin candidatos, null.
 */
export function spinRoulette<T extends RouletteEntry>(
  candidates: readonly T[],
  random: () => number,
  previousSlug?: string | null,
): T | null {
  const others = candidates.filter((entry) => entry.slug !== previousSlug);
  const pool = others.length > 0 ? others : candidates;
  const categories = [...new Set(pool.map((entry) => entry.category))];
  if (categories.length < 2) return pickOne(pool, random);
  const category = pickOne(categories, random);
  return pickOne(
    pool.filter((entry) => entry.category === category),
    random,
  );
}

function pickOne<T>(items: readonly T[], random: () => number): T | null {
  return items[Math.min(Math.floor(random() * items.length), items.length - 1)] ?? null;
}
