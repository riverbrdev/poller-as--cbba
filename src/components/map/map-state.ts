import type { CardRating } from "@/components/home/restaurant-score";
import { MIN_VOTES_FOR_RANKING } from "@/domain/rating/ranking";
import type { FoodCategory } from "@/domain/restaurant/category";
import { distanceInMeters, type Coordinates } from "@/domain/restaurant/location";

/** Lo que el mapa necesita de un local. Llega del servidor. */
export type MapRestaurant = {
  slug: string;
  name: string;
  category: FoodCategory;
  zone: string;
  photoUrl: string | null;
  mapsUrl: string | null;
  location: Coordinates | null;
  rating: CardRating;
};

export type MapFilters = { category: FoodCategory | "all"; onlyRanked: boolean };

export const NO_FILTERS: MapFilters = { category: "all", onlyRanked: false };

export function hasFilters({ category, onlyRanked }: MapFilters): boolean {
  return category !== "all" || onlyRanked;
}

export function filterRestaurants(restaurants: readonly MapRestaurant[], filters: MapFilters): MapRestaurant[] {
  return restaurants.filter(
    (item) =>
      (filters.category === "all" || item.category === filters.category) &&
      (!filters.onlyRanked || item.rating.status === "ranked"),
  );
}

export type ListedRestaurant = MapRestaurant & { distance: number | null };

/** Sin origen, por nombre. Con origen, del más cercano al más lejano (sin ubicación, al final). */
export function listRestaurants(restaurants: readonly MapRestaurant[], origin: Coordinates | null): ListedRestaurant[] {
  return restaurants
    .map((item) => ({
      ...item,
      distance: origin && item.location ? distanceInMeters(origin, item.location) : null,
    }))
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || a.name.localeCompare(b.name, "es"));
}

/** Distancia aproximada en línea recta: "a 350 m", "a 1,2 km". */
export function formatDistance(meters: number): string {
  const rounded = Math.round(meters / 10) * 10;
  if (rounded < 1000) return `a ${Math.max(rounded, 10)} m`;
  const km = meters / 1000;
  return `a ${km < 10 ? km.toFixed(1).replace(".", ",") : Math.round(km)} km`;
}

export function missingVotes({ voteCount }: CardRating): number {
  return Math.max(MIN_VOTES_FOR_RANKING - voteCount, 0);
}

/** Enlace de "Cómo llegar": el del local o, si no tiene, sus coordenadas. Nunca las de la persona. */
export function directionsUrl({ mapsUrl, location }: Pick<MapRestaurant, "mapsUrl" | "location">): string | null {
  if (mapsUrl) return mapsUrl;
  return location
    ? `https://www.google.com/maps/dir/?api=1&destination=${location.latitude},${location.longitude}`
    : null;
}
