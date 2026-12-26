/** Categorías de comida (spec 006). Cada local pertenece a una sola; ranking y textos son por categoría. */
export const FOOD_CATEGORIES = ["chicken", "burger", "pizza"] as const;

export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export function isFoodCategory(value: unknown): value is FoodCategory {
  return FOOD_CATEGORIES.some((category) => category === value);
}
