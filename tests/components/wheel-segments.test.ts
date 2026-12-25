import { describe, expect, it } from "vitest";
import { wheelSegments } from "@/components/roulette/wheel-segments";
import type { FoodCategory } from "@/domain/restaurant/category";

const list = (category: FoodCategory, total: number) =>
  Array.from({ length: total }, (_, index) => ({ slug: `${category}-${index}`, category }));
const count = (items: { category: FoodCategory }[], category: FoodCategory) =>
  items.filter((item) => item.category === category).length;

describe("wheelSegments", () => {
  const all = [...list("chicken", 30), ...list("burger", 8), ...list("pizza", 6)];

  it("reparte los gajos por igual aunque haya muchas más pollerías", () => {
    const shown = wheelSegments(all, 12);

    expect([count(shown, "chicken"), count(shown, "burger"), count(shown, "pizza")]).toEqual([4, 4, 4]);
    expect(shown.slice(0, 3).map((item) => item.category)).toEqual(["chicken", "burger", "pizza"]);
  });

  it("si una comida tiene pocos locales, las otras completan la rueda", () => {
    const shown = wheelSegments([...list("chicken", 30), ...list("burger", 2), ...list("pizza", 1)], 12);

    expect([count(shown, "chicken"), count(shown, "burger"), count(shown, "pizza")]).toEqual([9, 2, 1]);
  });

  it("el ganador siempre aparece, una sola vez y sin romper el reparto", () => {
    for (const winner of all) {
      const shown = wheelSegments(all, 12, winner);

      expect(shown.filter((item) => item.slug === winner.slug)).toHaveLength(1);
      expect(shown).toHaveLength(12);
      expect(count(shown, winner.category)).toBe(4);
    }
  });

  it("con pocos candidatos entran todos", () => {
    expect(wheelSegments(list("pizza", 3), 12)).toHaveLength(3);
    expect(wheelSegments([], 12)).toEqual([]);
  });
});
