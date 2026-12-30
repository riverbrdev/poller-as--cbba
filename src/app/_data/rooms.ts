import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { getRouletteRestaurants } from "@/app/_data/restaurants";
import { GUEST_COOKIE } from "@/app/_lib/room-cookie";
import type { MyRoom, RoomCandidate, RoomSnapshot, RoomViewer } from "@/components/room/types";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";

/**
 * Sala para la página, con lo propio de quien mira. Solo lee (FR-007). null: no existe.
 * `cache` evita repetir la consulta entre los metadatos y la página.
 */
export const getRoomView = cache(
  async (token: string): Promise<{ snapshot: RoomSnapshot; viewer: RoomViewer } | null> => {
    await connection();
    const [session, cookieStore] = await Promise.all([auth(), cookies()]);
    return useCases.getRoom(token, {
      userId: session?.user.id || null,
      guestSecret: cookieStore.get(GUEST_COOKIE)?.value ?? null,
    });
  },
);

/** Salas de quien tiene la sesión, de la más nueva a la más antigua. Sin sesión, ninguna. */
export async function getMyRooms(): Promise<MyRoom[]> {
  await connection();
  const session = await auth();
  return session?.user.id ? useCases.listMyRooms(session.user.id) : [];
}

/** Locales activos para armar una sala, con la marca de favorito de quien tiene la sesión. */
export async function getRoomCandidates(): Promise<RoomCandidate[]> {
  await connection();
  const session = await auth();
  const [restaurants, favorites] = await Promise.all([
    getRouletteRestaurants(),
    session?.user.id ? useCases.listMyFavorites(session.user.id) : [],
  ]);
  const favoriteSlugs = new Set(favorites.map((favorite) => favorite.slug));
  return restaurants.map(({ slug, name, zone, category, photoUrl }) => ({
    slug,
    name,
    zone,
    category,
    photoUrl,
    isFavorite: favoriteSlugs.has(slug),
  }));
}
