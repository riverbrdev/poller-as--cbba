"use server";

import { updateTag } from "next/cache";
import { RESTAURANT_LOCATIONS_CACHE_TAG } from "@/app/_data/restaurants";
import { previewLocationSchema, saveLocationSchema } from "@/app/admin/_lib/location-schemas";
import { FORBIDDEN_ERROR, GENERIC_ERROR, INVALID_INPUT_ERROR } from "@/app/admin/_lib/raffle-messages";
import type { ResolveLocationInputResult } from "@/application/admin/resolve-location-input";
import type { SetRestaurantLocationResult } from "@/application/admin/set-restaurant-location";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";
import type { Coordinates } from "@/domain/restaurant/location";

type Failure = { ok: false; error: string };

const UNREADABLE_ERROR =
  "No pude leer eso. Pega las coordenadas (latitud, longitud) de un punto en Cochabamba o un enlace de Google Maps.";

const PREVIEW_ERRORS: Record<Extract<ResolveLocationInputResult, { ok: false }>["error"], string> = {
  forbidden: FORBIDDEN_ERROR,
  unreadable: UNREADABLE_ERROR,
  outside_area: "Ese punto está fuera de Cochabamba.",
  link_without_point:
    "Ese enlace no trae el punto exacto. En Google Maps, copia las coordenadas y pégalas aquí.",
  link_unavailable: "No pudimos abrir el enlace. Intenta de nuevo o pega las coordenadas.",
};

const SAVE_ERRORS: Record<Extract<SetRestaurantLocationResult, { ok: false }>["error"], string> = {
  forbidden: FORBIDDEN_ERROR,
  outside_area: "Ese punto está fuera de Cochabamba. No se guardó.",
  not_found: "No encontramos ese local.",
};

/**
 * Autorización del pedido, en el servidor y en cada acción (sesión + rol + correo en la lista).
 * Los casos de uso la vuelven a comprobar. Cualquier excepción se vuelve un mensaje genérico.
 */
async function runAsAdmin<T>(operation: string, run: (adminId: string) => Promise<T | Failure>): Promise<T | Failure> {
  try {
    const userId = (await auth())?.user.id;
    if (!userId || !(await useCases.getAdminAccess(userId)).ok) return { ok: false, error: FORBIDDEN_ERROR };
    return await run(userId);
  } catch (error) {
    console.error("location admin action failed", operation, error);
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function previewLocationAction(input: {
  text: string;
}): Promise<{ ok: true; location: Coordinates } | Failure> {
  return runAsAdmin<{ ok: true; location: Coordinates }>("preview", async (adminId) => {
    const parsed = previewLocationSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: UNREADABLE_ERROR };
    const result = await useCases.resolveLocationInput(adminId, parsed.data.text);
    return result.ok ? result : { ok: false, error: PREVIEW_ERRORS[result.error] };
  });
}

export async function saveLocationAction(input: {
  restaurantId: string;
  latitude: number;
  longitude: number;
}): Promise<{ ok: true } | Failure> {
  return runAsAdmin<{ ok: true }>("save", async (adminId) => {
    const parsed = saveLocationSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: INVALID_INPUT_ERROR };
    const { restaurantId, latitude, longitude } = parsed.data;
    const result = await useCases.setRestaurantLocation(adminId, { restaurantId, location: { latitude, longitude } });
    if (!result.ok) return { ok: false, error: SAVE_ERRORS[result.error] };
    updateTag(RESTAURANT_LOCATIONS_CACHE_TAG);
    return { ok: true };
  });
}
