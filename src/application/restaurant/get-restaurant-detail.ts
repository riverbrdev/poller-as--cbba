import type { RatingRepository } from "@/application/ports/rating-repository";
import type { RestaurantRecord, RestaurantRepository } from "@/application/ports/restaurant-repository";
import { unratedScore, type RestaurantScore } from "@/domain/rating/ranking";
import { rankCategory } from "./rank-category";

export type RestaurantDetail = { restaurant: RestaurantRecord; score: RestaurantScore };

/**
 * Perfil público de un local: sus datos y su nota bayesiana.
 * La nota se calcula con las estadísticas de todos los locales de SU categoría (C depende de todos),
 * con la misma función que el ranking, así ambos siempre coinciden.
 */
export function createGetRestaurantDetail(deps: { restaurants: RestaurantRepository; ratings: RatingRepository }) {
  return async function getRestaurantDetail(slug: string): Promise<RestaurantDetail | null> {
    const trimmed = slug.trim();
    if (trimmed === "") {
      return null;
    }

    const restaurant = await deps.restaurants.findActiveBySlug(trimmed);
    if (!restaurant) {
      return null;
    }

    const [all, stats] = await Promise.all([deps.restaurants.listActive(), deps.ratings.statsForActiveRestaurants()]);
    const ranking = rankCategory(restaurant.category, all, stats);
    const score = ranking.find((item) => item.restaurantId === restaurant.id) ?? unratedScore(restaurant.id);
    return { restaurant, score };
  };
}

