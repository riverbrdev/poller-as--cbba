import { describe, expect, it } from "vitest";
import {
  directionsUrl,
  filterRestaurants,
  formatDistance,
  listRestaurants,
  missingVotes,
  NO_FILTERS,
  type MapRestaurant,
} from "@/components/map/map-state";

function restaurant(name: string, overrides: Partial<MapRestaurant> = {}): MapRestaurant {
  return {
    slug: name,
    name,
    category: "chicken",
    zone: "Norte",
    photoUrl: null,
    mapsUrl: null,
    location: null,
    rating: { status: "unrated", voteCount: 0, position: null, display: null },
    ...overrides,
  };
}

const ORIGIN = { latitude: -17.39, longitude: -66.156 };
const near = restaurant("Cerca", { location: { latitude: -17.391, longitude: -66.156 }, category: "pizza" });
const far = restaurant("Lejos", {
  location: { latitude: -17.42, longitude: -66.156 },
  rating: { status: "ranked", voteCount: 12, position: 1, display: null },
});
const unplaced = restaurant("Ahí");

describe("filterRestaurants", () => {
  const all = [near, far, unplaced];

  it("sin filtros deja todo", () => {
    expect(filterRestaurants(all, NO_FILTERS)).toEqual(all);
  });

  it("filtra por comida y por ranking, combinados", () => {
    expect(filterRestaurants(all, { category: "pizza", onlyRanked: false })).toEqual([near]);
    expect(filterRestaurants(all, { category: "all", onlyRanked: true })).toEqual([far]);
    expect(filterRestaurants(all, { category: "pizza", onlyRanked: true })).toEqual([]);
  });
});

describe("listRestaurants", () => {
  it("sin origen ordena por nombre y no calcula distancia", () => {
    const listed = listRestaurants([far, near, unplaced], null);
    expect(listed.map((item) => item.name)).toEqual(["Ahí", "Cerca", "Lejos"]);
    expect(listed.every((item) => item.distance === null)).toBe(true);
  });

  it("con origen ordena del más cercano al más lejano, sin ubicación al final", () => {
    const listed = listRestaurants([unplaced, far, near], ORIGIN);
    expect(listed.map((item) => item.name)).toEqual(["Cerca", "Lejos", "Ahí"]);
    expect(listed[0]?.distance).toBeGreaterThan(100);
    expect(listed[2]?.distance).toBeNull();
  });
});

describe("textos calculados", () => {
  it("formatea la distancia", () => {
    expect(formatDistance(2)).toBe("a 10 m");
    expect(formatDistance(347)).toBe("a 350 m");
    expect(formatDistance(999)).toBe("a 1,0 km");
    expect(formatDistance(12_400)).toBe("a 12 km");
  });

  it("dice cuántas calificaciones faltan", () => {
    expect(missingVotes({ status: "voting", voteCount: 3, position: null, display: null })).toBe(7);
  });

  it("cómo llegar usa el enlace del local o sus coordenadas", () => {
    expect(directionsUrl({ mapsUrl: "https://maps.app.goo.gl/x", location: null })).toBe("https://maps.app.goo.gl/x");
    expect(directionsUrl(near)).toBe("https://www.google.com/maps/dir/?api=1&destination=-17.391,-66.156");
    expect(directionsUrl(unplaced)).toBeNull();
  });
});
