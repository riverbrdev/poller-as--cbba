"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/components/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import type { RankingStatus } from "@/domain/rating/ranking";
import { COCHABAMBA_CENTER, isInCochabamba, type Coordinates } from "@/domain/restaurant/location";
import { GroupChooser } from "./group-chooser";
import { MapCanvas, type MapFocus, type MapPadding } from "./map-canvas";
import { framingPoints } from "./map-cluster";
import { MapFiltersBar, NearMeButton } from "./map-filters";
import { MapLegend, MapMarkerContent, markerLabel } from "./map-marker";
import { DETAIL_HEIGHT, PANEL_CSS, panelHeight, SIDE_QUERY, type PanelStep } from "./map-panel";
import { filterRestaurants, hasFilters, listRestaurants, NO_FILTERS, type MapFilters, type MapRestaurant } from "./map-state";
import { MAP_TEXT } from "./messages";
import { PanelHandle } from "./panel-handle";
import { RestaurantList } from "./restaurant-list";
import { RestaurantSheet } from "./restaurant-sheet";

type LocationError = "denied" | "unavailable" | "unsupported";

/** Aire entre un marcador y lo que flota: medio marcador más su nota. */
const CLEARANCE = 30;
/** Separación entre los botones flotantes y el borde del panel (ahí van los créditos). */
const CREDITS_HEIGHT = 28;
/** A los lados: el zoom ocupa la derecha. */
const PHONE_SIDES = { left: 32, right: 60 };
/** En horizontal, arriba del mapa solo va el aviso de privacidad. */
const SIDE_TOP = 72;
const DESKTOP_PADDING: MapPadding = { top: 56, bottom: 72, left: 56, right: 72 };
/** La ficha en computadora tapa la parte baja del mapa. */
const DESKTOP_DETAIL_PADDING: MapPadding = { ...DESKTOP_PADDING, bottom: 260 };
/** Con menos alto que esto, "Cerca de mí" deja el panel recogido para que se vea el mapa. */
const SHORT_STAGE = 580;
/** Cuántos locales cercanos entran en la vista con "Cerca de mí". */
const NEAR_FRAMED = 3;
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
  const [groupIds, setGroupIds] = useState<readonly string[] | null>(null);
  const [step, setStep] = useState<PanelStep>("low");
  const stageRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const visible = useMemo(() => filterRestaurants(restaurants, filters), [restaurants, filters]);
  const listed = useMemo(() => listRestaurants(visible, userLocation), [visible, userLocation]);
  const placed = listed.filter((item) => item.location);
  const unplaced = listed.filter((item) => !item.location);
  // Un filtro puede sacar al local elegido: entonces no hay ficha.
  const selected = placed.find((item) => item.slug === selectedId) ?? null;
  const group = groupIds && !selected ? placed.filter((item) => groupIds.includes(item.slug)) : [];
  /** La ficha o la lista de una zona ocupan el panel. */
  const detail = selected !== null || group.length > 0;
  // Sin resultados el aviso va dentro del panel: si está recogido, sube al paso medio para que se vea.
  const panelStep: PanelStep = visible.length === 0 && step === "low" ? "mid" : step;
  // Paso que se dibuja: la lista de una zona va en medio. Se calcula una vez para el CSS y para el encuadre.
  const drawnStep: PanelStep = group.length > 0 ? "mid" : panelStep;
  const panelCss = selected ? `${DETAIL_HEIGHT}px` : PANEL_CSS[drawnStep];
  // Sin resultados el panel nunca baja de medio, tampoco al arrastrarlo.
  const minStep: PanelStep = visible.length === 0 ? "mid" : "low";
  // La respuesta de "Cerca de mí" llega después del clic: usa los filtros y locales vigentes en ese momento.
  const latest = useRef({ restaurants, filters });
  useEffect(() => {
    latest.current = { restaurants, filters };
  }, [restaurants, filters]);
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
    setGroupIds(null);
    // Un encuadre pedido con los filtros anteriores ya no sirve: se olvida al cambiar.
    setFocus(null);
    if (!filterRestaurants(restaurants, next).some((item) => item.slug === selectedId)) setSelectedId(null);
  };

  const rememberOpener = () => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  };

  const select = (slug: string) => {
    // Al pasar de la lista de una zona a la ficha se conserva quién abrió la zona.
    if (!groupIds) rememberOpener();
    setGroupIds(null);
    setSelectedId(slug);
  };

  const showOnMap = (slug: string) => {
    const location = restaurants.find((item) => item.slug === slug)?.location;
    if (!location) return;
    select(slug);
    setFocus({ ...location });
    rootRef.current?.scrollIntoView({ block: "start" });
  };

  const openGroup = (ids: string[]) => {
    rememberOpener();
    setSelectedId(null);
    setGroupIds(ids);
  };

  /** Devuelve el foco a lo que abrió la ficha; si ya no está, al marcador o grupo de ese local. */
  const restoreFocus = (slug: string) => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const opener = openerRef.current;
        const target = opener?.isConnected && opener !== document.body ? opener : rootRef.current?.querySelector<HTMLElement>(`[data-ids~="${slug}"]`);
        target?.focus({ preventScroll: true });
      }),
    );
  };

  const close = () => {
    const slug = selected?.slug ?? groupIds?.[0];
    setSelectedId(null);
    setGroupIds(null);
    if (slug) restoreFocus(slug);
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
        const current = latest.current;
        setLocating(false);
        setUserLocation(location);
        setStep((stageRef.current?.clientHeight ?? 0) < SHORT_STAGE ? "low" : "mid");
        // Lejos de la ciudad no tiene sentido encuadrar ambos: se muestra dónde está la persona.
        const nearest = isInCochabamba(location)
          ? listRestaurants(filterRestaurants(current.restaurants, current.filters), location)
              .flatMap((item) => (item.location ? [item.location] : []))
              .slice(0, NEAR_FRAMED)
          : [];
        setFocus({ points: [location, ...nearest] });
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
        <button type="button" onClick={() => changeFilters(NO_FILTERS)} className={cn(buttonVariants({ variant: "brand-soft", size: "touch" }), "mt-2 cursor-pointer")}>
          {MAP_TEXT.clearFilters}
        </button>
      ) : null}
    </div>
  );

  // Se mide lo que de verdad flota: los avisos, la leyenda y los botones cambian de alto.
  const getPadding = (): MapPadding => {
    if (window.matchMedia("(min-width: 1024px)").matches) return selected ? DESKTOP_DETAIL_PADDING : DESKTOP_PADDING;
    const actions = actionsRef.current?.offsetHeight ?? 0;
    const floating = CREDITS_HEIGHT + (selected ? 0 : actions) + CLEARANCE;
    if (window.matchMedia(SIDE_QUERY).matches) return { ...PHONE_SIDES, top: SIDE_TOP, bottom: floating };
    // El panel puede estar animándose: cuenta el alto al que va, no el que tiene.
    const panel = selected ? DETAIL_HEIGHT : panelHeight(drawnStep, stageRef.current?.clientHeight ?? 0);
    return { ...PHONE_SIDES, top: (controlsRef.current?.offsetHeight ?? 0) + CLEARANCE, bottom: panel + floating };
  };

  const backToCity = () => {
    const locations = placed.flatMap((item) => (item.location ? [item.location] : []));
    setStep("low");
    setFocus({ points: locations.length > 0 ? framingPoints(locations) : [COCHABAMBA_CENTER] });
  };

  const count = MAP_TEXT.count(visible.length);
  /** En celular flota sobre el mapa; si el mapa falla, va en la página. */
  const floating = !mapFailed;
  const tall = floating && panelStep === "high" && !detail;

  return (
    <div
      ref={rootRef}
      className="mx-auto w-full max-w-7xl scroll-mt-(--header-h) lg:grid lg:h-[calc(100dvh-var(--header-h))] lg:min-h-[36rem] lg:grid-cols-[24rem_minmax(0,1fr)] lg:grid-rows-[auto_auto_minmax(0,1fr)] lg:gap-x-4 lg:px-8"
    >
      {/* En celular el mapa ocupa todo el alto entre el header y la barra de pestañas; la lista va en un panel encima. */}
      <div
        ref={stageRef}
        style={{ "--panel-h": panelCss } as CSSProperties}
        className={cn(
          "group/stage relative lg:contents",
          // 4.0625rem = la barra de pestañas (borde 1px + py-1 + pestañas de min-h-14): 65px.
          floating && "h-[calc(100dvh-var(--header-h)-4.0625rem-env(safe-area-inset-bottom))] min-h-[20rem] overflow-clip md:h-[calc(100dvh-var(--header-h))] side:min-h-[13rem]",
        )}
      >
        <div
          ref={controlsRef}
          className={cn(
            "flex flex-col gap-1.5 lg:col-start-1 lg:row-start-1 lg:gap-2 lg:pt-4",
            floating ? "pointer-events-none absolute inset-x-0 top-0 z-10 p-2 sm:max-w-md lg:pointer-events-auto lg:static lg:max-w-none lg:p-0 lg:pt-4 side:pointer-events-auto side:right-auto side:h-28 side:w-[19rem] side:bg-cream side:p-1.5" : "px-4 pb-2 pt-3 sm:px-8 lg:px-0",
          )}
        >
          <div className={cn("items-baseline justify-between gap-3 lg:flex", floating ? "sr-only lg:not-sr-only" : "flex")}>
            <h1 className="text-xl font-extrabold tracking-tight">{MAP_TEXT.title}</h1>
            <p aria-live="polite" className={cn("shrink-0 text-xs font-bold text-ink-muted", floating && "max-lg:hidden")}>{count}</p>
          </div>
          {/* En horizontal la ficha tapa los filtros: entonces no se ven ni reciben el foco. */}
          <div className={cn("contents", floating && detail && "side:invisible")}>
            <MapFiltersBar filters={filters} onChange={changeFilters}>
              <NearMeButton onClick={findMe} locating={locating} className={cn("ml-auto", floating && "max-lg:hidden side:inline-flex")} />
            </MapFiltersBar>
          </div>
          {/* En horizontal los avisos van sobre el mapa, al lado de los filtros. */}
          <div className={cn("contents", floating && "side:absolute side:left-[calc(100%+0.5rem)] side:top-12 side:flex side:w-64 side:flex-col side:gap-1.5")}>
          {/* mr-14: en celular deja libre la columna del zoom. */}
          {locationError ? (
            <p role="alert" className={cn("pointer-events-auto rounded-xl border border-line-strong bg-brand-soft px-3 py-2 text-[13px] font-semibold text-ink shadow-soft", floating && "max-lg:mr-14 side:mr-0")}>
              {MAP_TEXT[locationError]}
            </p>
          ) : null}
          {userLocation && !isInCochabamba(userLocation) ? (
            <p role="status" className={cn("pointer-events-auto rounded-xl border border-line bg-white px-3 py-2 text-[13px] font-semibold shadow-soft", floating && "max-lg:mr-14 side:mr-0")}>{MAP_TEXT.outside}</p>
          ) : null}
          {/* Sin resultados, en horizontal el aviso va al lado de los filtros. En celular va dentro del panel. */}
          {floating && visible.length === 0 ? <div className="pointer-events-auto hidden side:block">{emptyNotice}</div> : null}
          {mapFailed || detail || step !== "low" || userLocation || locationError || visible.length === 0 ? null : <MapLegend className="lg:hidden side:hidden [@media(max-height:699px)]:hidden" />}
          </div>
        </div>

        {mapFailed ? (
          <div className="mx-4 rounded-2xl border border-line-strong bg-white p-4 text-center sm:mx-8 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mx-0 lg:my-4 lg:self-start">
            <p role="alert" className="text-sm font-bold">{MAP_TEXT.mapFailed}</p>
            <button type="button" onClick={() => setMapFailed(false)} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "mt-3 cursor-pointer")}>
              {MAP_TEXT.retry}
            </button>
          </div>
        ) : (
          <>
            <div className="absolute inset-0 overflow-hidden side:left-[19rem] side:[--panel-h:0px] lg:relative lg:inset-auto lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:my-4 lg:rounded-2xl lg:border lg:border-line">
              <MapCanvas
                markers={markers}
                selectedId={selected?.slug ?? null}
                onSelect={select}
                onGroup={openGroup}
                focus={focus}
                getPadding={getPadding}
                userLocation={userLocation}
                onError={() => {
                  setMapFailed(true);
                  setSelectedId(null);
                  setGroupIds(null);
                  setFocus(null);
                }}
                // En celular los créditos suben con el panel y el zoom baja para no quedar bajo los filtros.
                className={cn(
                  "max-lg:[&_.maplibregl-ctrl-bottom-right]:bottom-(--panel-h)! max-lg:[&_.maplibregl-ctrl-top-right]:top-28! side:[&_.maplibregl-ctrl-top-right]:top-0!",
                  tall && "max-lg:[&_.maplibregl-ctrl-top-right]:hidden side:[&_.maplibregl-ctrl-top-right]:block",
                )}
              />
              {selected ? null : <MapLegend className="absolute left-2 top-2 max-lg:hidden" />}
              {visible.length === 0 ? <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 max-lg:hidden">{emptyNotice}</div> : null}
            </div>
            <div
              ref={actionsRef}
              className={cn(
                "pointer-events-none absolute inset-x-0 bottom-[calc(var(--panel-h)+1.75rem)] z-10 flex items-end justify-between gap-2 px-2 lg:static lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mb-13 lg:self-end lg:justify-self-start side:left-[19rem] side:[--panel-h:0px]",
                (detail || tall) && "max-lg:invisible side:visible",
              )}
            >
              {userLocation ? (
                <button type="button" onClick={backToCity} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "pointer-events-auto cursor-pointer shadow-card-hover")}>
                  {MAP_TEXT.backToCity}
                </button>
              ) : null}
              <NearMeButton onClick={findMe} locating={locating} className="ml-auto shadow-card-hover lg:hidden side:hidden" />
            </div>
          </>
        )}

        <div
          className={cn(
            "lg:contents",
            floating &&
              "absolute inset-x-0 bottom-0 z-20 flex h-(--panel-h) flex-col rounded-t-2xl border-t border-line bg-cream shadow-[0_-6px_20px_rgb(27_25_23/0.14)] transition-[height] duration-200 group-data-dragging/stage:transition-none motion-reduce:transition-none side:top-28 side:right-auto side:h-auto side:w-[19rem] side:rounded-none side:border-t-0 side:border-r side:shadow-none",
          )}
        >
          {/* Al abrir la ficha la lista solo se oculta: al cerrarla sigue donde estaba. */}
          <div className={cn("contents", detail && "max-lg:invisible")}>
            {floating ? <PanelHandle step={panelStep} minStep={minStep} onStep={setStep} stageRef={stageRef} count={count} detail={userLocation ? MAP_TEXT.nearest : null} /> : null}
            <p id="map-privacy" className={cn("px-3 pb-1.5 text-center text-[11px] leading-tight text-ink-muted", floating && "side:absolute side:-top-[6.5rem] side:left-[calc(100%+0.5rem)] side:w-48 side:rounded-lg side:bg-white/90 side:px-2 side:py-1 side:text-left side:shadow-soft", "lg:col-start-1 lg:row-start-2 lg:px-0 lg:pb-2 lg:pt-2 lg:text-right lg:text-xs")}>
              {MAP_TEXT.privacy}
            </p>
            <section
              id="lista"
              aria-labelledby="map-list-title"
              className={cn(
                "space-y-3 px-3 lg:col-start-1 lg:row-start-3 lg:min-h-0 lg:overflow-y-auto lg:px-0 lg:pt-1 lg:pr-1 lg:pb-4",
                floating ? "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3 side:pt-1 md:mx-auto md:w-full md:max-w-xl lg:mx-0 lg:max-w-none" : "px-4 pb-8 pt-3 sm:px-8",
              )}
            >
              {visible.length === 0 ? (
                <>
                  <h2 id="map-list-title" className="sr-only">{MAP_TEXT.listTitle}</h2>
                  {/* Con el mapa a la vista en celular, el aviso ya está sobre él. */}
                  <div className={cn(floating && "side:hidden")}>{emptyNotice}</div>
                </>
              ) : (
                <>
                  <h2 id="map-list-title" className={cn("text-base font-extrabold", floating && "sr-only lg:not-sr-only")}>{userLocation ? MAP_TEXT.nearTitle : MAP_TEXT.listTitle}</h2>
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
          {detail ? (
            <div className="absolute inset-0 overflow-y-auto rounded-t-2xl md:mx-auto md:max-w-xl side:-top-28 side:rounded-none side:bg-cream lg:static lg:z-10 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mb-13 lg:ml-2 lg:w-[22rem] lg:self-end lg:justify-self-start lg:overflow-visible">
              {selected ? <RestaurantSheet restaurant={selected} onClose={close} /> : <GroupChooser restaurants={group} onSelect={showOnMap} onClose={close} />}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
