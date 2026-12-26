/** Ubicación de los locales (spec 004): área de Cochabamba, distancia y lectura de lo que pega el admin. */
export type Coordinates = { latitude: number; longitude: number };

export const COCHABAMBA_AREA = {
  minLatitude: -17.5,
  maxLatitude: -17.28,
  minLongitude: -66.35,
  maxLongitude: -65.98,
} as const;

export const COCHABAMBA_CENTER: Coordinates = { latitude: -17.3895, longitude: -66.1568 };

export function isInCochabamba({ latitude, longitude }: Coordinates): boolean {
  return (
    latitude >= COCHABAMBA_AREA.minLatitude &&
    latitude <= COCHABAMBA_AREA.maxLatitude &&
    longitude >= COCHABAMBA_AREA.minLongitude &&
    longitude <= COCHABAMBA_AREA.maxLongitude
  );
}

const EARTH_RADIUS_METERS = 6_371_000;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Distancia en línea recta (haversine). */
export function distanceInMeters(a: Coordinates, b: Coordinates): number {
  const halfLatitude = toRadians(b.latitude - a.latitude) / 2;
  const halfLongitude = toRadians(b.longitude - a.longitude) / 2;
  const h =
    Math.sin(halfLatitude) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(halfLongitude) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type LocationInput =
  | { kind: "coordinates"; location: Coordinates }
  | { kind: "short_link"; code: string }
  | { kind: "outside_area" }
  | { kind: "unreadable" };

const MAX_INPUT_LENGTH = 2000;
const UNREADABLE: LocationInput = { kind: "unreadable" };
const GOOGLE_HOSTS: readonly string[] = ["google.com", "www.google.com", "maps.google.com"];
const SHORT_LINK_HOST = "maps.app.goo.gl";
// Enlaces copiados sin "https://": solo con el host exacto de la lista, seguido de "/".
const BARE_LINK = /^(?:maps\.app\.goo\.gl|(?:www\.|maps\.)?google\.com)\//i;
const SHARED_SHORT_LINK = /^(?:https:\/\/)?maps\.app\.goo\.gl\//i;
const IN_PARENTHESES = /^\(([^()]*)\)$/;

const NUMBER = String.raw`(-?\d+(?:\.\d+)?)`;
const PAIR = new RegExp(String.raw`^${NUMBER}\s*,\s*${NUMBER}$`);
// Punto del lugar en un enlace de Google. El "@lat,lng" es el centro de la pantalla y no se usa nunca.
const PLACE_POINT = new RegExp(String.raw`!3d${NUMBER}!4d${NUMBER}(?![\d.])`, "g");

function fromMatch(match: RegExpMatchArray | null | undefined): LocationInput {
  if (!match) return UNREADABLE;
  const location = { latitude: Number(match[1]), longitude: Number(match[2]) };
  return isInCochabamba(location) ? { kind: "coordinates", location } : { kind: "outside_area" };
}

function parseUrl(text: string): LocationInput {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return UNREADABLE;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return UNREADABLE;

  if (url.hostname === SHORT_LINK_HOST) {
    const code = /^\/([A-Za-z0-9_-]+)$/.exec(url.pathname)?.[1];
    return code ? { kind: "short_link", code } : UNREADABLE;
  }
  if (!GOOGLE_HOSTS.includes(url.hostname)) return UNREADABLE;

  const placePoint = [...url.href.matchAll(PLACE_POINT)].at(-1);
  if (placePoint) return fromMatch(placePoint);
  const query = url.searchParams.get("q") ?? url.searchParams.get("query");
  return fromMatch(PAIR.exec(query?.trim() ?? ""));
}

/** Al compartir desde el celular, Maps pone el nombre del local delante del enlace corto. */
function extractLink(input: string): string {
  const last = input.split(/\s+/).at(-1) ?? "";
  const link = SHARED_SHORT_LINK.test(last) ? last : input;
  return BARE_LINK.test(link) ? `https://${link}` : link;
}

/** Lee "lat, lng" (con o sin paréntesis) o un enlace de Google Maps. */
export function parseLocationInput(text: string): LocationInput {
  const input = text.trim();
  if (input.length > MAX_INPUT_LENGTH) return UNREADABLE;
  const pair = PAIR.exec(IN_PARENTHESES.exec(input)?.[1]?.trim() ?? input);
  return pair ? fromMatch(pair) : parseUrl(extractLink(input));
}
