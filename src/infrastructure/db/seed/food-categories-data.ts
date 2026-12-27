// Los 13 locales de hamburguesas y pizzas (spec 006, datos de Google Maps del 2026-12-24)
// y las decisiones de la carga como funciones puras (sin base).
import type { FoodCategory } from "../../../domain/restaurant/category.ts";
import type { Coordinates } from "../../../domain/restaurant/location.ts";

export type FoodRestaurant = {
  slug: string;
  name: string;
  category: Exclude<FoodCategory, "chicken">;
  zone: string;
  address: string;
  mapsUrl: string;
  photoUrl: string;
};

export type ExistingRestaurant = {
  slug: string;
  name: string;
  category: FoodCategory;
  status: "active" | "hidden";
  zone: string;
  address: string;
  mapsUrl: string | null;
  photoUrl: string | null;
};

const mapsUrl = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

type Venue = Omit<FoodRestaurant, "photoUrl" | "mapsUrl"> & { location: Coordinates; profileUrl?: string };

const venues: readonly Venue[] = [
  { slug: "burgerhaus-cafe", name: "Burgerhaus & Café", category: "burger", zone: "Norte", address: "Av. Melchor Urquidi", location: { latitude: -17.3763294, longitude: -66.1495292 }, profileUrl: "https://maps.app.goo.gl/vdUUAhyQTTWqCcvHA" },
  { slug: "burger-king-prado", name: "Burger King Prado", category: "burger", zone: "Centro", address: "Av. José Ballivián (El Prado)", location: { latitude: -17.3832574, longitude: -66.1595453 }, profileUrl: "https://maps.app.goo.gl/syEgr26vdZiGEVTG9" },
  { slug: "krustys", name: "Krusty's", category: "burger", zone: "Sarco", address: "Tadeo Haenke esq. Av. Melchor Pérez de Olguín", location: { latitude: -17.3821918, longitude: -66.1756563 }, profileUrl: "https://maps.app.goo.gl/o2Y4cEMPU8BWZhLr7" },
  { slug: "pepones", name: "Pepones", category: "burger", zone: "Norte", address: "Calle Juan Capriles", location: { latitude: -17.3721991, longitude: -66.1531284 }, profileUrl: "https://maps.app.goo.gl/HT7PjnuMJzPtbYmg6" },
  { slug: "porky-hamburguesas", name: "Porky Hamburguesas", category: "burger", zone: "Norte", address: "JRVW+694", location: { latitude: -17.3573804, longitude: -66.1541402 }, profileUrl: "https://maps.app.goo.gl/8i8KgBRmKqgL3Rei9" },
  { slug: "lils-burger", name: "Lils Burger", category: "burger", zone: "Norte", address: "Av. Melchor Urquidi, Parque Fidel Anze", location: { latitude: -17.3689699, longitude: -66.1497188 }, profileUrl: "https://maps.app.goo.gl/XLLYnUu2MouQNkDW6" },
  { slug: "elis", name: "Eli's Pizzería", category: "pizza", zone: "Sarco", address: "Plaza de comidas IC Norte, Av. D'Orbigny", location: { latitude: -17.3881761, longitude: -66.1801815 } },
  { slug: "bricks", name: "Bricks Pizzería", category: "pizza", zone: "Norte", address: "Av. América", location: { latitude: -17.3727988, longitude: -66.1602913 } },
  { slug: "cozzolisi", name: "Cozzolisi", category: "pizza", zone: "Norte", address: "Av. Pando 1177", location: { latitude: -17.3772331, longitude: -66.1513676 } },
  { slug: "maesma", name: "Maesma Pizzería", category: "pizza", zone: "Centro", address: "Av. José Ballivián", location: { latitude: -17.3859865, longitude: -66.1574459 } },
  { slug: "malcriada", name: "Malcriada Pizzerías", category: "pizza", zone: "Norte", address: "Av. Melchor Urquidi", location: { latitude: -17.3774449, longitude: -66.1495692 } },
  { slug: "don-corleone", name: "Don Corleone", category: "pizza", zone: "Norte", address: "Av. Portales esq. Trinidad, Torre Santinno", location: { latitude: -17.3754775, longitude: -66.1579516 } },
  { slug: "retro-pizza", name: "Retro Pizza", category: "pizza", zone: "Centro", address: "JR7V+G99", location: { latitude: -17.3862076, longitude: -66.1565304 } },
];

/** La foto de cada local es public/pollerias/<slug>.webp, igual que las pollerías. */
export const foodRestaurants: readonly FoodRestaurant[] = venues.map(({ location, profileUrl, ...venue }) => ({
  ...venue,
  mapsUrl: profileUrl ?? mapsUrl(location.latitude, location.longitude),
  photoUrl: `/pollerias/${venue.slug}.webp`,
}));

export const foodRestaurantLocations: Readonly<Record<string, Coordinates>> = Object.fromEntries(
  venues.map(({ slug, location }) => [slug, location]),
);

export type CatalogReport = {
  /** Locales de la lista que ya están en la base con su categoría. */
  hidden: string[];
  active: string[];
  missing: string[];
  /** Slugs ocupados por un local de otra categoría: es otro local. */
  conflicts: string[];
  /** Ya cargados pero sin algún dato obligatorio. */
  incomplete: string[];
  /** Ya cargados sin foto. No impide publicar. */
  withoutPhoto: string[];
};

const isBlank = (value: string | null) => value === null || value.trim() === "";

export function inspectCatalog(
  expected: readonly FoodRestaurant[],
  existing: readonly ExistingRestaurant[],
): CatalogReport {
  const bySlug = new Map(existing.map((row) => [row.slug, row]));
  const report: CatalogReport = { hidden: [], active: [], missing: [], conflicts: [], incomplete: [], withoutPhoto: [] };
  for (const { slug, category } of expected) {
    const row = bySlug.get(slug);
    if (!row) report.missing.push(slug);
    else if (row.category !== category) report.conflicts.push(slug);
    else {
      report[row.status].push(slug);
      if ([row.name, row.zone, row.address, row.mapsUrl].some(isBlank)) report.incomplete.push(slug);
      if (isBlank(row.photoUrl)) report.withoutPhoto.push(slug);
    }
  }
  return report;
}

/** Motivos por los que no se puede publicar. Lista vacía: están los locales completos y ocultos. */
export function publishBlockers(report: CatalogReport): string[] {
  const reasons: [string, string[]][] = [
    ["faltan", report.missing],
    ["slugs ocupados por otro local", report.conflicts],
    ["ya están activos", report.active],
    ["tienen datos incompletos", report.incomplete],
  ];
  return reasons.filter(([, slugs]) => slugs.length > 0).map(([label, slugs]) => `${label}: ${slugs.join(", ")}`);
}
