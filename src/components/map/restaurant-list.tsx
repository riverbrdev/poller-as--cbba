import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CategoryIcon } from "@/components/navigation/category-icon";
import { restaurantHref } from "@/components/navigation/routes";
import { PhotoImage } from "@/components/photo/photo-image";
import { formatDistance, type ListedRestaurant } from "./map-state";
import { MAP_TEXT } from "./messages";

type RestaurantListProps = {
  restaurants: readonly ListedRestaurant[];
  /** Si se pasa, tocar la fila la muestra en el mapa; si no, abre su perfil. */
  onSelect?: (slug: string) => void;
};

const ROW_CLASS =
  "flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-white p-2 text-left shadow-soft transition-colors hover:border-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function RestaurantList({ restaurants, onSelect }: RestaurantListProps) {
  return (
    <ul className="space-y-2">
      {restaurants.map((restaurant) => (
        <li key={restaurant.slug}>
          {onSelect ? (
            <button type="button" onClick={() => onSelect(restaurant.slug)} className={ROW_CLASS}>
              <Row restaurant={restaurant} />
            </button>
          ) : (
            <Link href={restaurantHref(restaurant)} className={ROW_CLASS}>
              <Row restaurant={restaurant} />
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

function Row({ restaurant }: { restaurant: ListedRestaurant }) {
  const { name, category, zone, photoUrl, rating, distance } = restaurant;
  return (
    <>
      <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-photo-placeholder">
        {photoUrl ? (
          <PhotoImage src={photoUrl} alt="" sizes="48px" className="object-cover" />
        ) : (
          <CategoryIcon category={category} className="size-5 text-brand-ink" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-extrabold text-ink">{name}</span>
        <span className="block truncate text-xs text-ink-muted">{MAP_TEXT.kind(category, zone)}</span>
        <span className="block truncate text-xs font-bold text-ink-muted">
          {rating.display ? MAP_TEXT.listScore(rating.display.text, rating.voteCount) : MAP_TEXT.noRatings}
        </span>
      </span>
      {distance === null ? (
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
      ) : (
        <span className="shrink-0 pr-1 text-sm font-extrabold tabular-nums text-brand-ink">{formatDistance(distance)}</span>
      )}
    </>
  );
}
