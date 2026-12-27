import { describe, expect, it } from "vitest";
import type { RatingRecord } from "@/application/ports/rating-repository";
import type { RestaurantRecord } from "@/application/ports/restaurant-repository";
import { createListCatalogRestaurants } from "@/application/restaurant/list-catalog-restaurants";
import { createListMapRestaurants } from "@/application/restaurant/list-map-restaurants";
import { FOOD_CATEGORIES, type FoodCategory } from "@/domain/restaurant/category";
import {
  createFakeRatingRepository,
  createFakeRestaurantLocationRepository,
  createFakeRestaurantRepository,
} from "./fakes";

function restaurant(id: string, category: FoodCategory): RestaurantRecord {
  return { id, name: `Local ${id}`, slug: id, zone: "Centro", address: "Calle 1", mapsUrl: null, photoUrl: null, category };
}

function votes(restaurantId: string, count: number, note: number): RatingRecord[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${restaurantId}-v${index}`,
    userId: `${restaurantId}-u${index}`,
    restaurantId,
    scores: { flavor: note, portion: note, service: note, place: note },
    comment: null,
    createdAt: new Date(2026, 0, index + 1),
  }));
}

// Por comida: dos en el ranking, uno en votación y uno sin votos.
const records = FOOD_CATEGORIES.flatMap((category) =>
  ["first", "second", "voting", "unrated"].map((name) => restaurant(`${category}-${name}`, category)),
);
const allVotes = FOOD_CATEGORIES.flatMap((category, index) => [
  ...votes(`${category}-first`, 10 + index, 9 - index),
  ...votes(`${category}-second`, 12, 6 - index),
  ...votes(`${category}-voting`, 3, 8),
]);
const place = { latitude: -17.39, longitude: -66.15 };

function setup() {
  const deps = {
    restaurants: createFakeRestaurantRepository(records),
    ratings: createFakeRatingRepository(allVotes),
    locations: createFakeRestaurantLocationRepository([{ restaurantId: "chicken-first", location: place }]),
  };
  return { map: createListMapRestaurants(deps), catalog: createListCatalogRestaurants(deps) };
}

describe("listMapRestaurants", () => {
  it.each(FOOD_CATEGORIES)("en %s da la misma nota, votos y puesto que el catálogo", async (category) => {
    const { map, catalog } = setup();
    const entries = await map();
    const expected = (await catalog(category)).restaurants;

    expect(expected).toHaveLength(4);
    for (const { restaurant: item, score } of expected) {
      expect(entries.find((entry) => entry.restaurant.id === item.id)?.score).toEqual(score);
    }
  });

  it("incluye todos los activos; sin ubicación llegan con location null", async () => {
    const entries = await setup().map();

    expect(entries).toHaveLength(records.length);
    expect(entries.find((entry) => entry.restaurant.id === "chicken-first")?.location).toEqual(place);
    expect(entries.filter((entry) => entry.location === null)).toHaveLength(records.length - 1);
  });
});
