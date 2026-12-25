import type { RestaurantRecord, RestaurantRepository } from "@/application/ports/restaurant-repository";
import type { FoodCategory } from "@/domain/restaurant/category";

export type ZoneSummary = { name: string; count: number };

export type ActiveRestaurants = {
  restaurants: RestaurantRecord[];
  /** Zonas derivadas de los datos (no hardcodeadas), ordenadas alfabéticamente, con cuántas pollerías tiene cada una. */
  zones: ZoneSummary[];
};

function summarizeZones(restaurants: RestaurantRecord[]): ZoneSummary[] {
  const counts = new Map<string, number>();
  for (const restaurant of restaurants) {
    counts.set(restaurant.zone, (counts.get(restaurant.zone) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

/** Catálogo público: los locales activos y sus zonas. Sin categoría devuelve todos (rutas estáticas, sitemap). */
export function createListActiveRestaurants(deps: { restaurants: RestaurantRepository }) {
  return async function listActiveRestaurants(category?: FoodCategory): Promise<ActiveRestaurants> {
    const all = await deps.restaurants.listActive();
    const restaurants = category ? all.filter((item) => item.category === category) : all;
    return { restaurants, zones: summarizeZones(restaurants) };
  };
}
