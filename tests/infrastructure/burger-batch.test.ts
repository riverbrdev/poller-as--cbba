import { existsSync } from "node:fs";
import { join } from "node:path";
import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";
import { createListCatalogRestaurants } from "@/application/restaurant/list-catalog-restaurants";
import { createListMapRestaurants } from "@/application/restaurant/list-map-restaurants";
import { createListRouletteRestaurants } from "@/application/restaurant/list-roulette-restaurants";
import { scoreToNumber } from "@/domain/rating/ranking";
import { rouletteCandidates } from "@/domain/restaurant/roulette";
import { toSlug } from "@/domain/restaurant/slug";
import { burgerBatch } from "@/infrastructure/db/seed/burger-batch-data";
import { foodRestaurants } from "@/infrastructure/db/seed/food-categories-data";
import { matchesRecord, validateAssets } from "@/infrastructure/db/seed/venue-batch";
import { assertUniqueBatch, inspectVenueBatch } from "@/infrastructure/db/seed/venue-batch-data";
import { createFakeRatingRepository, createFakeRestaurantLocationRepository, createFakeRestaurantRepository } from "../application/fakes";

const WITHOUT_PHOTO = ["monster-burger", "burger-91"];

function publishSql(slug: string) {
  const record = burgerBatch.find((r) => r.slug === slug);
  const condition = record && matchesRecord(record);
  if (!condition) throw new Error(`Sin condición para ${slug}`);
  return new PgDialect().sqlToQuery(condition);
}

describe("lote de hamburgueserías", () => {
  it("contiene trece locales nuevos, solo dos sin foto", () => {
    expect(burgerBatch).toHaveLength(13);
    expect(() => assertUniqueBatch(burgerBatch)).not.toThrow();
    expect(burgerBatch.filter((r) => r.photoUrl === null).map((r) => r.slug)).toEqual(WITHOUT_PHOTO);
    expect(burgerBatch.every((r) => r.photoUrl === null || existsSync(join(process.cwd(), "public", r.photoUrl)))).toBe(true);
    expect(burgerBatch.filter((r) => foodRestaurants.some((old) =>
      old.slug === r.slug || toSlug(old.name) === toSlug(r.name) || old.mapsUrl === r.mapsUrl))).toEqual([]);
  });

  it("no exige archivo a los locales sin foto, pero sí a los demás", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const config = { label: "hamburgueserías", productionUrlVar: "BURGER_PRODUCTION_DATABASE_URL" };
    expect(() => validateAssets({ ...config, batch: burgerBatch })).not.toThrow();
    const broken = burgerBatch.map((r) => (r.slug === "la-70" ? { ...r, photoUrl: "/pollerias/no-existe.webp" } : r));
    expect(() => validateAssets({ ...config, batch: broken })).toThrow("la-70");
    log.mockRestore();
  });

  it("compara bien la foto nula al inspeccionar", () => {
    const rows = burgerBatch.map((r) => ({ ...r, status: "hidden" as const }));
    expect(inspectVenueBatch(burgerBatch, rows).hidden).toHaveLength(13);
    const changed = rows.map((r) => (r.slug === "burger-91" ? { ...r, photoUrl: "/pollerias/burger-91.webp" } : r));
    expect(inspectVenueBatch(burgerBatch, changed).conflicts).toEqual(["burger-91"]);
  });

  it("al publicar usa IS NULL para la foto que falta y eq para las demás", () => {
    for (const slug of WITHOUT_PHOTO) {
      const query = publishSql(slug);
      expect(query.sql).toContain('"photo_url" is null');
      expect(query.params).not.toContain(null);
    }
    expect(publishSql("la-70").params).toContain("/pollerias/la-70.webp");
    expect(publishSql("la-70").sql).not.toContain("is null");
  });

  it("incluye los trece activos en catálogo, mapa y ruleta", async () => {
    const deps = {
      restaurants: createFakeRestaurantRepository(burgerBatch.map((r) => ({ ...r, id: r.slug }))),
      ratings: createFakeRatingRepository(),
      locations: createFakeRestaurantLocationRepository(burgerBatch.map(({ slug, latitude, longitude }) => ({ restaurantId: slug, location: { latitude, longitude } }))),
    };
    expect((await createListCatalogRestaurants(deps)("burger")).restaurants).toHaveLength(13);
    expect(await createListMapRestaurants(deps)()).toHaveLength(13);
    const entries = (await createListRouletteRestaurants(deps)()).map(({ restaurant, score }) => ({ slug: restaurant.slug, category: restaurant.category, score: score.score ? scoreToNumber(score.score) : null, ratingCount: score.voteCount }));
    expect(rouletteCandidates(entries, "burger", "any")).toHaveLength(13);
  });
});
