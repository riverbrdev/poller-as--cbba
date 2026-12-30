import { and, desc, eq } from "drizzle-orm";
import type {
  FavoriteRepository,
  FavoritesVisibilityRepository,
} from "@/application/ports/favorite-repository";
import type { Db } from "./client";
import { favorites, ratings, restaurants, users } from "./schema";

const ownFavorite = (userId: string, restaurantId: string) =>
  and(eq(favorites.userId, userId), eq(favorites.restaurantId, restaurantId));

export function createDrizzleFavoriteRepository(db: Db): FavoriteRepository & FavoritesVisibilityRepository {
  return {
    async addIfRestaurantActive(userId, restaurantId) {
      const [restaurant] = await db
        .select({ id: restaurants.id })
        .from(restaurants)
        .where(and(eq(restaurants.id, restaurantId), eq(restaurants.status, "active")))
        .limit(1);
      if (!restaurant) {
        return false;
      }
      await db
        .insert(favorites)
        .values({ userId, restaurantId })
        .onConflictDoNothing({ target: [favorites.userId, favorites.restaurantId] });
      return true;
    },

    async remove(userId, restaurantId) {
      await db.delete(favorites).where(ownFavorite(userId, restaurantId));
    },

    async has(userId, restaurantId) {
      const [row] = await db
        .select({ restaurantId: favorites.restaurantId })
        .from(favorites)
        .where(ownFavorite(userId, restaurantId))
        .limit(1);
      return row !== undefined;
    },

    async listActive(userId) {
      const rows = await db
        .select({
          restaurantId: restaurants.id,
          slug: restaurants.slug,
          name: restaurants.name,
          zone: restaurants.zone,
          category: restaurants.category,
          photoUrl: restaurants.photoUrl,
          flavor: ratings.flavorScore,
          portion: ratings.portionScore,
          service: ratings.serviceScore,
          place: ratings.placeScore,
        })
        .from(favorites)
        .innerJoin(restaurants, eq(restaurants.id, favorites.restaurantId))
        // La calificación del dueño de la lista, si la tiene (a lo sumo una por el índice único).
        .leftJoin(ratings, and(eq(ratings.restaurantId, favorites.restaurantId), eq(ratings.userId, favorites.userId)))
        .where(and(eq(favorites.userId, userId), eq(restaurants.status, "active")))
        .orderBy(desc(favorites.createdAt), desc(favorites.restaurantId));

      return rows.map(({ flavor, portion, service, place, ...restaurant }) => ({
        ...restaurant,
        scores:
          flavor === null || portion === null || service === null || place === null
            ? null
            : { flavor, portion, service, place },
      }));
    },

    async isPublic(userId) {
      const [row] = await db
        .select({ favoritesPublic: users.favoritesPublic })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      return row ? row.favoritesPublic : null;
    },

    async setPublic(userId, isPublic) {
      const rows = await db
        .update(users)
        .set({ favoritesPublic: isPublic })
        .where(eq(users.id, userId))
        .returning({ id: users.id });
      return rows.length > 0;
    },
  };
}
