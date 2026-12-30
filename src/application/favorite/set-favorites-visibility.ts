import type { FavoritesVisibilityRepository } from "@/application/ports/favorite-repository";

export type SetFavoritesVisibilityResult =
  | { ok: true; favoritesPublic: boolean }
  | { ok: false; error: "user_not_found" };

export function createSetFavoritesVisibility(deps: { visibility: FavoritesVisibilityRepository }) {
  return async function setFavoritesVisibility(userId: string, isPublic: boolean): Promise<SetFavoritesVisibilityResult> {
    const updated = await deps.visibility.setPublic(userId, isPublic);
    return updated ? { ok: true, favoritesPublic: isPublic } : { ok: false, error: "user_not_found" };
  };
}
