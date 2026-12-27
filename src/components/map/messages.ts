import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import type { FoodCategory } from "@/domain/restaurant/category";

// Textos visibles del lienzo del mapa.
export const MAP_CANVAS_TEXT = {
  loading: "Cargando el mapa…",
  userLocation: "Tu ubicación",
} as const;

/** Textos propios de MapLibre, que vienen en inglés. */
export const MAPLIBRE_LOCALE = {
  "Map.Title": "Mapa de locales",
  "NavigationControl.ZoomIn": "Acercar",
  "NavigationControl.ZoomOut": "Alejar",
  "AttributionControl.ToggleAttribution": "Ver créditos del mapa",
};

// Textos de la página /mapa.
export const MAP_TEXT = {
  title: "Locales en el mapa",
  count: (count: number) => (count === 1 ? "1 local" : `${count} locales`),
  filtersLabel: "Filtrar por comida",
  all: "Todos",
  onlyRanked: "Solo en el ranking",
  nearMe: "Cerca de mí",
  locating: "Buscándote…",
  privacy: "Tu ubicación no se guarda. El proveedor del mapa puede ver la zona que miras.",
  backToCity: "Volver a Cochabamba",
  outside: "Estás fuera de Cochabamba. Las distancias se miden desde donde estás.",
  denied: "No diste permiso de ubicación. Actívalo en los ajustes del navegador y toca «Cerca de mí» otra vez.",
  unavailable: "No pudimos saber dónde estás. Revisa que la ubicación esté encendida e intenta otra vez.",
  unsupported: "Este navegador no permite usar tu ubicación. Puedes buscar en el mapa o en la lista.",
  legendLabel: "Qué significa cada marcador",
  legendRanked: "En el ranking",
  legendVoting: "Por entrar",
  legendUnrated: "Sin nota",
  panelAction: { low: "Ampliar la lista", mid: "Ampliar más la lista", high: "Recoger la lista" },
  nearest: "del más cercano",
  group: (count: number) => `${count} locales en esta zona`,
  closeGroup: "Cerrar lista de la zona",
  listTitle: "Todos los locales",
  nearTitle: "Del más cercano al más lejano",
  unplacedTitle: "Sin ubicación en el mapa",
  empty: "Ningún local cumple esos filtros.",
  clearFilters: "Quitar filtros",
  catalogEmpty: "Todavía no hay locales publicados. Vuelve pronto.",
  mapFailed: "No pudimos cargar el mapa. Revisa tu conexión e intenta otra vez, o elige un local de la lista.",
  retry: "Cargar el mapa otra vez",
  close: "Cerrar ficha",
  see: "Ver",
  seeLabel: (name: string) => `Ver ${name}`,
  rate: "Calificar",
  rateLabel: (name: string) => `Calificar ${name}`,
  directions: "Cómo llegar",
  noRatings: "Sin calificaciones todavía",
  position: (position: number, category: FoodCategory) => `Puesto #${position} en ${CATEGORY_TEXT[category].food}`,
  missing: (count: number) => (count === 1 ? "Falta 1 calificación para entrar al ranking" : `Faltan ${count} calificaciones para entrar al ranking`),
  kind: (category: FoodCategory, zone: string) => `${CATEGORY_TEXT[category].name} · ${zone}`,
  listScore: (score: string, count: number) => `Nota ${score} · ${count === 1 ? "1 calificación" : `${count} calificaciones`}`,
  markerRanked: (name: string, score: string, position: number) => `${name}, nota ${score}, puesto ${position} del ranking`,
  markerVoting: (name: string, score: string) => `${name}, nota ${score}, todavía fuera del ranking`,
  markerUnrated: (name: string) => `${name}, sin calificaciones`,
} as const;
