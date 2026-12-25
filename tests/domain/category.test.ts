import { describe, expect, it } from "vitest";
import { FOOD_CATEGORIES, isFoodCategory } from "@/domain/restaurant/category";

describe("categorías de comida", () => {
  it("son tres, con pollo primero", () => {
    expect(FOOD_CATEGORIES).toEqual(["chicken", "burger", "pizza"]);
  });

  it.each(FOOD_CATEGORIES)("acepta %s", (category) => {
    expect(isFoodCategory(category)).toBe(true);
  });

  it.each(["", "Chicken", "sushi", "toString", null, undefined, 1])("rechaza %s", (value) => {
    expect(isFoodCategory(value)).toBe(false);
  });
});
