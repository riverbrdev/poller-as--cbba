// Piezas comunes de las cargas controladas de locales (pizzerías, hamburgueserías), como funciones puras.
import { z } from "zod";
import type { FoodCategory } from "../../../domain/restaurant/category.ts";
import { isInCochabamba, parseLocationInput } from "../../../domain/restaurant/location.ts";
import { toSlug } from "../../../domain/restaurant/slug.ts";
import { checkDbHost } from "../safe-host.ts";
import type { ExistingRestaurant } from "./food-categories-data.ts";

export const venueSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(1),
  zone: z.string().trim().min(1),
  address: z.string().trim().min(1),
  mapsUrl: z.string().refine((value) => parseLocationInput(value).kind === "short_link"),
  latitude: z.number(),
  longitude: z.number(),
}).refine(isInCochabamba, "Ubicación fuera del área de Cochabamba");

export type VenueInput = z.input<typeof venueSchema>;
export type VenueBatchRecord = z.output<typeof venueSchema> & { category: FoodCategory; photoUrl: string | null };
export type ExistingVenueBatchRecord = ExistingRestaurant & { latitude: number | null; longitude: number | null };

export function assertUniqueBatch(batch: readonly VenueBatchRecord[]) {
  for (const values of [batch.map((r) => r.slug), batch.map((r) => toSlug(r.name)), batch.map((r) => r.mapsUrl)]) {
    if (new Set(values).size !== values.length) throw new Error("El lote contiene locales duplicados.");
  }
}

export function inspectVenueBatch(batch: readonly VenueBatchRecord[], existing: readonly ExistingVenueBatchRecord[]) {
  const report = { missing: [] as string[], hidden: [] as string[], active: [] as string[], conflicts: [] as string[] };
  for (const expected of batch) {
    const row = existing.find((r) => r.slug === expected.slug);
    const duplicate = existing.some((r) => r.slug !== expected.slug &&
      (toSlug(r.name) === toSlug(expected.name) || r.mapsUrl === expected.mapsUrl));
    if (duplicate || (row && !Object.entries(expected).every(([key, value]) => row[key as keyof VenueBatchRecord] === value))) {
      report.conflicts.push(expected.slug);
    } else if (!row) report.missing.push(expected.slug);
    else report[row.status].push(expected.slug);
  }
  return report;
}

/** Las dos guardas existentes deben coincidir con el host DEV confirmado. */
export function isDevEnvironment(env: Record<string, string | undefined>): boolean {
  return env.NODE_ENV !== "production" && env.VERCEL_ENV !== "production" &&
    checkDbHost(env.DATABASE_URL, env.SEED_EXPECTED_DB_HOST).ok &&
    checkDbHost(env.DATABASE_URL, env.E2E_EXPECTED_DB_HOST).ok;
}
