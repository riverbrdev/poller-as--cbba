"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Navigation, SquarePen, X } from "lucide-react";
import { RestaurantScore } from "@/components/home/restaurant-score";
import { cn } from "@/components/lib/utils";
import { CategoryIcon } from "@/components/navigation/category-icon";
import { restaurantHref } from "@/components/navigation/routes";
import { PhotoImage } from "@/components/photo/photo-image";
import { buttonVariants } from "@/components/ui/button";
import { directionsUrl, formatDistance, missingVotes, type ListedRestaurant } from "./map-state";
import { MAP_TEXT } from "./messages";

type RestaurantSheetProps = {
  restaurant: ListedRestaurant;
  onClose: () => void;
};

/** Ficha del local elegido, sobre la parte baja del mapa. Se cierra con la X o con Escape. */
export function RestaurantSheet({ restaurant, onClose }: RestaurantSheetProps) {
  const { slug, name, category, zone, photoUrl, rating, distance } = restaurant;
  const ref = useRef<HTMLDivElement>(null);
  const directions = directionsUrl(restaurant);

  // El lector de pantalla y el teclado pasan a la ficha al abrirla o cambiar de local.
  useEffect(() => ref.current?.focus({ preventScroll: true }), [slug]);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-labelledby="map-sheet-title"
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className="absolute inset-x-2 bottom-9 z-10 rounded-2xl border border-line bg-white p-3 shadow-card-hover outline-none animate-in fade-in-0 slide-in-from-bottom-4 motion-reduce:animate-none sm:right-auto sm:w-[22rem]"
    >
      <div className="flex gap-3">
        <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-photo-placeholder">
          {photoUrl ? (
            <PhotoImage src={photoUrl} alt="" sizes="64px" className="object-cover" />
          ) : (
            <CategoryIcon category={category} className="size-7 text-brand-ink" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="map-sheet-title" className="line-clamp-2 pr-9 text-base font-extrabold leading-snug">{name}</h2>
          <p className="truncate text-[13px] text-ink-muted">
            {MAP_TEXT.kind(category, zone)}
            {distance === null ? null : <span className="font-bold text-ink"> · {formatDistance(distance)}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={MAP_TEXT.close}
          className="absolute right-1 top-1 grid size-11 place-items-center rounded-full text-ink-muted hover:bg-surface-soft hover:text-ink"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        {rating.display ? <RestaurantScore rating={rating} /> : null}
        <p className="min-w-0 flex-1 basis-32 text-xs font-bold text-ink-muted">
          {!rating.display
            ? MAP_TEXT.noRatings
            : rating.status === "ranked" && rating.position !== null
              ? MAP_TEXT.position(rating.position, category)
              : MAP_TEXT.missing(missingVotes(rating))}
        </p>
      </div>

      <div className="mt-2.5 flex gap-2">
        <Link href={`/calificar/${slug}`} aria-label={MAP_TEXT.rateLabel(name)} className={cn(buttonVariants({ variant: "brand", size: "touch" }), "flex-1 px-2")}>
          <SquarePen aria-hidden="true" className="max-[379px]:hidden" />
          {MAP_TEXT.rate}
        </Link>
        <Link href={restaurantHref(restaurant)} aria-label={MAP_TEXT.seeLabel(name)} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "px-3")}>
          {MAP_TEXT.see}
        </Link>
        {directions ? (
          <a href={directions} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "px-3")}>
            <Navigation aria-hidden="true" className="max-[379px]:hidden" />
            {MAP_TEXT.directions}
          </a>
        ) : null}
      </div>
    </div>
  );
}
