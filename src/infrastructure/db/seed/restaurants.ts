// Pollerías iniciales. Las fotos están en public/pollerias/<slug>.webp.
import { toSlug } from "../../../domain/restaurant/slug.ts";

export type SeedRestaurant = {
  name: string;
  zone: string;
  address: string;
  mapsUrl: string;
  // Slug fijo para locales renombrados: evita que el seed cree un duplicado con el nombre nuevo.
  slug?: string;
};

export const seedRestaurants: SeedRestaurant[] = [
  {
    name: "Lolo Chicken",
    zone: "Centro",
    address: "Baptista entre Calle España",
    mapsUrl: "https://maps.app.goo.gl/YTtH4iUrwjWZrHTWA",
  },
  {
    name: "Chicken's Kingdom",
    zone: "Norte",
    address: "Presidente Tejada, Av. Gualberto Villarroel 1160",
    mapsUrl: "https://maps.app.goo.gl/2uqpUTMeApJPcmSx9",
  },
  {
    name: "Chester's",
    slug: "chesters-fried-chicken",
    zone: "Norte",
    address: "Av. América",
    mapsUrl: "https://maps.app.goo.gl/xtg22FRnr4c7x4vNA",
  },
  {
    name: "Pollos Vizzio's",
    zone: "Norte",
    address: "Av. Julio Rodríguez Morales, Villarroel",
    mapsUrl: "https://maps.app.goo.gl/pBUH9dknMgaq9H329",
  },
  {
    name: "Pollos Choco Express",
    zone: "Norte",
    address: "Av. Martin De La Rocha 1531",
    mapsUrl: "https://maps.app.goo.gl/xq7Q7ZjrFr3nnCS16",
  },
  {
    name: "Holly Molly",
    zone: "Norte",
    address: "Av. Calancha entre Av. Humboldt",
    mapsUrl: "https://maps.app.goo.gl/JiHVtznPFoNmAXDq5",
  },
  {
    name: "Pampeño",
    zone: "Norte",
    address: "Av. Libertador",
    mapsUrl: "https://maps.app.goo.gl/uuQVYVVzKWHbZFjBA",
  },
  {
    name: "Lousiana Fried Chiken",
    zone: "Norte",
    address: "Av. Libertador",
    mapsUrl: "https://maps.app.goo.gl/7q9j9gCrFCMkSVy36",
  },
  {
    name: "Panchita",
    zone: "Norte",
    address: "Av. America",
    mapsUrl: "https://maps.app.goo.gl/j5e9UTRBYVpTdimW9",
  },
  {
    name: "Pollos Tuty",
    zone: "Norte",
    address: "Calle Adela Zamudio",
    mapsUrl: "https://maps.app.goo.gl/Js8utS92Zo2QNFuX9",
  },
  {
    name: "Mama Chiken",
    zone: "Norte",
    address: "MegaCenter",
    mapsUrl: "https://maps.app.goo.gl/L33d6d1z7fzGMf7W9",
  },
  {
    name: "Tropical Chiken",
    zone: "Norte",
    address: "Av. America",
    mapsUrl: "https://maps.app.goo.gl/9AVeRmiWu2zTsDX66",
  },
  {
    name: "Gori Chiken (Central)",
    zone: "Norte",
    address: "Media cuadra al norte de Av. Melchor Pérez de Olguín, Cochabamba",
    mapsUrl: "https://maps.app.goo.gl/FGewzoYzf7iRCN2KA",
  },
  {
    name: "Rost Fried Chiken",
    zone: "Norte",
    address: "Av. Pando entre Tupiza y Blvd. de la Recoleta 1140, Cochabamba",
    mapsUrl: "https://maps.app.goo.gl/TRrtKfJNxDLyhZwt7",
  },
  {
    name: "Friend's Chicken",
    zone: "Norte",
    address: "Av. Santa Cruz esq. Ciclovía",
    mapsUrl: "https://maps.app.goo.gl/SR5a7bp6rKV57m6C6",
  },
  {
    name: "Chiqui Broaster",
    zone: "Sarco",
    address: "Av. J. Manuel Villa Vicencio, 1074",
    mapsUrl: "https://maps.app.goo.gl/176DBkadNwNcDPMAA",
  },
  {
    name: "Chicken Brothers",
    zone: "Norte",
    address: "Av. Simón López 1119, Cochabamba",
    mapsUrl: "https://maps.app.goo.gl/zEHZw64sFxPK3ABZA",
  },
  {
    name: "La Turuleca",
    zone: "Norte",
    address: "Av. Circunvalación esq. Av. Melchor Urquidi, Cochabamba",
    mapsUrl: "https://maps.app.goo.gl/wkqCu32aWLWr9mWW8",
  },
  {
    name: "Ricono",
    zone: "Centro",
    address: "Av. Heroínas esq. Antezana",
    mapsUrl: "https://maps.app.goo.gl/vRpwetbbLCSGBUpu6",
  },
];

// Slug con el que se guarda cada pollería: el fijado, o el derivado del nombre.
export function seedSlug(restaurant: SeedRestaurant): string {
  return restaurant.slug ?? toSlug(restaurant.name);
}
