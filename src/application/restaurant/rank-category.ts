import type { RestaurantRecord } from "@/application/ports/restaurant-repository";
import { publicScore, rankRestaurants, type RestaurantRatingStats, type RestaurantScore } from "@/domain/rating/ranking";
import type { FoodCategory } from "@/domain/restaurant/category";

/**
 * Ranking de una sola categoría: notas, promedio general (C) y puestos salen solo de sus locales
 * (spec 006, FR-005). Catálogo, ficha y ruleta pasan por aquí, así nunca dan notas distintas
 * ni muestran la de un local nuevo (publicScore).
 */
export function rankCategory(
  category: FoodCategory,
  restaurants: readonly RestaurantRecord[],
  stats: readonly RestaurantRatingStats[],
): RestaurantScore[] {
  const ids = new Set(restaurants.filter((item) => item.category === category).map((item) => item.id));
  return rankRestaurants(stats.filter((item) => ids.has(item.restaurantId))).map(publicScore);
}
