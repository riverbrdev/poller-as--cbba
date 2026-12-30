"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { favoriteSchema, visibilitySchema } from "@/app/_lib/favorite-schemas";
import { PROFILE_HREF } from "@/components/account/routes";
import type { FavoriteActionResult, FavoriteInput, VisibilityActionResult } from "@/components/favorites/types";
import { restaurantHref } from "@/components/navigation/routes";
import { auth } from "@/composition/auth";
import { rateLimiters, useCases } from "@/composition/container";

/** Guarda o quita un local de la lista de quien tiene la sesión. El cliente nunca manda de quién es. */
export async function setFavoriteAction(input: FavoriteInput): Promise<FavoriteActionResult> {
  const parsed = favoriteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }
  const { restaurantId, favorite, slug, category } = parsed.data;

  const session = await auth();
  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(restaurantHref({ category, slug }))}`);
  }

  const limit = await rateLimiters.favorite.limit(`user:${session.user.id}`);
  if (!limit.success) {
    return { ok: false, error: "rate_limited" };
  }

  const result = await useCases.setFavorite({ userId: session.user.id, restaurantId, favorite });
  if (result.ok) {
    // El perfil público no se cachea: basta con refrescar "Mi perfil".
    revalidatePath(PROFILE_HREF);
  }
  return result;
}

export async function setFavoritesVisibilityAction(isPublic: boolean): Promise<VisibilityActionResult> {
  const parsed = visibilitySchema.safeParse({ isPublic });
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const session = await auth();
  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(PROFILE_HREF)}`);
  }

  const limit = await rateLimiters.favorite.limit(`user:${session.user.id}`);
  if (!limit.success) {
    return { ok: false, error: "rate_limited" };
  }

  const result = await useCases.setFavoritesVisibility(session.user.id, parsed.data.isPublic);
  if (result.ok) {
    revalidatePath(PROFILE_HREF);
  }
  return result;
}
