import type { Coordinates } from "@/domain/restaurant/location";

export type RestaurantLocation = { restaurantId: string; location: Coordinates };

export type RestaurantLocationListItem = {
  restaurantId: string;
  name: string;
  slug: string;
  zone: string;
  status: "active" | "hidden";
  location: Coordinates | null;
};

/** Puerto: lo implementa infrastructure/. */
export interface RestaurantLocationRepository {
  /** Solo locales con status `active` que ya tienen ubicación. */
  listActive(): Promise<RestaurantLocation[]>;
  /** Todos los locales (también ocultos y sin ubicación), por nombre. Solo para el admin. */
  listAll(): Promise<RestaurantLocationListItem[]>;
  /** false si no existe un local con ese id. */
  update(restaurantId: string, location: Coordinates): Promise<boolean>;
}
