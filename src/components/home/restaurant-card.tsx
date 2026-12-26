import Link from "next/link";
import { MapPin, SquarePen, UtensilsCrossed } from "lucide-react";
import { PhotoImage } from "@/components/photo/photo-image";
import { cn } from "@/components/lib/utils";
import { restaurantHref } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import type { FoodCategory } from "@/domain/restaurant/category";
import { CARD_TEXT } from "./messages";
import { RankingPositionBadge, RestaurantScore, type CardRating } from "./restaurant-score";

/** Lo que la tarjeta necesita de un local. `photoUrl` y `mapsUrl` son opcionales en la BD. */
export type RestaurantCardData = {
  name: string;
  slug: string;
  zone: string;
  address: string;
  photoUrl: string | null;
  mapsUrl: string | null;
  category: FoodCategory;
  rating: CardRating;
};

type RestaurantCardProps = {
  restaurant: RestaurantCardData;
};

/**
 * Tarjeta de una pollería.
 * Celular: fila compacta (logo chico, nombre, zona y dirección en una línea, nota y Calificar) para ver 5 o 6 por pantalla.
 * Desde sm: el logo grande a la izquierda y a su lado zona, nombre, dirección, la nota y las acciones.
 */
export function RestaurantCard({ restaurant }: RestaurantCardProps) {
  const detailHref = restaurantHref(restaurant);
  return (
    <article className="group flex h-full gap-2.5 rounded-2xl border border-line bg-white p-2.5 shadow-card transition-[translate,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:gap-4 sm:p-4">
      {/* La foto también lleva al detalle; fuera del orden de tabulación porque el nombre ya es el enlace accesible. */}
      <Link
        href={detailHref}
        tabIndex={-1}
        aria-hidden="true"
        className="relative aspect-square w-[4.5rem] shrink-0 self-start overflow-hidden rounded-xl border border-line bg-photo-placeholder sm:w-40 xl:w-44"
      >
        {restaurant.photoUrl ? (
          <PhotoImage
            src={restaurant.photoUrl}
            alt={CARD_TEXT.photoAlt(restaurant.name)}
           
            sizes="(min-width: 1280px) 11rem, (min-width: 640px) 10rem, 4.5rem"
            className="object-cover transition-[scale] duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-brand/60" role="img" aria-label={CARD_TEXT.noPhoto(restaurant.name)}>
            <UtensilsCrossed aria-hidden="true" className="size-6 sm:size-9" />
          </div>
        )}
        {restaurant.rating.status === "ranked" && restaurant.rating.position !== null ? (
          <RankingPositionBadge position={restaurant.rating.position} />
        ) : null}
      </Link>

      {/* Grilla para ubicar lo mismo distinto según el ancho, sin duplicar enlaces:
          celular → [nombre | mapa] / [zona · dirección] / [nota | Calificar];
          sm+     → zona / nombre / dirección / nota / [Calificar | mapa] abajo. */}
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] content-start gap-x-1.5 sm:grid-rows-[auto_auto_auto_auto_1fr] sm:content-stretch sm:gap-x-2">
        <p className="hidden max-w-full items-center gap-1 justify-self-start rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand-ink sm:col-span-2 sm:row-start-1 sm:inline-flex">
          <MapPin size={12} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{restaurant.zone}</span>
        </p>
        <h3 className="col-start-1 row-start-1 line-clamp-2 self-center text-base font-extrabold leading-snug transition-colors group-hover:text-brand-ink sm:col-span-2 sm:row-start-2 sm:mt-2 sm:text-lg">
          <Link
            href={detailHref}
            className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {restaurant.name}
          </Link>
        </h3>
        <p className="col-span-2 row-start-2 line-clamp-1 text-[13px] leading-5 text-ink-muted sm:row-start-3 sm:mt-1 sm:line-clamp-2 sm:text-sm">
          <span className="font-bold text-brand-ink sm:hidden">{restaurant.zone} · </span>
          {restaurant.address}
        </p>
        <RestaurantScore rating={restaurant.rating} className="col-start-1 row-start-3 mt-1.5 sm:col-span-2 sm:row-start-4 sm:mt-3" />
        <Link
          href={`/calificar/${restaurant.slug}`}
          aria-label={CARD_TEXT.rateLabel(restaurant.name)}
          className={cn(
            buttonVariants({ variant: "brand-soft", size: "touch" }),
            "col-start-2 row-start-3 mt-1.5 px-2.5 sm:col-start-1 sm:row-start-5 sm:mt-3 sm:w-full sm:self-end",
          )}
        >
          <SquarePen aria-hidden="true" className="hidden sm:block" />
          {CARD_TEXT.rate}
        </Link>
        {restaurant.mapsUrl ? (
          <a
            href={restaurant.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={CARD_TEXT.mapLabel(restaurant.name)}
            title={CARD_TEXT.map}
            className={cn(
              buttonVariants({ variant: "brand-outline", size: "touch" }),
              "col-start-2 row-start-1 w-11 shrink-0 justify-self-end px-0 max-sm:border-transparent max-sm:shadow-none sm:row-start-5 sm:mt-3 sm:self-end",
            )}
          >
            <MapPin aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </article>
  );
}
