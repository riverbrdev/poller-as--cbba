"use client";

import { useState } from "react";
import Link from "next/link";
import { Share2, SquarePen } from "lucide-react";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import type { SetFavorite } from "@/components/favorites/types";
import { shareLink } from "@/components/lib/share";
import { cn } from "@/components/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import type { FoodCategory } from "@/domain/restaurant/category";
import { SHARE_TEXT } from "./messages";

type DetailActionsProps = {
  restaurantId: string;
  slug: string;
  name: string;
  category: FoodCategory;
  setFavorite: SetFavorite;
};

/**
 * Acciones principales del perfil: calificar (al alcance del pulgar), guardar y compartir.
 * Compartir usa el menú del sistema si existe; si no, copia el enlace.
 */
export function DetailActions({ restaurantId, slug, name, category, setFavorite }: DetailActionsProps) {
  const [message, setMessage] = useState("");

  const share = async () => {
    const url = window.location.href.split("#")[0] ?? window.location.href;
    const outcome = await shareLink(SHARE_TEXT.title(name), url);
    if (outcome !== "shared") setMessage(outcome === "copied" ? SHARE_TEXT.copied : SHARE_TEXT.failed);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Link href={`/calificar/${slug}`} className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "h-auto min-w-0 flex-1 whitespace-normal px-3 text-center leading-tight min-[390px]:px-4 max-[389px]:[&_svg]:hidden")}>
          <SquarePen aria-hidden="true" />
          {SHARE_TEXT.rate(category)}
        </Link>
        <FavoriteButton restaurantId={restaurantId} slug={slug} category={category} action={setFavorite} onMessage={setMessage} />
        {/* En pantallas angostas solo el ícono, para que "Calificar" quepa entero; el nombre sigue para lectores de pantalla. */}
        <button
          type="button"
          onClick={share}
          aria-label={SHARE_TEXT.share}
          className={cn(buttonVariants({ variant: "brand-outline", size: "touch-lg" }), "w-12 shrink-0 px-0 min-[420px]:w-auto min-[420px]:px-4")}
        >
          <Share2 aria-hidden="true" />
          <span className="hidden min-[420px]:inline">{SHARE_TEXT.share}</span>
        </button>
      </div>
      <p role="status" className="min-h-5 text-center text-sm font-semibold text-brand-ink">
        {message}
      </p>
    </div>
  );
}
