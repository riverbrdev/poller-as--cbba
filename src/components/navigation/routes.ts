import type { FoodCategory } from "@/domain/restaurant/category";

/** Rutas de la navegación principal (header en computadora y barra de pestañas en celular). */
export const HOME_HREF = "/";
export const RANKING_HREF = "/ranking";
export const MAP_HREF = "/mapa";
export const VERSUS_HREF = "/versus";
export const LOGIN_HREF = "/login";
export const CHRISTMAS_HREF = "/especial-navidad";
export const ROULETTE_HREF = "/ruleta";
export const ROOMS_HREF = "/sala";
export const FRIENDS_HREF = "/amigos";
export const FRIEND_SEARCH_HREF = `${FRIENDS_HREF}?tab=search`;
export const NEW_ROOM_HREF = `${ROOMS_HREF}/nueva`;

export function roomHref(token: string): string {
  return `${ROOMS_HREF}/${token}`;
}

/** Estado público de la sala que consulta la pantalla mientras está abierta. */
export function roomSnapshotHref(token: string): string {
  return `/api/salas/${token}`;
}

const RANKING_HREFS: Record<FoodCategory, string> = {
  chicken: RANKING_HREF,
  burger: `${RANKING_HREF}/hamburguesas`,
  pizza: `${RANKING_HREF}/pizzas`,
};

export function rankingHref(category: FoodCategory): string {
  return RANKING_HREFS[category];
}

/** Ficha canónica. Las pollerías conservan /polleria/[slug]: hay links compartidos (spec 006, FR-008). */
export function restaurantHref({ category, slug }: { category: FoodCategory; slug: string }): string {
  return category === "chicken" ? `/polleria/${slug}` : `/local/${slug}`;
}
