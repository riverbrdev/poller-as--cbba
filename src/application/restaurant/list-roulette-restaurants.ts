import type { RatingRepository } from "@/application/ports/rating-repository";
import type { RestaurantRepository } from "@/application/ports/restaurant-repository";
import { unratedScore } from "@/domain/rating/ranking";
import { FOOD_CATEGORIES } from "@/domain/restaurant/category";
import type { CatalogEntry } from "./list-catalog-restaurants";
import { rankCategory } from "./rank-category";

/** Todos los locales activos, cada uno con la nota de su propia categoría. Los filtros son de domain/restaurant/roulette. */
export function createListRouletteRestaurants(deps: { restaurants: RestaurantRepository; ratings: RatingRepository }) {
  return async function listRouletteRestaurants(): Promise<CatalogEntry[]> {
    const [restaurants, stats] = await Promise.all([
      deps.restaurants.listActive(),
      deps.ratings.statsForActiveRestaurants(),
    ]);
    const scores = new Map(
      FOOD_CATEGORIES.flatMap((category) => rankCategory(category, restaurants, stats)).map((score) => [
        score.restaurantId,
        score,
      ]),
    );
    return restaurants.map((restaurant) => ({
      restaurant,
      score: scores.get(restaurant.id) ?? unratedScore(restaurant.id),
    }));
  };
}
