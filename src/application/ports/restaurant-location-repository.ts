import type { Coordinates } from "@/domain/restaurant/location";

export type RestaurantLocation = { restaurantId: string; location: Coordinates };

/** Puerto: lo implementa infrastructure/. */
export interface RestaurantLocationRepository {
  /** Solo locales con status `active` que ya tienen ubicación. */
  listActive(): Promise<RestaurantLocation[]>;
}
