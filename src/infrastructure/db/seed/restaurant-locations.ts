// Ubicación de cada local del seed (spec 004).
// Pollerías: punto del lugar (!3d!4d) de la cabecera Location de su enlace corto, leído el 2026-12-26.
// Hamburguesas y pizzas: se leen de su mapsUrl.
import { parseLocationInput, type Coordinates } from "../../../domain/restaurant/location.ts";
import { foodRestaurants } from "./food-categories-data.ts";

const chickenLocations: Readonly<Record<string, Coordinates>> = {
  "lolo-chicken": { latitude: -17.387157, longitude: -66.1582267 },
  "chickens-kingdom": { latitude: -17.3788745, longitude: -66.1593992 },
  "chesters-fried-chicken": { latitude: -17.3729831, longitude: -66.1511238 },
  "pollos-vizzios": { latitude: -17.3693146, longitude: -66.1582133 },
  "pollos-choco-express": { latitude: -17.3828377, longitude: -66.1683838 },
  "holly-molly": { latitude: -17.3833452, longitude: -66.1641738 },
  "pampeno": { latitude: -17.3791536, longitude: -66.160486 },
  "lousiana-fried-chiken": { latitude: -17.3789195, longitude: -66.176015 },
  "panchita": { latitude: -17.3726186, longitude: -66.1596145 },
  "pollos-tuty": { latitude: -17.371251, longitude: -66.1641369 },
  "mama-chiken": { latitude: -17.3802574, longitude: -66.1511697 },
  "tropical-chiken": { latitude: -17.3727738, longitude: -66.1603415 },
  "gori-chiken-central": { latitude: -17.3688143, longitude: -66.1759671 },
  "rost-fried-chiken": { latitude: -17.3781411, longitude: -66.1517798 },
  "friends-chicken": { latitude: -17.3702253, longitude: -66.1568399 },
  "chiqui-broaster": { latitude: -17.3815401, longitude: -66.1860287 },
  "chicken-brothers": { latitude: -17.3650528, longitude: -66.1774715 },
  "la-turuleca": { latitude: -17.3735002, longitude: -66.1497966 },
  "ricono": { latitude: -17.391539, longitude: -66.152382 },
};

function locationFromMapsUrl(slug: string, mapsUrl: string): Coordinates {
  const parsed = parseLocationInput(mapsUrl);
  if (parsed.kind !== "coordinates") throw new Error(`Sin coordenadas legibles: ${slug}`);
  return parsed.location;
}

export const restaurantLocations: Readonly<Record<string, Coordinates>> = {
  ...chickenLocations,
  ...Object.fromEntries(foodRestaurants.map((r) => [r.slug, locationFromMapsUrl(r.slug, r.mapsUrl)])),
};
