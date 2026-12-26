import { FOOD_CATEGORIES, type FoodCategory } from "@/domain/restaurant/category";

/**
 * Qué se dibuja en la rueda. Solo presentación: quién puede salir lo decide domain/restaurant/roulette.
 * Reparte los gajos por turnos entre las comidas, así ninguna acapara la rueda. Sin `pinned` ni azar
 * respeta el orden de la lista (sirve para el render del servidor).
 */
export function wheelSegments<T extends { slug: string; category: FoodCategory }>(
  candidates: readonly T[],
  max: number,
  pinned?: T,
): T[] {
  const queues = FOOD_CATEGORIES.map((category) => {
    const own = candidates.filter((item) => item.category === category);
    // El ganador va primero en su comida: nunca se queda fuera de la rueda.
    return pinned?.category === category ? [pinned, ...own.filter((item) => item.slug !== pinned.slug)] : own;
  });
  const picked: T[] = [];
  for (let round = 0; picked.length < Math.min(max, candidates.length); round++) {
    for (const queue of queues) {
      const item = queue[round];
      if (item && picked.length < max) picked.push(item);
    }
  }
  return picked;
}
