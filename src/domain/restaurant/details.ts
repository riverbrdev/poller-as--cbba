import { toSlug } from "./slug";
import { isZone, type Zone } from "./zone";

/** Datos de una pollería que se escriben a mano: al sugerirla y al aprobarla se aplican las mismas reglas. */
export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 80;
export const ADDRESS_MIN_LENGTH = 5;
export const ADDRESS_MAX_LENGTH = 160;
export const MAPS_URL_MAX_LENGTH = 500;

const NAME_MIN_LETTERS = 2;

export type RestaurantDetailsInput = {
  name: string;
  zone: string;
  address: string;
  mapsUrl?: string | null;
};

export type RestaurantDetails = {
  name: string;
  zone: Zone;
  address: string;
  mapsUrl: string | null;
};

export type RestaurantDetailsError = "invalid_name" | "invalid_zone" | "invalid_address" | "invalid_maps_url";

export type RestaurantDetailsValidation =
  | { ok: true; details: RestaurantDetails }
  | { ok: false; error: RestaurantDetailsError };

const collapseSpaces = (value: string) => value.trim().replace(/\s+/g, " ");

const hasLengthBetween = (value: string, min: number, max: number) => value.length >= min && value.length <= max;

/** Exige letras o números de verdad: sin ellos la pollería no tendría una dirección web. */
export function isValidName(value: string): boolean {
  const name = collapseSpaces(value);
  return hasLengthBetween(name, NAME_MIN_LENGTH, NAME_MAX_LENGTH) && toSlug(name).replace(/-/g, "").length >= NAME_MIN_LETTERS;
}

export function isValidAddress(value: string): boolean {
  return hasLengthBetween(collapseSpaces(value), ADDRESS_MIN_LENGTH, ADDRESS_MAX_LENGTH);
}

const isPathUnder = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/**
 * Solo enlaces de Google Maps: los abren el admin y el público. Se compara el dominio exacto,
 * nunca si el texto "contiene" google.com ("https://google.com.malo.com").
 */
function isGoogleMapsUrl(value: string): boolean {
  if (value.length > MAPS_URL_MAX_LENGTH || !URL.canParse(value)) {
    return false;
  }
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "" || url.port !== "") {
    return false;
  }
  switch (url.hostname) {
    case "maps.app.goo.gl":
    case "maps.google.com":
      return true;
    case "goo.gl":
    case "google.com":
    case "www.google.com":
    case "google.com.bo":
    case "www.google.com.bo":
      return isPathUnder(url.pathname, "/maps");
    default:
      return false;
  }
}

/** El enlace es opcional: vacío también vale. */
export function isValidMapsUrl(value: string): boolean {
  const url = value.trim();
  return url === "" || isGoogleMapsUrl(url);
}

/** Valida todo y devuelve los datos listos para guardar: sin espacios de más y con el enlace vacío como null. */
export function validateRestaurantDetails(input: RestaurantDetailsInput): RestaurantDetailsValidation {
  const mapsUrl = input.mapsUrl ?? "";
  if (!isValidName(input.name)) {
    return { ok: false, error: "invalid_name" };
  }
  if (!isZone(input.zone)) {
    return { ok: false, error: "invalid_zone" };
  }
  if (!isValidAddress(input.address)) {
    return { ok: false, error: "invalid_address" };
  }
  if (!isValidMapsUrl(mapsUrl)) {
    return { ok: false, error: "invalid_maps_url" };
  }
  return {
    ok: true,
    details: {
      name: collapseSpaces(input.name),
      zone: input.zone,
      address: collapseSpaces(input.address),
      mapsUrl: mapsUrl.trim() || null,
    },
  };
}
