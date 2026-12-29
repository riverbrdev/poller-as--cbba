import { z } from "zod";
import { isInCochabamba, parseLocationInput } from "../../../domain/restaurant/location.ts";
import { toSlug } from "../../../domain/restaurant/slug.ts";
import { checkDbHost } from "../safe-host.ts";
import type { ExistingRestaurant } from "./food-categories-data.ts";

const venueSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(1),
  zone: z.string().trim().min(1),
  address: z.string().trim().min(1),
  mapsUrl: z.string().refine((value) => parseLocationInput(value).kind === "short_link"),
  latitude: z.number(),
  longitude: z.number(),
}).refine(isInCochabamba, "Ubicación fuera del área de Cochabamba");

// Coordenadas de la ficha exacta (no el centro del mapa); zonas aprobadas para el filtro.
const venues: z.input<typeof venueSchema>[] = [
  { slug: "il-nonno-giuliano", name: "Il Nonno Giuliano", zone: "Colcapirhua", address: "JQ39+6WC, Colcapirhua", mapsUrl: "https://maps.app.goo.gl/Gw2WZBNX9EmN7gQY8", latitude: -17.3969487, longitude: -66.2302191 },
  { slug: "picolina", name: "Picolina", zone: "Centro", address: "JV82+H6V, Cochabamba", mapsUrl: "https://maps.app.goo.gl/JK8EBhvv1ioTdBs99", latitude: -17.383505, longitude: -66.1494471 },
  { slug: "tramonti", name: "Tramonti", zone: "Norte", address: "Hermógenes Sejas A.", mapsUrl: "https://maps.app.goo.gl/1v8KBYQiAZJt9uN67", latitude: -17.3772958, longitude: -66.1508768 },
  { slug: "circus", name: "Circus Pizzería", zone: "Norte", address: "Av. Santa Cruz, casi ciclovía", mapsUrl: "https://maps.app.goo.gl/cBp5irW4XpacL4C26", latitude: -17.3703406, longitude: -66.1566243 },
  { slug: "porta-nuova", name: "Porta Nuova", zone: "Sarco", address: "Calle Inti Raymi", mapsUrl: "https://maps.app.goo.gl/z5MKKFg7ZwbeFzc69", latitude: -17.3655322, longitude: -66.1767996 },
  { slug: "zabdi", name: "Pizzería Zabdi", zone: "Tiquipaya", address: "MQ4R+P39, Tiquipaya", mapsUrl: "https://maps.app.goo.gl/KHNWtyNzS9EwTJ3X7", latitude: -17.3432237, longitude: -66.2097522 },
  { slug: "queen-pizza", name: "Queen Pizza", zone: "Norte", address: "Ver ubicación en Google Maps", mapsUrl: "https://maps.app.goo.gl/EFsjDRG5YtLPxUCW9", latitude: -17.3749255, longitude: -66.1600713 },
  { slug: "la-casa-del-sabor", name: "La Casa del Sabor Pizzería", zone: "Sarco", address: "Pasaje Suiza 1645", mapsUrl: "https://maps.app.goo.gl/ai8WXn9oYgHWqBTx5", latitude: -17.3751336, longitude: -66.1817428 },
  { slug: "fugazzeta", name: "Pizzería Fugazzeta", zone: "Norte", address: "Qoripacha 190", mapsUrl: "https://maps.app.goo.gl/Xv2AyWK8jMFDHMJy8", latitude: -17.3535679, longitude: -66.1678653 },
  { slug: "deprizza", name: "Deprizza", zone: "Norte", address: "Av. Pando (solo delivery)", mapsUrl: "https://maps.app.goo.gl/znabKu9b8zHQx4NQ8", latitude: -17.3756557, longitude: -66.1508399 },
  { slug: "inferno", name: "Inferno Pizzería", zone: "Norte", address: "Av. Pando esq. C. J. A. Rico Toro", mapsUrl: "https://maps.app.goo.gl/D85BxAkSZBSQWUqa6", latitude: -17.3685387, longitude: -66.1510001 },
  { slug: "masa-y-mana", name: "Masa y Maña", zone: "Sarco", address: "Ver ubicación en Google Maps", mapsUrl: "https://maps.app.goo.gl/4QNu66S7isqLd9sU6", latitude: -17.3769946, longitude: -66.1771762 },
  { slug: "manchegos", name: "Manchegos Pizzería", zone: "Sarco", address: "Av. D'Orbigny esq. Diego de Almagro", mapsUrl: "https://maps.app.goo.gl/spkTPc2CNosmS72N8", latitude: -17.3880196, longitude: -66.172591 },
  { slug: "pizzas-fuego", name: "Pizzas Fuego", zone: "Norte", address: "Av. América esq. Benjamín Guzmán", mapsUrl: "https://maps.app.goo.gl/4wPv3tRiMkJ5ww126", latitude: -17.3738115, longitude: -66.144617 },
  { slug: "el-club-de-la-pizza", name: "El Club de la Pizza", zone: "Este", address: "Calle Pedro Álvarez", mapsUrl: "https://maps.app.goo.gl/EqDxWE2W4idCKZG88", latitude: -17.3734287, longitude: -66.1208338 },
];

export const pizzaBatch = z.array(venueSchema).length(15).parse(venues).map((venue) => ({
  ...venue, category: "pizza" as const, photoUrl: `/pollerias/${venue.slug}.webp`,
}));
export type PizzaBatchRecord = (typeof pizzaBatch)[number];
export type ExistingPizzaBatchRecord = ExistingRestaurant & { latitude: number | null; longitude: number | null };

export function assertUniqueBatch(batch: readonly PizzaBatchRecord[]) {
  for (const values of [batch.map((r) => r.slug), batch.map((r) => toSlug(r.name)), batch.map((r) => r.mapsUrl)]) {
    if (new Set(values).size !== values.length) throw new Error("El lote contiene locales duplicados.");
  }
}

export function inspectPizzaBatch(batch: readonly PizzaBatchRecord[], existing: readonly ExistingPizzaBatchRecord[]) {
  const report = { missing: [] as string[], hidden: [] as string[], active: [] as string[], conflicts: [] as string[] };
  for (const expected of batch) {
    const row = existing.find((r) => r.slug === expected.slug);
    const duplicate = existing.some((r) => r.slug !== expected.slug &&
      (toSlug(r.name) === toSlug(expected.name) || r.mapsUrl === expected.mapsUrl));
    if (duplicate || (row && !Object.entries(expected).every(([key, value]) => row[key as keyof PizzaBatchRecord] === value))) {
      report.conflicts.push(expected.slug);
    } else if (!row) report.missing.push(expected.slug);
    else report[row.status].push(expected.slug);
  }
  return report;
}

/** Las dos guardas existentes deben coincidir con el host DEV confirmado. */
export function isPizzaDevEnvironment(env: Record<string, string | undefined>): boolean {
  return env.NODE_ENV !== "production" && env.VERCEL_ENV !== "production" &&
    checkDbHost(env.DATABASE_URL, env.SEED_EXPECTED_DB_HOST).ok &&
    checkDbHost(env.DATABASE_URL, env.E2E_EXPECTED_DB_HOST).ok;
}
