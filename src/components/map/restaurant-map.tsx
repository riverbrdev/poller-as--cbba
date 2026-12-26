"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import type { RankingStatus } from "@/domain/rating/ranking";
import { COCHABAMBA_CENTER, isInCochabamba, type Coordinates } from "@/domain/restaurant/location";
import { MapCanvas, type MapFocus } from "./map-canvas";
import { MapFiltersBar } from "./map-filters";
import { MapLegend, MapMarkerContent, markerLabel } from "./map-marker";
import { filterRestaurants, hasFilters, listRestaurants, NO_FILTERS, type MapFilters, type MapRestaurant } from "./map-state";
import { MAP_TEXT } from "./messages";
import { RestaurantList } from "./restaurant-list";
import { RestaurantSheet } from "./restaurant-sheet";

type LocationError = "denied" | "unavailable" | "unsupported";

/** Alto que tapa la ficha: el mapa sube el marcador elegido por encima. */
const SHEET_HEIGHT = 230;
const NEAR_ZOOM = 14.5;
const CITY_ZOOM = 12.5;
const STACK_ORDER: Record<RankingStatus, number> = { unrated: 1, voting: 2, ranked: 3 };

/**
 * Mapa, filtros y lista. La ubicación de la persona vive solo en el estado de este componente:
 * no va a la URL, al almacenamiento, a analytics ni al servidor.
 */
