import { and, asc, eq, isNotNull } from "drizzle-orm";
import type { RestaurantLocationRepository } from "@/application/ports/restaurant-location-repository";
import type { Db } from "./client";
import { restaurants } from "./schema";

export function createDrizzleRestaurantLocationRepository(db: Db): RestaurantLocationRepository {
  return {
    async listActive() {
      const rows = await db
        .select({ restaurantId: restaurants.id, latitude: restaurants.latitude, longitude: restaurants.longitude })
        .from(restaurants)
        .where(and(eq(restaurants.status, "active"), isNotNull(restaurants.latitude), isNotNull(restaurants.longitude)));
      // El filtro ya descarta los NULL; esta comprobación solo se lo dice a TypeScript.
      return rows.flatMap(({ restaurantId, latitude, longitude }) =>
        latitude === null || longitude === null ? [] : [{ restaurantId, location: { latitude, longitude } }],
      );
    },

    async listAll() {
      const rows = await db
        .select({
          restaurantId: restaurants.id,
          name: restaurants.name,
          slug: restaurants.slug,
          zone: restaurants.zone,
          status: restaurants.status,
          latitude: restaurants.latitude,
          longitude: restaurants.longitude,
        })
        .from(restaurants)
        .orderBy(asc(restaurants.name));
      return rows.map(({ latitude, longitude, ...restaurant }) => ({
        ...restaurant,
        location: latitude === null || longitude === null ? null : { latitude, longitude },
      }));
    },

    async update(restaurantId, { latitude, longitude }) {
      const rows = await db
        .update(restaurants)
        .set({ latitude, longitude })
        .where(eq(restaurants.id, restaurantId))
        .returning({ id: restaurants.id });
      return rows.length > 0;
    },
  };
}
