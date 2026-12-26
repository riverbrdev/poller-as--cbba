import { Trophy } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { CategoryIcon } from "@/components/navigation/category-icon";
import { PhotoImage } from "@/components/photo/photo-image";
import type { RankingStatus } from "@/domain/rating/ranking";
import type { MapRestaurant } from "./map-state";
import { MAP_TEXT } from "./messages";

// El estado se distingue por la forma del borde y el trofeo, no solo por el color.
const RING: Record<RankingStatus, string> = {
  ranked: "border-[3px] border-solid border-brand-dark",
  voting: "border-2 border-solid border-white",
  unrated: "border-2 border-dashed border-ink-muted",
};

/** Lo que se ve en el mapa: la foto en círculo y la nota debajo. */
export function MapMarkerContent({ restaurant }: { restaurant: MapRestaurant }) {
  const { photoUrl, category, rating } = restaurant;
  const ranked = rating.status === "ranked";
  return (
    <span className="relative block">
      <span className={cn("relative grid size-11 place-items-center overflow-hidden rounded-full bg-photo-placeholder shadow-card-hover", RING[rating.status])}>
        {photoUrl ? (
          <PhotoImage src={photoUrl} alt="" sizes="44px" className="object-cover" />
        ) : (
          <CategoryIcon category={category} className="size-5 text-brand-ink" />
        )}
      </span>
      {rating.display ? (
        <span
          className={cn(
            "absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full px-1.5 py-px text-[11px] font-extrabold tabular-nums leading-4 shadow-soft",
            ranked ? "bg-brand-dark text-white" : "border border-line-strong bg-white text-ink",
          )}
        >
          {ranked ? <Trophy aria-hidden="true" className="size-2.5" /> : null}
          {rating.display.text}
        </span>
      ) : null}
    </span>
  );
}

export function markerLabel({ name, rating }: MapRestaurant): string {
  if (!rating.display) return MAP_TEXT.markerUnrated(name);
  return rating.status === "ranked" && rating.position !== null
    ? MAP_TEXT.markerRanked(name, rating.display.text, rating.position)
    : MAP_TEXT.markerVoting(name, rating.display.text);
}

/** En celular va en una sola línea; en computadora, en columna sobre el mapa. */
export function MapLegend({ className }: { className?: string }) {
  const items: [RankingStatus, string][] = [
    ["ranked", MAP_TEXT.legendRanked],
    ["voting", MAP_TEXT.legendVoting],
    ["unrated", MAP_TEXT.legendUnrated],
  ];
  return (
    <ul
      aria-label={MAP_TEXT.legendLabel}
      className={cn(
        "pointer-events-none flex w-fit gap-x-3 gap-y-1 rounded-xl border border-line bg-white/95 px-2 py-1 text-[11px] font-bold text-ink shadow-soft lg:flex-col lg:py-1.5",
        className,
      )}
    >
      {items.map(([status, label]) => (
        <li key={status} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("grid size-4 place-items-center rounded-full", RING[status], status === "voting" && "border-line-strong")}>
            {status === "ranked" ? <Trophy className="size-2 text-brand-dark" /> : null}
          </span>
          {label}
        </li>
      ))}
    </ul>
  );
}
