"use client";

import { Suspense, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Heart } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { restaurantHref } from "@/components/navigation/routes";
import { useViewerState } from "@/components/restaurant/viewer-state";
import { buttonVariants } from "@/components/ui/button";
import { favoriteErrorMessage, FAVORITE_TEXT } from "./messages";
import type { FavoriteInput, SetFavorite } from "./types";

type FavoriteButtonProps = Omit<FavoriteInput, "favorite"> & {
  action: SetFavorite;
  /** Aviso de éxito o error; lo muestra quien contiene el botón. */
  onMessage: (message: string) => void;
};

const buttonClass = cn(buttonVariants({ variant: "brand-outline", size: "touch-lg" }), "w-12 shrink-0 px-0");
const heart = (filled: boolean) => <Heart aria-hidden="true" className={cn("size-5", filled && "fill-current")} />;

function Interactive({ action, onMessage, ...target }: FavoriteButtonProps) {
  const viewer = useViewerState();
  const [confirmed, setConfirmed] = useState(viewer.isFavorite);
  const [seen, setSeen] = useState(viewer.isFavorite);
  // Al volver a la ficha llega el estado fresco del servidor.
  if (seen !== viewer.isFavorite) {
    setSeen(viewer.isFavorite);
    setConfirmed(viewer.isFavorite);
  }
  const [optimistic, setOptimistic] = useOptimistic(confirmed);
  const [pending, startTransition] = useTransition();

  if (!viewer.signedIn) {
    return (
      <Link href={`/login?callbackUrl=${encodeURIComponent(restaurantHref(target))}`} aria-label={FAVORITE_TEXT.button} className={buttonClass}>
        {heart(false)}
      </Link>
    );
  }

  const toggle = () => {
    const favorite = !optimistic;
    onMessage("");
    startTransition(async () => {
      setOptimistic(favorite);
      try {
        const result = await action({ ...target, favorite });
        startTransition(() => {
          if (!result.ok) return onMessage(favoriteErrorMessage(result.error));
          setConfirmed(result.favorite);
          onMessage(result.favorite ? FAVORITE_TEXT.added : FAVORITE_TEXT.removed);
        });
      } catch (error) {
        unstable_rethrow(error);
        startTransition(() => onMessage(favoriteErrorMessage("network")));
      }
    });
  };

  return (
    <button type="button" onClick={toggle} disabled={pending} aria-pressed={optimistic} aria-busy={pending} aria-label={FAVORITE_TEXT.button} className={cn(buttonClass, "disabled:opacity-100")}>
      {heart(optimistic)}
    </button>
  );
}

/** Corazón de la ficha. Espera a la sesión en su propio Suspense: la ficha se dibuja sin él. */
export function FavoriteButton(props: FavoriteButtonProps) {
  return (
    <Suspense fallback={<span aria-hidden="true" className={cn(buttonClass, "animate-pulse opacity-50")}>{heart(false)}</span>}>
      <Interactive {...props} />
    </Suspense>
  );
}
