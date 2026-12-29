import { z } from "zod";
import { venueSchema, type VenueBatchRecord, type VenueInput } from "./venue-batch-data.ts";

export {
  assertUniqueBatch,
  inspectVenueBatch as inspectPizzaBatch,
  isDevEnvironment as isPizzaDevEnvironment,
} from "./venue-batch-data.ts";

// Coordenadas de la ficha exacta (no el centro del mapa); zonas aprobadas para el filtro.
const venues: VenueInput[] = [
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
export type PizzaBatchRecord = VenueBatchRecord;
