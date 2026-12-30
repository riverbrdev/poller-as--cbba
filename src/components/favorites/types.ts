import type { FoodCategory } from "@/domain/restaurant/category";

export type FavoriteInput = { restaurantId: string; favorite: boolean; slug: string; category: FoodCategory };
export type FavoriteActionResult = { ok: true; favorite: boolean } | { ok: false; error: string };
export type VisibilityActionResult = { ok: true; favoritesPublic: boolean } | { ok: false; error: string };
export type SetFavorite = (input: FavoriteInput) => Promise<FavoriteActionResult>;
export type SetVisibility = (isPublic: boolean) => Promise<VisibilityActionResult>;
