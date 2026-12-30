"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Heart, SquarePen, Star } from "lucide-react";
import type { MyFavorite } from "@/application/favorite/list-my-favorites";
import { cn } from "@/components/lib/utils";
import { RANKING_HREF } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import { FavoriteSummary } from "./favorite-summary";
import { favoriteErrorMessage, FAVORITE_TEXT } from "./messages";
import { publicProfileHref } from "./public-profile-href";
import { ShareProfileButton } from "./share-profile-button";
import type { SetFavorite, SetVisibility } from "./types";
import { VisibilitySwitch } from "./visibility-switch";

type FavoritesSectionProps = {
  favorites: MyFavorite[];
  isPublic: boolean;
  username: string | null;
  setFavorite: SetFavorite;
  setVisibility: SetVisibility;
};

export function FavoritesSection({ favorites, isPublic, username, setFavorite, setVisibility }: FavoritesSectionProps) {
  const [items, removeOptimistic] = useOptimistic(favorites, (current, id: string) => current.filter((item) => item.restaurantId !== id));
  const [message, setMessage] = useState("");
  const [, startTransition] = useTransition();

  const remove = (favorite: MyFavorite) => {
    setMessage("");
    startTransition(async () => {
      removeOptimistic(favorite.restaurantId);
      try {
        const { restaurantId, slug, category } = favorite;
        const result = await setFavorite({ restaurantId, slug, category, favorite: false });
        startTransition(() => setMessage(result.ok ? FAVORITE_TEXT.removedName(favorite.name) : favoriteErrorMessage(result.error)));
      } catch (error) {
        unstable_rethrow(error);
        startTransition(() => setMessage(favoriteErrorMessage("network")));
      }
    });
  };

  return (
    <section aria-labelledby="my-favorites-title" className="mt-8">
      <h2 id="my-favorites-title" className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
        {FAVORITE_TEXT.title}
        <span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-bold text-brand-ink tabular-nums">{items.length}</span>
      </h2>

      <div className="mt-4 rounded-2xl border border-line bg-white p-4 shadow-soft">
        <VisibilitySwitch isPublic={isPublic} action={setVisibility} />
        {username ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <Link href={publicProfileHref(username)} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "px-3")}>
              {FAVORITE_TEXT.viewProfile}
            </Link>
            <ShareProfileButton username={username} />
          </div>
        ) : null}
      </div>

      <p role="status" className="mt-3 text-sm font-semibold text-brand-ink wrap-anywhere empty:hidden">{message}</p>

      {items.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-line bg-white p-6 text-center">
          <p className="font-extrabold">{FAVORITE_TEXT.emptyTitle}</p>
          <p className="mt-1 text-sm text-ink-muted">{FAVORITE_TEXT.emptyLead}</p>
          <Link href={RANKING_HREF} className={cn(buttonVariants({ variant: "brand", size: "touch" }), "mt-4")}>
            {FAVORITE_TEXT.emptyAction}
          </Link>
        </div>
      ) : (
        <ul className="mt-3 space-y-3">
          {items.map((favorite) => (
            <li key={favorite.restaurantId} className="rounded-2xl border border-line bg-white p-3 shadow-soft sm:p-4">
              <div className="flex items-start gap-2">
                <FavoriteSummary restaurant={favorite} />
                <button type="button" onClick={() => remove(favorite)} aria-label={FAVORITE_TEXT.removeLabel(favorite.name)} title={FAVORITE_TEXT.removeLabel(favorite.name)} className="grid size-11 shrink-0 place-items-center rounded-xl text-brand-dark transition-colors hover:bg-brand-soft">
                  <Heart aria-hidden="true" className="size-5 fill-current" />
                </button>
              </div>
              <div className="mt-2 flex min-h-11 items-center justify-between gap-3 border-t border-line pt-2">
                {favorite.myScore === null ? (
                  <>
                    <span className="text-sm font-semibold text-ink-muted">{FAVORITE_TEXT.toTry}</span>
                    <Link href={`/calificar/${favorite.slug}`} aria-label={FAVORITE_TEXT.rateLabel(favorite.name)} className={cn(buttonVariants({ variant: "brand", size: "touch" }))}>
                      <SquarePen aria-hidden="true" />
                      {FAVORITE_TEXT.rate}
                    </Link>
                  </>
                ) : (
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-brand-ink">
                    <Star aria-hidden="true" className="size-4 fill-current" />
                    {FAVORITE_TEXT.yourScore}: <strong className="font-extrabold tabular-nums">{favorite.myScore.toFixed(1)}</strong>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
