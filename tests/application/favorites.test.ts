import { describe, expect, it } from "vitest";
import { createListMyFavorites } from "@/application/favorite/list-my-favorites";
import { createSetFavorite } from "@/application/favorite/set-favorite";
import { createSetFavoritesVisibility } from "@/application/favorite/set-favorites-visibility";
import type { FavoriteRow } from "@/application/ports/favorite-repository";
import { createFakeFavoriteRepository, createFakeUserRepository } from "./fakes";

const restaurant = (id: string, extra: Partial<FavoriteRow> = {}): FavoriteRow => ({
  restaurantId: id, slug: id, name: id, zone: "Centro", category: "chicken", photoUrl: null, scores: null, ...extra,
});

function setup() {
  const users = createFakeUserRepository([
    { id: "u1", username: "berni", googleId: "g1", passwordHash: null, name: "Nombre", email: "a@example.com", avatarUrl: null },
  ]);
  const favorites = createFakeFavoriteRepository(
    [
      restaurant("rated", { scores: { flavor: 10, portion: 9, service: 8, place: 6 } }),
      restaurant("untried"),
      { ...restaurant("hidden"), active: false },
    ],
    { u1: true },
  );
  return {
    favorites,
    setFavorite: createSetFavorite({ users, favorites }),
    list: createListMyFavorites({ favorites }),
    setVisibility: createSetFavoritesVisibility({ visibility: favorites }),
  };
}

describe("setFavorite", () => {
  it("guarda una sola vez aunque se repita y permite quitar", async () => {
    const { setFavorite, list } = setup();
    const input = { userId: "u1", restaurantId: "untried", favorite: true };
    expect(await setFavorite(input)).toEqual({ ok: true, favorite: true });
    expect(await setFavorite(input)).toEqual({ ok: true, favorite: true });
    expect(await list("u1")).toHaveLength(1);
    expect(await setFavorite({ ...input, favorite: false })).toEqual({ ok: true, favorite: false });
    expect(await list("u1")).toEqual([]);
  });

  it.each(["hidden", "no-existe"])("no guarda un local oculto o inexistente (%s), pero sí deja quitarlo", async (restaurantId) => {
    const { setFavorite } = setup();
    expect(await setFavorite({ userId: "u1", restaurantId, favorite: true })).toEqual({
      ok: false, error: "restaurant_not_found",
    });
    expect(await setFavorite({ userId: "u1", restaurantId, favorite: false })).toEqual({ ok: true, favorite: false });
  });

  it("rechaza una cuenta que no existe", async () => {
    expect(await setup().setFavorite({ userId: "no", restaurantId: "untried", favorite: true })).toEqual({
      ok: false, error: "user_not_found",
    });
  });
});

describe("listMyFavorites", () => {
  it("lista del más reciente al más antiguo con mi nota o null", async () => {
    const { setFavorite, list } = setup();
    await setFavorite({ userId: "u1", restaurantId: "rated", favorite: true });
    await setFavorite({ userId: "u1", restaurantId: "untried", favorite: true });
    expect(await list("u1")).toEqual([
      { restaurantId: "untried", slug: "untried", name: "untried", zone: "Centro", category: "chicken", photoUrl: null, myScore: null },
      { restaurantId: "rated", slug: "rated", name: "rated", zone: "Centro", category: "chicken", photoUrl: null, myScore: 8.3 },
    ]);
  });
});

describe("setFavoritesVisibility", () => {
  it("cambia la visibilidad y avisa si la cuenta no existe", async () => {
    const { setVisibility, favorites } = setup();
    expect(await setVisibility("u1", false)).toEqual({ ok: true, favoritesPublic: false });
    expect(await favorites.isPublic("u1")).toBe(false);
    expect(await setVisibility("no", false)).toEqual({ ok: false, error: "user_not_found" });
  });
});
