// Validación en el borde (CLAUDE.md, regla 4). Las reglas salen de domain/ para no duplicarlas.
import { z } from "zod";
import { isValidAddress, isValidMapsUrl, isValidName } from "@/domain/restaurant/details";
import { ZONES } from "@/domain/restaurant/zone";
import type { FieldErrors, RestaurantField } from "@/components/suggestion/form-state";

/** Datos de una pollería escritos a mano: los comparten sugerir y aprobar. */
export const restaurantDetailsSchema = z.object({
  name: z.string({ error: "invalid_name" }).refine(isValidName, { message: "invalid_name" }),
  zone: z.enum(ZONES, { message: "invalid_zone" }),
  address: z.string({ error: "invalid_address" }).refine(isValidAddress, { message: "invalid_address" }),
  mapsUrl: z.string().refine(isValidMapsUrl, { message: "invalid_maps_url" }).default(""),
});

const FIELDS = Object.keys(restaurantDetailsSchema.shape) as RestaurantField[];

/** Qué campos fallaron, para mostrar el mensaje junto a cada uno. */
export function fieldErrorsFrom(issues: { path: PropertyKey[] }[]): FieldErrors {
  const failed = new Set(issues.map((issue) => issue.path[0]));
  return Object.fromEntries(FIELDS.filter((field) => failed.has(field)).map((field) => [field, true]));
}
