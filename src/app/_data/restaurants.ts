import { cacheLife, cacheTag } from "next/cache";
import type { ReviewFilter } from "@/application/ports/review-repository";
import type { ReviewList } from "@/application/rating/list-restaurant-reviews";
import type { ZoneSummary } from "@/application/restaurant/list-active-restaurants";
import type { RatingCriterionKey } from "@/domain/rating/criteria";
import { scoreDisplay, scoreToNumber, type RankingStatus, type ScoreDisplay } from "@/domain/rating/ranking";
import type { FoodCategory } from "@/domain/restaurant/category";
import type { Coordinates } from "@/domain/restaurant/location";
import type { RouletteEntry } from "@/domain/restaurant/roulette";
import { useCases } from "@/composition/container";

/**
 * Catálogo de la home. Se cachea unos minutos: la página sigue prerenderizada y rápida,
 * y una pollería nueva (por ejemplo, una sugerencia aprobada) aparece sola al vencer la caché.
 */
export async function getActiveRestaurants() {
  "use cache";
  cacheLife("minutes");
  return useCases.listActiveRestaurants();
}

/** Pollería de la página de calificar. Es pública (no depende del usuario), así que también se cachea. */
export async function getRestaurantBySlug(slug: string) {
  "use cache";
  cacheLife("minutes");
  return useCases.getRestaurantBySlug(slug);
}

/** Etiqueta de caché de todo lo que depende de los votos. Un voto cambia C y la nota de todas las pollerías. */
export const RATINGS_CACHE_TAG = "ratings";

/** Nota de una pollería en su tarjeta del catálogo. Serializable: el catálogo es un componente de cliente. */
export type CatalogRatingDto = {
  status: RankingStatus;
  voteCount: number;
  /** Solo para `ranked`. */
  position: number | null;
  /** Nota lista para mostrar; null si no tiene votos. */
  display: ScoreDisplay | null;
};

export type CatalogRestaurantDto = {
  slug: string;
  name: string;
  zone: string;
  address: string;
  photoUrl: string | null;
  mapsUrl: string | null;
  category: FoodCategory;
  rating: CatalogRatingDto;
};

/**
 * Catálogo de una categoría (pollo por defecto) con la nota de cada local. Lleva la etiqueta "ratings":
 * un voto cambia la nota de todas, así que la home se refresca igual que el perfil.
 */
export async function getCatalogRestaurants(
  category: FoodCategory = "chicken",
): Promise<{ restaurants: CatalogRestaurantDto[]; zones: ZoneSummary[] }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_CACHE_TAG);
  const { restaurants, zones } = await useCases.listCatalogRestaurants(category);
  return {
    restaurants: restaurants.map(({ restaurant, score }) => ({
      slug: restaurant.slug,
      name: restaurant.name,
      zone: restaurant.zone,
      address: restaurant.address,
      photoUrl: restaurant.photoUrl,
      mapsUrl: restaurant.mapsUrl,
      category: restaurant.category,
      rating: {
        status: score.status,
        voteCount: score.voteCount,
        position: score.position,
        display: score.score ? scoreDisplay(score.score) : null,
      },
    })),
    zones,
  };
}

/** Categorías con al menos un local activo. */
export async function getAvailableCategories(): Promise<FoodCategory[]> {
  "use cache";
  cacheLife("minutes");
  return useCases.listAvailableCategories();
}

/** Local de la ruleta: lo que pide rouletteCandidates (score, ratingCount) más lo necesario para mostrarlo. */
export type RouletteRestaurantDto = RouletteEntry & {
  name: string;
  zone: string;
  photoUrl: string | null;
  /** Nota lista para mostrar; null si no tiene votos. */
  display: ScoreDisplay | null;
};

