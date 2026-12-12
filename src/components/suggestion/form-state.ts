/** Campos de una pollería que se escriben a mano, en el orden en que se muestran. */
export type RestaurantField = "name" | "zone" | "address" | "mapsUrl";

export type RestaurantFieldValues = Record<RestaurantField, string>;

/** Campos con error. El texto visible vive en messages.ts. */
export type FieldErrors = Partial<Record<RestaurantField, true>>;

export const EMPTY_FIELDS: RestaurantFieldValues = { name: "", zone: "", address: "", mapsUrl: "" };

const FIELD_BY_ERROR: Record<string, RestaurantField> = {
  invalid_name: "name",
  invalid_zone: "zone",
  invalid_address: "address",
  invalid_maps_url: "mapsUrl",
};

/** Separa un código de error del caso de uso: o es de un campo, o es un aviso general. */
export function splitError(code: string): { fieldErrors: FieldErrors; error: string | null } {
  const field = FIELD_BY_ERROR[code];
  return field ? { fieldErrors: { [field]: true }, error: null } : { fieldErrors: {}, error: code };
}

export type SuggestionFormState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "error"; fieldErrors: FieldErrors; error: string | null };
