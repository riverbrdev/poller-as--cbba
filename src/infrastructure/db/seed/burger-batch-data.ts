import { z } from "zod";
import { venueSchema, type VenueInput } from "./venue-batch-data.ts";

// Coordenadas del punto exacto de cada enlace; zonas aprobadas para el filtro.
const venues: VenueInput[] = [
  { slug: "la-70", name: "La 70", zone: "Centro", address: "JR8R+CM3", mapsUrl: "https://maps.app.goo.gl/58p6QhGV96MJZVPT7", latitude: -17.3839884, longitude: -66.1582112 },
  { slug: "skinny-smash-burgers", name: "Skinny Smash Burgers", zone: "Norte", address: "Av. Melchor Urquidi", mapsUrl: "https://maps.app.goo.gl/fwwaooGuYNMGaHTV6", latitude: -17.3779934, longitude: -66.1495852 },
  { slug: "sharkys", name: "Sharkys", zone: "Norte", address: "Calle Tomás Frías esq. Beni, Edificio El Candil", mapsUrl: "https://maps.app.goo.gl/WuyWGzpyBURfdHoH7", latitude: -17.3769801, longitude: -66.1556038 },
  { slug: "tri-smash-burger", name: "Tri Smash Burger", zone: "Norte", address: "Calle Tarija", mapsUrl: "https://maps.app.goo.gl/y1FJf83HsGZuywrf9", latitude: -17.373987, longitude: -66.160735 },
  { slug: "caliza", name: "Caliza Food & Co", zone: "Norte", address: "Ver ubicación en Google Maps", mapsUrl: "https://maps.app.goo.gl/raJ2X9XaLHgqvgqp7", latitude: -17.3767223, longitude: -66.1612472 },
  { slug: "hamburgon", name: "Hamburgon", zone: "Centro", address: "Ver ubicación en Google Maps", mapsUrl: "https://maps.app.goo.gl/vRaobwwFNUL64HJT9", latitude: -17.3834807, longitude: -66.158574 },
  { slug: "monster-burger", name: "Monster Burger", zone: "Sarco", address: "Av. Beijing", mapsUrl: "https://maps.app.goo.gl/rnc3yzvTJAZbtK189", latitude: -17.3744152, longitude: -66.1803719 },
  { slug: "burger-91", name: "Burger 91", zone: "Norte", address: "Av. Santa Cruz", mapsUrl: "https://maps.app.goo.gl/NJ1MkKS1Yw8aAEHM9", latitude: -17.3719309, longitude: -66.1567645 },
  { slug: "choko-burger", name: "Choko Burger", zone: "Norte", address: "Ver ubicación en Google Maps", mapsUrl: "https://maps.app.goo.gl/UE8ijJDJyXfpSosc7", latitude: -17.3670388, longitude: -66.1574658 },
  { slug: "smashy-co", name: "Smashy & Co", zone: "Norte", address: "Calle Beni 211", mapsUrl: "https://maps.app.goo.gl/t8Y9Un4WXRoXGqhV9", latitude: -17.3767598, longitude: -66.1589481 },
  { slug: "1880-burger", name: "1880 Burger", zone: "Norte", address: "Ver ubicación en Google Maps", mapsUrl: "https://maps.app.goo.gl/fP1rxYP7ujCz2SQM6", latitude: -17.3752053, longitude: -66.1510463 },
  { slug: "burger-lab", name: "Burger Lab", zone: "Sarco", address: "Parque Demetrio Canelas 2070", mapsUrl: "https://maps.app.goo.gl/QSGBdWBx7uZRNBJD6", latitude: -17.3790815, longitude: -66.1733523 },
  { slug: "bars-burger", name: "Bars Burgers", zone: "Norte", address: "Ver ubicación en Google Maps", mapsUrl: "https://maps.app.goo.gl/Z5bKmCzzP51ZFMaAA", latitude: -17.3743512, longitude: -66.1594438 },
];

/** Locales que todavía no tienen foto: se cargan con photoUrl null. */
const withoutPhoto: ReadonlySet<string> = new Set(["monster-burger", "burger-91"]);

export const burgerBatch = z.array(venueSchema).length(13).parse(venues).map((venue) => ({
  ...venue, category: "burger" as const, photoUrl: withoutPhoto.has(venue.slug) ? null : `/pollerias/${venue.slug}.webp`,
}));
