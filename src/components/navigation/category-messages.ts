import type { FoodCategory } from "@/domain/restaurant/category";

/** Cómo se llama cada comida y sus locales. Los tres locales son femeninos: "esta pizzería" sirve igual. */
export const CATEGORY_TEXT: Record<FoodCategory, { name: string; food: string; one: string; many: string }> = {
  chicken: { name: "Pollo", food: "pollos", one: "pollería", many: "pollerías" },
  burger: { name: "Hamburguesas", food: "hamburguesas", one: "hamburguesería", many: "hamburgueserías" },
  pizza: { name: "Pizzas", food: "pizzas", one: "pizzería", many: "pizzerías" },
};

export const CATEGORY_NAV_LABEL = "Elegir comida";