export function RestaurantMap({ restaurants }: { restaurants: readonly MapRestaurant[] }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<LocationError | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const visible = useMemo(() => filterRestaurants(restaurants, filters), [restaurants, filters]);
  const listed = useMemo(() => listRestaurants(visible, userLocation), [visible, userLocation]);
  const placed = listed.filter((item) => item.location);
  const unplaced = listed.filter((item) => !item.location);
  // Un filtro puede sacar al local elegido: entonces no hay ficha.
  const selected = placed.find((item) => item.slug === selectedId) ?? null;
  const markers = useMemo(
    () =>
      visible.flatMap((item) =>
        item.location
          ? [{
              id: item.slug,
              location: item.location,
              label: markerLabel(item),
              content: <MapMarkerContent restaurant={item} />,
              priority: STACK_ORDER[item.rating.status],
            }]
          : [],
      ),
    [visible],
  );

  // Si el filtro deja fuera al local elegido se olvida: la ficha no reaparece sola al quitarlo.
  const changeFilters = (next: MapFilters) => {
    setFilters(next);
    if (!filterRestaurants(restaurants, next).some((item) => item.slug === selectedId)) setSelectedId(null);
  };

  const select = (slug: string) => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelectedId(slug);
  };

  const showOnMap = (slug: string) => {
    const location = restaurants.find((item) => item.slug === slug)?.location;
    if (!location) return;
    select(slug);
    setFocus({ ...location });
    rootRef.current?.scrollIntoView({ block: "start" });
  };

  const close = () => {
    setSelectedId(null);
    openerRef.current?.focus({ preventScroll: true });
  };

  const findMe = () => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError("unsupported");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const location = { latitude: coords.latitude, longitude: coords.longitude };
        setLocating(false);
        setSelectedId(null);
        setUserLocation(location);
        setFocus({ ...location, zoom: NEAR_ZOOM });
      },
      (error) => {
        setLocating(false);
        setLocationError(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable");
      },
      { timeout: 10_000, maximumAge: 60_000 },
    );
  };

  const emptyNotice = (
    <div role="status" className="rounded-2xl border border-line bg-white p-4 text-center shadow-card">
      <p className="text-sm font-bold">{hasFilters(filters) ? MAP_TEXT.empty : MAP_TEXT.catalogEmpty}</p>
      {hasFilters(filters) ? (
        <button type="button" onClick={() => setFilters(NO_FILTERS)} className={cn(buttonVariants({ variant: "brand-soft", size: "touch" }), "mt-2 cursor-pointer")}>
          {MAP_TEXT.clearFilters}
        </button>
      ) : null}
    </div>
  );

  // Con la lista por distancia, en celular el mapa se achica para que las primeras filas se vean.
  const compact = userLocation !== null && !selected && !mapFailed;

  return (
    <div
      ref={rootRef}
      className="mx-auto w-full max-w-7xl scroll-mt-(--header-h) lg:grid lg:h-[calc(100dvh-var(--header-h))] lg:min-h-[36rem] lg:grid-cols-[24rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-4 lg:px-8"
    >
      <div
        className={cn(
          "flex flex-col lg:contents",
          !compact && !mapFailed && "h-[calc(100dvh-var(--header-h)-4.5rem-3.25rem-env(safe-area-inset-bottom))] min-h-[30rem] md:h-[calc(100dvh-var(--header-h)-3.25rem)]",
        )}
      >
        <div className="space-y-2 px-4 pb-2 pt-3 sm:px-8 lg:col-start-1 lg:row-start-1 lg:px-0 lg:pt-4">
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="text-xl font-extrabold tracking-tight">{MAP_TEXT.title}</h1>
            <p aria-live="polite" className="shrink-0 text-xs font-bold text-ink-muted">{MAP_TEXT.count(visible.length)}</p>
          </div>
          <MapFiltersBar filters={filters} onChange={changeFilters} onNearMe={findMe} locating={locating} />
          {locationError ? (
            <p role="alert" className="rounded-xl border border-line-strong bg-brand-soft px-3 py-2 text-[13px] font-semibold text-ink">
              {MAP_TEXT[locationError]}
            </p>
          ) : null}
          {userLocation && !isInCochabamba(userLocation) ? (
            <p role="status" className="text-[13px] font-semibold">{MAP_TEXT.outside}</p>
          ) : null}
        </div>

        {mapFailed ? (
          <div className="mx-4 rounded-2xl border border-line-strong bg-white p-4 text-center sm:mx-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:my-4 lg:self-start">
            <p role="alert" className="text-sm font-bold">{MAP_TEXT.mapFailed}</p>
            <button type="button" onClick={() => setMapFailed(false)} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "mt-3 cursor-pointer")}>
              {MAP_TEXT.retry}
            </button>
          </div>
        ) : (
          <div
            className={cn(
              "relative overflow-hidden border-y border-line lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:my-4 lg:h-auto lg:rounded-2xl lg:border",
              compact ? "h-[34dvh] min-h-56" : "min-h-0 flex-1",
            )}
          >
            <MapCanvas
              markers={markers}
              selectedId={selected?.slug ?? null}
              onSelect={select}
              focus={focus}
              userLocation={userLocation}
              bottomInset={SHEET_HEIGHT}
              onError={() => {
                setMapFailed(true);
                setSelectedId(null);
              }}
            />
            {selected ? null : <MapLegend />}
            {visible.length === 0 ? <div className="absolute inset-x-4 top-1/2 -translate-y-1/2">{emptyNotice}</div> : null}
            {userLocation && !selected ? (
              <button
                type="button"
                onClick={() => setFocus({ ...COCHABAMBA_CENTER, zoom: CITY_ZOOM })}
                className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "absolute bottom-9 left-2 cursor-pointer shadow-card")}
              >
                {MAP_TEXT.backToCity}
              </button>
            ) : null}
            {selected ? <RestaurantSheet restaurant={selected} onClose={close} /> : null}
          </div>
        )}
      </div>

      {mapFailed || compact ? null : (
        <a href="#lista" className="flex min-h-13 items-center justify-center gap-1 text-sm font-bold text-brand-ink lg:hidden">
          {MAP_TEXT.seeList}
          <ChevronDown aria-hidden="true" className="size-4" />
        </a>
      )}

      <section
        id="lista"
        aria-labelledby="map-list-title"
        className="scroll-mt-(--header-h) space-y-3 px-4 pb-8 pt-3 sm:px-8 lg:col-start-1 lg:row-start-2 lg:overflow-y-auto lg:px-0 lg:pt-1 lg:pr-1 lg:pb-4"
      >
        {visible.length === 0 ? (
          <>
            <h2 id="map-list-title" className="sr-only">{MAP_TEXT.listTitle}</h2>
            {emptyNotice}
          </>
        ) : (
          <>
            <h2 id="map-list-title" className="text-base font-extrabold">{userLocation ? MAP_TEXT.nearTitle : MAP_TEXT.listTitle}</h2>
            <RestaurantList restaurants={placed} onSelect={mapFailed ? undefined : showOnMap} />
            {unplaced.length > 0 ? (
              <>
                <h2 className="pt-2 text-base font-extrabold">{MAP_TEXT.unplacedTitle}</h2>
                <RestaurantList restaurants={unplaced} />
              </>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
