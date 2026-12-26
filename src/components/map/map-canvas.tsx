"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { cn } from "@/components/lib/utils";
import { COCHABAMBA_CENTER, type Coordinates } from "@/domain/restaurant/location";
import { MAP_CANVAS_TEXT, MAPLIBRE_LOCALE } from "./messages";
import { BASE_MAP, MAP_TINTS } from "./tiles";

export type MapMarker = {
  id: string;
  location: Coordinates;
  /** Nombre del botón para lectores de pantalla. */
  label: string;
  /** Lo que se ve en el marcador (foto y nota). Puede usar next/image. */
  content: ReactNode;
  /** Donde se enciman, queda arriba el de número mayor. El elegido va sobre todos. */
  priority: number;
};

/** Sin `zoom`, se acerca hasta ver el local. */
export type MapFocus = Coordinates & { zoom?: number };

type MapCanvasProps = {
  markers: readonly MapMarker[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  /** Punto al que va el mapa. Cada objeto nuevo vuelve a centrar: guárdalo en estado. */
  focus?: MapFocus | null;
  /** Píxeles de abajo que tapa algo encima del mapa: el marcador elegido queda por encima. */
  bottomInset?: number;
  userLocation?: Coordinates | null;
  /** El mapa no se puede mostrar (sin WebGL, sin librería o sin estilo): muestra la lista. */
  onError: () => void;
  className?: string;
};

type Engine = { map: MapLibreMap; Marker: typeof Marker };
type Pin = { marker: Marker; element: HTMLDivElement };

const INITIAL_ZOOM = 12.5;
const FOCUS_ZOOM = 15.5;
/** Tiempo sin que llegue nada, con la pestaña a la vista, para dar el mapa por caído. */
const LOAD_TIMEOUT_MS = 15_000;
const SELECTED_Z_INDEX = 100;
const USER_Z_INDEX = 99;
const MARKER_MARGIN = 40;

/** Cuánto subir el centro para que el punto quede en el hueco libre sobre lo que tapa abajo. */
const liftFor = (map: MapLibreMap, inset: number) =>
  Math.max(0, Math.min(inset / 2, map.getContainer().clientHeight / 2 - MARKER_MARGIN));

const toLngLat = ({ latitude, longitude }: Coordinates): [number, number] => [longitude, latitude];

/**
 * Lienzo del mapa. MapLibre se descarga recién al montarlo. Los marcadores son botones HTML
 * pintados con portales, así se alcanzan con el teclado. El contenedor lo dimensiona quien lo usa.
 */
export function MapCanvas({ markers, selectedId, onSelect, focus, bottomInset = 0, userLocation, onError, className }: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pinsRef = useRef(new Map<string, Pin>());
  const [engine, setEngine] = useState<Engine | null>(null);
  const [elements, setElements] = useState<ReadonlyMap<string, HTMLDivElement>>(new Map());
  const reportError = useEffectEvent(onError);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const pins = pinsRef.current;
    let map: MapLibreMap | undefined;
    let disposed = false;

    const deadline = createIdleDeadline(() => fail(), LOAD_TIMEOUT_MS);
    const destroy = () => {
      deadline.stop();
      map?.remove();
      map = undefined;
      pins.clear();
    };
    const fail = () => {
      if (disposed) return;
      disposed = true;
      destroy();
      reportError();
    };

    async function start(target: HTMLDivElement) {
      try {
        const maplibre = await import("maplibre-gl");
        if (disposed) return;
        // Turbopack no deja que MapLibre encuentre su worker solo: se publica como archivo aparte.
        maplibre.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());
        const created = new maplibre.Map({
          container: target,
          style: BASE_MAP.styleUrl,
          center: toLngLat(COCHABAMBA_CENTER),
          zoom: INITIAL_ZOOM,
          attributionControl: { compact: false, customAttribution: BASE_MAP.attribution },
          locale: MAPLIBRE_LOCALE,
          // Sin giro ni inclinación: en celular se activan sin querer y desorientan.
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
        });
        map = created;
        created.touchZoomRotate.disableRotation();
        created.keyboard.disableRotation();
        created.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

        watchFailures(created, fail, deadline);
        created.once("style.load", () => {
          applyPalette(created, target);
          setEngine({ map: created, Marker: maplibre.Marker });
        });
        deadline.restart();
      } catch {
        // Falló la descarga de la librería o el navegador no tiene WebGL.
        fail();
      }
    }
    void start(container);

    // Next puede ocultar la página y volver a montarla: se libera el contexto WebGL cada vez.
    return () => {
      disposed = true;
      destroy();
      setEngine(null);
      setElements(new Map());
    };
  }, []);

  // Crea, mueve y quita marcadores sin recrear los que siguen (no pierden el foco ni recargan la foto).
  useEffect(() => {
    if (!engine) return;
    const pins = pinsRef.current;
    const wanted = new Set(markers.map((item) => item.id));
    for (const [id, pin] of pins) {
      if (wanted.has(id)) continue;
      pin.marker.remove();
      pins.delete(id);
    }
    for (const { id, location, priority } of markers) {
      let pin = pins.get(id);
      if (pin) {
        pin.marker.setLngLat(toLngLat(location));
      } else {
        const element = document.createElement("div");
        const marker = new engine.Marker({ element }).setLngLat(toLngLat(location)).addTo(engine.map);
        pin = { marker, element };
        pins.set(id, pin);
      }
      pin.element.style.zIndex = String(id === selectedId ? SELECTED_Z_INDEX : priority);
    }
    // Los nodos los crea MapLibre fuera de React: hay que guardarlos para poder pintar dentro.
    setElements(new Map(Array.from(pins, ([id, pin]) => [id, pin.element])));
  }, [engine, markers, selectedId]);

  useEffect(() => {
    if (!engine || !focus) return;
    // MapLibre salta sin animar si el dispositivo pide reducir movimiento.
    engine.map.easeTo({
      center: toLngLat(focus),
      zoom: focus.zoom ?? Math.max(engine.map.getZoom(), FOCUS_ZOOM),
      offset: [0, focus.zoom === undefined ? -liftFor(engine.map, bottomInset) : 0],
    });
  }, [engine, focus, bottomInset]);

  // Si lo que se abre abajo taparía al marcador tocado, el mapa se desliza.
  const revealSelected = useEffectEvent((id: string) => {
    const target = markers.find((item) => item.id === id);
    if (!engine || !target || engine.map.isMoving()) return;
    const { y } = engine.map.project(toLngLat(target.location));
    const lowest = engine.map.getContainer().clientHeight - bottomInset;
    if (y > lowest) engine.map.panBy([0, y - Math.max(lowest, MARKER_MARGIN)]);
  });
  useEffect(() => {
    if (selectedId) revealSelected(selectedId);
  }, [selectedId]);

  useEffect(() => {
    if (!engine || !userLocation) return;
    const element = document.createElement("div");
    element.className = "pointer-events-none size-5 rounded-full border-[3px] border-white bg-ink ring-8 ring-ink/15 shadow-card";
    element.style.zIndex = String(USER_Z_INDEX);
    element.setAttribute("role", "img");
    element.setAttribute("aria-label", MAP_CANVAS_TEXT.userLocation);
    const marker = new engine.Marker({ element }).setLngLat(toLngLat(userLocation)).addTo(engine.map);
    return () => {
      marker.remove();
    };
  }, [engine, userLocation]);

  // Al llegar con Tab a un marcador que quedó fuera de la vista, el mapa va hacia él.
  const reveal = (location: Coordinates) => {
    if (engine && !engine.map.getBounds().contains(toLngLat(location))) {
      engine.map.easeTo({ center: toLngLat(location) });
    }
  };

  return (
    <div
      className={cn(
        "relative isolate h-full w-full bg-cream",
        // El apilado de los marcadores no sale de su capa: controles y créditos quedan encima.
        "[&_.maplibregl-canvas-container]:isolate",
        // El CSS de MapLibre gana a las utilidades: por eso el "!". Botones de 44px y créditos legibles.
        "[&_.maplibregl-ctrl-group_button]:size-11! [&_.maplibregl-ctrl-attrib]:bg-white/90! [&_.maplibregl-ctrl-attrib]:text-[11px] [&_.maplibregl-ctrl-attrib_a]:text-ink-muted!",
        className,
      )}
    >
      {/* overflow-clip: enfocar un marcador lejano no debe desplazar el contenedor. */}
      <div ref={containerRef} className="h-full w-full overflow-clip!" />
      {engine ? null : (
        <p role="status" className="absolute inset-0 grid place-items-center px-4 text-center text-sm font-bold text-ink-muted">
          {MAP_CANVAS_TEXT.loading}
        </p>
      )}
      {markers.map(({ id, location, label, content }) => {
        const element = elements.get(id);
        if (!element) return null;
        return createPortal(
          <button
            type="button"
            aria-label={label}
            aria-pressed={id === selectedId}
            onClick={() => onSelect(id)}
            onFocus={() => reveal(location)}
            className={cn(
              "grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-full transition-transform motion-reduce:transition-none",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
              id === selectedId && "scale-110 ring-4 ring-brand",
            )}
          >
            {content}
          </button>,
          element,
          id,
        );
      })}
    </div>
  );
}

