import type { RatingRepository } from "@/application/ports/rating-repository";
import type { RestaurantLocationRepository } from "@/application/ports/restaurant-location-repository";
import type { RestaurantRepository } from "@/application/ports/restaurant-repository";
import type { Coordinates } from "@/domain/restaurant/location";
import type { CatalogEntry } from "./list-catalog-restaurants";
import { createListRouletteRestaurants } from "./list-roulette-restaurants";

export type MapEntry = CatalogEntry & { location: Coordinates | null };

/** Todos los locales activos con su nota (la misma del catálogo) y su ubicación, si la tienen. */
export function createListMapRestaurants(deps: {
  restaurants: RestaurantRepository;
  ratings: RatingRepository;
  locations: RestaurantLocationRepository;
}) {
  const listRatedRestaurants = createListRouletteRestaurants(deps);

  return async function listMapRestaurants(): Promise<MapEntry[]> {
    const [entries, locations] = await Promise.all([listRatedRestaurants(), deps.locations.listActive()]);
    const byId = new Map(locations.map((item) => [item.restaurantId, item.location]));
    return entries.map((entry) => ({ ...entry, location: byId.get(entry.restaurant.id) ?? null }));
  };
}
