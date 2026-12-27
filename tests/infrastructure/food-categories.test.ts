import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { toSlug } from "../../src/domain/restaurant/slug";
import { parseLocationInput } from "../../src/domain/restaurant/location";
import {
  type ExistingRestaurant,
  foodRestaurants,
  foodRestaurantLocations,
  inspectCatalog,
  publishBlockers,
} from "../../src/infrastructure/db/seed/food-categories-data";

const loaded = (): ExistingRestaurant[] => foodRestaurants.map((r) => ({ ...r, status: "hidden" }));
const inspect = (rows: ExistingRestaurant[]) => inspectCatalog(foodRestaurants, rows);
const withFirst = (change: Partial<ExistingRestaurant>) => {
  const [first, ...rest] = loaded();
  return [{ ...first!, ...change }, ...rest];
};

describe("datos de hamburguesas y pizzas", () => {
  it("son 13 locales con slug único y válido: 6 de hamburguesas y 7 de pizzas", () => {
    expect(foodRestaurants).toHaveLength(13);
    expect(new Set(foodRestaurants.map((r) => r.slug)).size).toBe(13);
    for (const r of foodRestaurants) expect(toSlug(r.slug)).toBe(r.slug);
    expect(foodRestaurants.filter((r) => r.category === "burger")).toHaveLength(6);
    expect(foodRestaurants.filter((r) => r.category === "pizza")).toHaveLength(7);
  });

  it("cada local apunta a su foto y el archivo existe", () => {
    for (const r of foodRestaurants) {
      expect(r.photoUrl).toBe(`/pollerias/${r.slug}.webp`);
      expect(existsSync(join(process.cwd(), "public", r.photoUrl))).toBe(true);
    }
  });

  it("las hamburgueserías enlazan a su ficha y las pizzas conservan su enlace por coordenadas", () => {
    for (const r of foodRestaurants) {
      const parsed = parseLocationInput(r.mapsUrl);
      if (r.category === "burger") {
        expect(parsed.kind).toBe("short_link");
      } else {
        expect(parsed).toEqual({ kind: "coordinates", location: foodRestaurantLocations[r.slug] });
      }
    }
  });
});

describe("estado de la carga", () => {
  it("con la base vacía faltan todos y no se puede publicar", () => {
    const report = inspect([]);
    expect(report.missing).toHaveLength(13);
    expect(publishBlockers(report)).toHaveLength(1);
  });

  it("con los 13 ocultos y completos se puede publicar", () => {
    const report = inspect(loaded());
    expect(report.hidden).toHaveLength(13);
    expect(publishBlockers(report)).toEqual([]);
  });

  it("un slug con otra categoría es conflicto", () => {
    const report = inspect(withFirst({ category: "chicken" }));
    expect(report.conflicts).toEqual(["burgerhaus-cafe"]);
    expect(report.hidden).toHaveLength(12);
    expect(publishBlockers(report)).toHaveLength(1);
  });

  it("no publica si falta uno, si alguno ya está activo o si le faltan datos", () => {
    expect(publishBlockers(inspect(loaded().slice(1)))).toHaveLength(1);
    expect(publishBlockers(inspect(withFirst({ status: "active" })))).toHaveLength(1);
    for (const change of [{ mapsUrl: null }, { address: "  " }, { zone: "" }, { name: "" }]) {
      expect(publishBlockers(inspect(withFirst(change)))).toHaveLength(1);
    }
  });

  it("informa los cargados sin foto, activos u ocultos, sin impedir publicar", () => {
    for (const photoUrl of [null, "", "  "]) {
      const report = inspect(withFirst({ photoUrl }));
      expect(report.withoutPhoto).toEqual(["burgerhaus-cafe"]);
      expect(publishBlockers(report)).toEqual([]);
    }
    expect(inspect(withFirst({ photoUrl: null, status: "active" })).withoutPhoto).toEqual(["burgerhaus-cafe"]);
  });

  it("no marca como sin foto al que ya tiene otra, al faltante ni al de otra categoría", () => {
    expect(inspect(withFirst({ photoUrl: "/pollerias/otra.webp" })).withoutPhoto).toEqual([]);
    expect(inspect([]).withoutPhoto).toEqual([]);
    expect(inspect(withFirst({ photoUrl: null, category: "chicken" })).withoutPhoto).toEqual([]);
  });
});
