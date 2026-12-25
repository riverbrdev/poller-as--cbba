import { describe, expect, it } from "vitest";
import { seedRestaurants, seedSlug } from "../../src/infrastructure/db/seed/restaurants";

describe("slugs del seed de pollerías", () => {
  it("Chester's conserva el slug anterior aunque su nombre cambió", () => {
    const chester = seedRestaurants.find((r) => r.name === "Chester's");
    expect(chester).toBeDefined();
    expect(seedSlug(chester!)).toBe("chesters-fried-chicken");
  });

  it("los slugs de todo el seed son únicos", () => {
    const slugs = seedRestaurants.map(seedSlug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
