import { describe, expect, it } from "vitest";
import { isInCochabamba } from "@/domain/restaurant/location";
import { foodRestaurants } from "@/infrastructure/db/seed/food-categories-data";
import { restaurantLocations } from "@/infrastructure/db/seed/restaurant-locations";
import { seedRestaurants, seedSlug } from "@/infrastructure/db/seed/restaurants";

const slugs = [...seedRestaurants.map(seedSlug), ...foodRestaurants.map((r) => r.slug)];

describe("restaurantLocations", () => {
  it("tiene un punto por cada local del seed y ninguno de más", () => {
    expect(Object.keys(restaurantLocations).sort()).toEqual([...slugs].sort());
  });

  it.each(Object.entries(restaurantLocations))("%s está en Cochabamba", (_slug, location) => {
    expect(isInCochabamba(location)).toBe(true);
  });
});
