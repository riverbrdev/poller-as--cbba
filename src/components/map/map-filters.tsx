import { LocateFixed, LoaderCircle, Trophy } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/components/lib/utils";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { buttonVariants } from "@/components/ui/button";
import { FOOD_CATEGORIES } from "@/domain/restaurant/category";
import type { MapFilters } from "./map-state";
import { MAP_TEXT } from "./messages";

type MapFiltersBarProps = {
  filters: MapFilters;
  onChange: (filters: MapFilters) => void;
  /** Lo que acompaña a "Solo en el ranking". */
  children?: ReactNode;
};

/** Comida y "Solo en el ranking". En celular flotan sobre el mapa. */
export function MapFiltersBar({ filters, onChange, children }: MapFiltersBarProps) {
  return (
    <>
      <div role="group" aria-label={MAP_TEXT.filtersLabel} className="pointer-events-auto flex gap-1 rounded-2xl border border-line bg-white p-1 shadow-card lg:shadow-soft">
        {(["all", ...FOOD_CATEGORIES] as const).map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={filters.category === category}
            onClick={() => onChange({ ...filters, category })}
            className={cn(
              "min-h-11 flex-auto cursor-pointer rounded-xl px-2 text-sm font-bold transition-colors side:px-1 side:text-[13px]",
              filters.category === category ? "bg-brand-dark text-white" : "text-ink-muted hover:bg-brand-soft hover:text-brand-ink",
            )}
          >
            {category === "all" ? MAP_TEXT.all : CATEGORY_TEXT[category].name}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          role="switch"
          aria-checked={filters.onlyRanked}
          onClick={() => onChange({ ...filters, onlyRanked: !filters.onlyRanked })}
          className="pointer-events-auto flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-3 text-[13px] font-bold text-ink shadow-card aria-checked:border-brand-ink aria-checked:bg-brand-soft aria-checked:text-brand-ink lg:flex-1 lg:shadow-none"
        >
          <Trophy aria-hidden="true" className="size-4 shrink-0" />
          {MAP_TEXT.onlyRanked}
        </button>
        {children}
      </div>
    </>
  );
}

type NearMeButtonProps = {
  onClick: () => void;
  locating: boolean;
  className?: string;
};

/** La acción principal de la pantalla. */
export function NearMeButton({ onClick, locating, className }: NearMeButtonProps) {
  return (
    <button
      type="button"
      // aria-disabled y no disabled: el botón no pierde el foco mientras busca.
      onClick={locating ? undefined : onClick}
      aria-disabled={locating}
      aria-busy={locating}
      aria-describedby="map-privacy"
      className={cn(buttonVariants({ variant: "brand", size: "touch" }), "pointer-events-auto cursor-pointer aria-disabled:cursor-wait aria-disabled:opacity-60", className)}
    >
      {locating ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : <LocateFixed aria-hidden="true" />}
      {locating ? MAP_TEXT.locating : MAP_TEXT.nearMe}
    </button>
  );
}