type Deadline = { restart: () => void; stop: () => void };

/**
 * Límite de inactividad: vence si pasa `ms` sin `restart`. Solo cuenta con la pestaña a la vista,
 * porque oculta el navegador frena el dibujo del mapa. Tras `stop` no vuelve a contar.
 */
function createIdleDeadline(onExpire: () => void, ms: number): Deadline {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let started = false;
  let stopped = false;

  const count = () => {
    clearTimeout(timer);
    if (started && !stopped && document.visibilityState === "visible") timer = setTimeout(onExpire, ms);
  };
  document.addEventListener("visibilitychange", count);

  return {
    restart: () => {
      started = true;
      count();
    },
    stop: () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", count);
    },
  };
}

/**
 * Avisa si el mapa quedaría en blanco: no llega el estilo, o las fuentes fallan sin haber traído
 * ninguna tesela. El límite de espera se rearma mientras llegan datos y se corta cuando hay mapa.
 */
function watchFailures(map: MapLibreMap, onFail: () => void, deadline: Deadline): void {
  let styled = false;
  let hasTiles = false;
  let sourceFailed = false;

  map.once("style.load", () => {
    styled = true;
  });
  map.on("error", (event) => {
    if (!styled) onFail();
    else if ("sourceId" in event) sourceFailed = true;
  });
  map.on("data", (event) => {
    deadline.restart();
    // El relieve de fondo (raster) no cuenta: sin teselas vectoriales no hay calles.
    if (event.dataType !== "source" || event.tile?.state !== "loaded") return;
    if (map.getSource(event.sourceId)?.type !== "vector") return;
    hasTiles = true;
    deadline.stop();
  });
  // "idle": ya no queda nada por pedir. Se decide aquí y no con el primer error, porque una
  // tesela suelta que falla no impide que lleguen las demás.
  map.on("idle", () => {
    if (!hasTiles && sourceFailed) onFail();
    else deadline.stop();
  });
}

/** Acerca los colores del mapa base a la paleta del sitio. Si el estilo cambia de capas, se omite. */
function applyPalette(map: MapLibreMap, host: HTMLElement): void {
  for (const { layer, property, className } of MAP_TINTS) {
    if (!map.getLayer(layer)) continue;
    const probe = document.createElement("span");
    probe.className = className;
    host.append(probe);
    map.setPaintProperty(layer, property, getComputedStyle(probe).backgroundColor);
    probe.remove();
  }
}
