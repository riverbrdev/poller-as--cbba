import type { RestaurantRepository } from "@/application/ports/restaurant-repository";
import { FOOD_CATEGORIES, type FoodCategory } from "@/domain/restaurant/category";

/** Categorías con al menos un local activo, en el orden de FOOD_CATEGORIES. */
export function createListAvailableCategories(deps: { restaurants: RestaurantRepository }) {
  return async function listAvailableCategories(): Promise<FoodCategory[]> {
    const present = new Set((await deps.restaurants.listActive()).map((item) => item.category));
    return FOOD_CATEGORIES.filter((category) => present.has(category));
  };
}
