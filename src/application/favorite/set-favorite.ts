import type { FavoriteRepository } from "@/application/ports/favorite-repository";
import type { UserRepository } from "@/application/ports/user-repository";

export type SetFavoriteInput = {
  userId: string;
  restaurantId: string;
  /** Estado deseado, no un "toggle": repetir el pedido da el mismo resultado. */
  favorite: boolean;
};

export type SetFavoriteError = "user_not_found" | "restaurant_not_found";

export type SetFavoriteResult = { ok: true; favorite: boolean } | { ok: false; error: SetFavoriteError };

/** Guarda o quita un local. No se guarda uno oculto o inexistente, pero quitarlo siempre se puede. */
export function createSetFavorite(deps: { users: UserRepository; favorites: FavoriteRepository }) {
  return async function setFavorite(input: SetFavoriteInput): Promise<SetFavoriteResult> {
    const user = await deps.users.findById(input.userId);
    if (!user) {
      return { ok: false, error: "user_not_found" };
    }
    if (!input.favorite) {
      await deps.favorites.remove(user.id, input.restaurantId);
      return { ok: true, favorite: false };
    }
    const saved = await deps.favorites.addIfRestaurantActive(user.id, input.restaurantId);
    return saved ? { ok: true, favorite: true } : { ok: false, error: "restaurant_not_found" };
  };
}