/** Locales de todas las categorías para la ruleta. El sorteo en sí corre en el cliente. */
export async function getRouletteRestaurants(): Promise<RouletteRestaurantDto[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_CACHE_TAG);
  const entries = await useCases.listRouletteRestaurants();
  return entries.map(({ restaurant, score }) => ({
    slug: restaurant.slug,
    name: restaurant.name,
    category: restaurant.category,
    zone: restaurant.zone,
    photoUrl: restaurant.photoUrl,
    score: score.score ? scoreToNumber(score.score) : null,
    ratingCount: score.voteCount,
    display: score.score ? scoreDisplay(score.score) : null,
  }));
}

/** Etiqueta de caché de las ubicaciones del mapa: se invalida al guardar una. */
export const RESTAURANT_LOCATIONS_CACHE_TAG = "restaurant-locations";

export type MapRestaurantDto = {
  slug: string;
  name: string;
  category: FoodCategory;
  zone: string;
  photoUrl: string | null;
  mapsUrl: string | null;
  /** Null si todavía no se cargó: sale en la lista, sin marcador. */
  location: Coordinates | null;
  rating: CatalogRatingDto;
};

/** Locales activos de todas las categorías para `/mapa`. Los filtros y la distancia se calculan en el cliente. */
export async function getMapRestaurants(): Promise<MapRestaurantDto[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_CACHE_TAG, RESTAURANT_LOCATIONS_CACHE_TAG);
  const entries = await useCases.listMapRestaurants();
  return entries.map(({ restaurant, score, location }) => ({
    slug: restaurant.slug,
    name: restaurant.name,
    category: restaurant.category,
    zone: restaurant.zone,
    photoUrl: restaurant.photoUrl,
    mapsUrl: restaurant.mapsUrl,
    location,
    rating: {
      status: score.status,
      voteCount: score.voteCount,
      position: score.position,
      display: score.score ? scoreDisplay(score.score) : null,
    },
  }));
}

/** Lo que recibe la página de detalle. Serializable: sin bigint ni fracciones (contracts/restaurant-detail-page.md). */
export type RestaurantDetailDto = {
  /** Id de la pollería: lo necesitan las reseñas y su etiqueta de caché. */
  id: string;
  restaurant: {
    slug: string;
    name: string;
    zone: string;
    address: string;
    mapsUrl: string | null;
    photoUrl: string | null;
    category: FoodCategory;
  };
  voteCount: number;
  status: RankingStatus;
  position: number | null;
  /** Nota lista para mostrar (de scoreDisplay); null si no tiene votos. */
  display: ScoreDisplay | null;
  criteriaAverages: Record<RatingCriterionKey, number> | null;
};

/**
 * Perfil público de una pollería con su nota bayesiana.
 * Un voto cambia C y por lo tanto la nota de todas: se invalida con updateTag("ratings").
 */
export async function getRestaurantDetail(slug: string): Promise<RestaurantDetailDto | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_CACHE_TAG);
  const detail = await useCases.getRestaurantDetail(slug);
  if (!detail) {
    return null;
  }
  const { restaurant, score } = detail;
  return {
    id: restaurant.id,
    restaurant: {
      slug: restaurant.slug,
      name: restaurant.name,
      zone: restaurant.zone,
      address: restaurant.address,
      mapsUrl: restaurant.mapsUrl,
      photoUrl: restaurant.photoUrl,
      category: restaurant.category,
    },
    voteCount: score.voteCount,
    status: score.status,
    position: score.position,
    display: score.score ? scoreDisplay(score.score) : null,
    criteriaAverages: score.criteriaAverages,
  };
}

/** Etiqueta de las reseñas de una pollería: las marcas "Útil" la invalidan sin tocar las notas. */
export const reviewsCacheTag = (restaurantId: string) => `reviews:${restaurantId}`;

/** Reseñas públicas de una pollería. Un voto (tag "ratings") o una marca "Útil" (tag de la pollería) las refrescan. */
export async function listRestaurantReviews(args: {
  restaurantId: string;
  filter: ReviewFilter;
  limit: number;
}): Promise<ReviewList> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_CACHE_TAG, reviewsCacheTag(args.restaurantId));
  return useCases.listRestaurantReviews(args);
}
