"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Search, SlidersHorizontal, UtensilsCrossed } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import type { FoodCategory } from "@/domain/restaurant/category";
import { catalogText } from "./messages";
import { RestaurantCard, type RestaurantCardData } from "./restaurant-card";

export type CatalogRestaurant = RestaurantCardData & { slug: string };
export type CatalogZone = { name: string; count: number };

type RestaurantCatalogProps = {
  restaurants: CatalogRestaurant[];
  zones: CatalogZone[];
  category: FoodCategory;
  /** Selector de comida; no se muestra si solo hay una. */
  selector?: ReactNode;
};

/** "top": el orden que llega del servidor (ranking); "name": A–Z. */
type SortOrder = "top" | "name";

const ALL_ZONES = "all";

const chipClass = (active: boolean) =>
  `inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-bold transition-colors ${
    active
      ? "border-brand-dark bg-brand-dark text-white shadow-soft"
      : "border-line bg-white text-ink-muted hover:border-brand-ink hover:text-brand-ink"
  }`;

export function RestaurantCatalog({ restaurants, zones, category, selector }: RestaurantCatalogProps) {
  const text = catalogText(category);
  const noneRanked = restaurants.length > 0 && restaurants.every((item) => item.rating.status !== "ranked");
  const [query, setQuery] = useState("");
  const [zone, setZone] = useState(ALL_ZONES);
  const [sort, setSort] = useState<SortOrder>("top");

  const visible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    const matches = restaurants.filter(
      (item) =>
        (zone === ALL_ZONES || item.zone === zone) &&
        `${item.name} ${item.zone} ${item.address}`.toLocaleLowerCase("es").includes(term),
    );
    return sort === "name" ? [...matches].sort((a, b) => a.name.localeCompare(b.name, "es")) : matches;
  }, [restaurants, query, zone, sort]);

  const clearFilters = () => {
    setQuery("");
    setZone(ALL_ZONES);
  };

  return (
    <section id="locales" aria-labelledby="locales-title" className="mx-auto max-w-7xl px-5 pb-16 pt-5 sm:px-8 sm:pt-12">
      {selector}
      {/* En celular solo el título y el conteo: la persona vino a buscar su pollería, no a leer. */}
      <div className="mb-1 flex items-center justify-between gap-3 sm:mb-4 sm:items-end">
        <div>
          <p className="hidden text-xs font-extrabold uppercase tracking-widest text-brand-ink sm:block">{text.eyebrow}</p>
          <h1 id="locales-title" className="text-2xl font-extrabold tracking-tight text-balance sm:mt-2 sm:text-4xl">
            <span className="sm:hidden">{text.shortTitle}</span>
            <span className="hidden sm:inline">{text.title}</span>
          </h1>
          <p className="mt-2 hidden text-base text-ink-muted sm:block">{text.lead}</p>
        </div>
        <p aria-live="polite" className="shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-bold text-ink-muted sm:py-2">
          {text.count(visible.length)}
        </p>
      </div>

      {/* Buscador, orden y zonas pegados bajo el header mientras se baja por las tarjetas: se cambia de zona sin volver a subir.
          En celular el header se esconde al bajar (HeaderScroll) y esto sube hasta arriba de todo. */}
      <div className="sticky top-(--header-offset) z-30 -mx-5 mb-5 flex flex-col gap-2.5 border-b border-line/70 bg-cream/95 px-5 py-2.5 backdrop-blur-md transition-[top] duration-250 motion-reduce:transition-none sm:-mx-8 sm:mb-6 sm:gap-3 sm:px-8 sm:py-3">
        <div className="flex gap-2 sm:gap-3">
          <label className="flex min-h-12 flex-1 items-center gap-3 rounded-xl border border-line bg-white px-4 text-brand shadow-soft focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">{text.searchLabel}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={text.searchPlaceholder}
              className="w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted/70"
            />
          </label>
          {/* En celular es un botón cuadrado con el ícono (el select transparente encima abre la lista nativa); desde sm se ve el texto. */}
          <label className="relative flex min-h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-white shadow-soft focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30 sm:w-52 sm:justify-start sm:gap-2 sm:px-3">
            <SlidersHorizontal size={18} className="shrink-0 text-brand" aria-hidden="true" />
            <span className="sr-only">{text.sortLabel}</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOrder)}
              className="absolute inset-0 size-full cursor-pointer appearance-none bg-transparent text-base font-semibold text-transparent outline-none sm:static sm:min-h-11 sm:appearance-auto sm:bg-white sm:text-ink"
            >
              <option value="top">{text.sortTop}</option>
              <option value="name">{text.sortName}</option>
            </select>
          </label>
        </div>

        {/* Chips de zona: una sola fila con scroll horizontal, sin barra visible. Las zonas salen de los datos. */}
        <div
          role="group"
          aria-label={text.zonesLabel}
          className="-mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <button type="button" aria-pressed={zone === ALL_ZONES} onClick={() => setZone(ALL_ZONES)} className={chipClass(zone === ALL_ZONES)}>
            {text.allZones} ({restaurants.length})
          </button>
          {zones.map((item) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={zone === item.name}
              onClick={() => setZone(item.name)}
              className={chipClass(zone === item.name)}
            >
              {item.name} ({item.count})
            </button>
          ))}
        </div>
      </div>

      {noneRanked ? <p className="mb-3 text-sm font-semibold text-ink-muted">{text.noneRanked}</p> : null}

      {restaurants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-white p-8 text-center text-base text-ink-muted">
          <UtensilsCrossed className="mx-auto mb-3 text-brand" size={28} aria-hidden="true" />
          {text.empty}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-white p-8 text-center text-base text-ink-muted">
          <p>{text.noResults}</p>
          <button
            type="button"
            onClick={clearFilters}
            className={cn(buttonVariants({ variant: "brand", size: "touch" }), "mt-4")}
          >
            {text.clearFilters}
          </button>
        </div>
      ) : (
        <div className="grid gap-2.5 sm:gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
          {visible.map((item) => (
            <RestaurantCard key={item.slug} restaurant={item} />
          ))}
        </div>
      )}
    </section>
  );
}
