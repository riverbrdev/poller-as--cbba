import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createListCatalogRestaurants } from "@/application/restaurant/list-catalog-restaurants";
import { createListMapRestaurants } from "@/application/restaurant/list-map-restaurants";
import { createListRouletteRestaurants } from "@/application/restaurant/list-roulette-restaurants";
import { rouletteCandidates } from "@/domain/restaurant/roulette";
import { scoreToNumber } from "@/domain/rating/ranking";
import { foodRestaurants } from "@/infrastructure/db/seed/food-categories-data";
import { assertUniqueBatch, inspectPizzaBatch, isPizzaDevEnvironment, pizzaBatch } from "@/infrastructure/db/seed/pizza-batch-data";
import { createFakeRatingRepository, createFakeRestaurantLocationRepository, createFakeRestaurantRepository } from "../application/fakes";

describe("lote de pizzerías", () => {
  it("contiene quince locales nuevos con logos disponibles y zonas aprobadas", () => {
    expect(pizzaBatch).toHaveLength(15);
    expect(() => assertUniqueBatch(pizzaBatch)).not.toThrow();
    expect(() => assertUniqueBatch([...pizzaBatch, ...pizzaBatch.slice(0, 1)])).toThrow();
    expect(pizzaBatch.every((r) => existsSync(join(process.cwd(), "public", r.photoUrl)))).toBe(true);
    expect(pizzaBatch.every((r) => !foodRestaurants.some((old) => old.slug === r.slug))).toBe(true);
    expect(pizzaBatch.filter((r) => r.zone === "Norte")).toHaveLength(7);
    expect(pizzaBatch.filter((r) => r.address === "Ver ubicación en Google Maps").map((r) => r.slug)).toEqual(["queen-pizza", "masa-y-mana"]);
  });

  it("distingue faltantes, ocultos y activos sin duplicarlos", () => {
    expect(inspectPizzaBatch(pizzaBatch, []).missing).toHaveLength(15);
    const rows = pizzaBatch.map((r) => ({ ...r, status: "hidden" as const }));
    expect(inspectPizzaBatch(pizzaBatch, rows).hidden).toHaveLength(15);
    const active = rows.map((r) => ({ ...r, status: "active" as const }));
    expect(inspectPizzaBatch(pizzaBatch, active)).toEqual({ missing: [], hidden: [], conflicts: [], active: pizzaBatch.map((r) => r.slug) });
  });

  it("detecta datos distintos o un duplicado con otro slug", () => {
    const [r] = pizzaBatch;
    if (!r) throw new Error("Lote vacío");
    expect(inspectPizzaBatch(pizzaBatch, [{ ...r, status: "active", latitude: null }]).conflicts).toEqual([r.slug]);
    expect(inspectPizzaBatch(pizzaBatch, [{ ...r, status: "active", slug: "otro-slug" }]).conflicts).toEqual([r.slug]);
  });

  it("bloquea hosts sin doble confirmación, distintos o entornos de producción", () => {
    const host = "example-dev.neon.tech";
    const env = { DATABASE_URL: `postgresql://test@${host}/test`, SEED_EXPECTED_DB_HOST: host, E2E_EXPECTED_DB_HOST: host };
    expect(isPizzaDevEnvironment(env)).toBe(true);
    expect(isPizzaDevEnvironment({ ...env, E2E_EXPECTED_DB_HOST: undefined })).toBe(false);
    expect(isPizzaDevEnvironment({ ...env, SEED_EXPECTED_DB_HOST: "example-prod.neon.tech" })).toBe(false);
    expect(isPizzaDevEnvironment({ ...env, NODE_ENV: "production" })).toBe(false);
    expect(isPizzaDevEnvironment({ ...env, VERCEL_ENV: "production" })).toBe(false);
  });

  it("incluye los quince activos sin votos en catálogo, mapa y ruleta normal", async () => {
    const deps = {
      restaurants: createFakeRestaurantRepository(pizzaBatch.map((r) => ({ ...r, id: r.slug }))),
      ratings: createFakeRatingRepository(),
      locations: createFakeRestaurantLocationRepository(pizzaBatch.map(({ slug, latitude, longitude }) => ({ restaurantId: slug, location: { latitude, longitude } }))),
    };
    const catalog = await createListCatalogRestaurants(deps)("pizza");
    expect(catalog.restaurants).toHaveLength(15);
    expect(catalog.restaurants.every((r) => r.score.status === "unrated")).toBe(true);
    const map = await createListMapRestaurants(deps)();
    expect(map).toHaveLength(15);
    for (const r of pizzaBatch) {
      expect(map.find((entry) => entry.restaurant.slug === r.slug)?.location).toEqual({ latitude: r.latitude, longitude: r.longitude });
    }
    const entries = (await createListRouletteRestaurants(deps)()).map(({ restaurant, score }) => ({ slug: restaurant.slug, category: restaurant.category, score: score.score ? scoreToNumber(score.score) : null, ratingCount: score.voteCount }));
    expect(rouletteCandidates(entries, "pizza", "any")).toHaveLength(15);
    expect(rouletteCandidates(entries, "pizza", "safe")).toHaveLength(0);
  });
});
