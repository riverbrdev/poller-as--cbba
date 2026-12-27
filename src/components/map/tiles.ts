/**
 * Mapa base de OpenFreeMap: gratis, sin clave ni tarjeta. La atribución es obligatoria.
 * Es la misma cadena que publica su TileJSON, así MapLibre no la repite.
 */
export const BASE_MAP = {
  styleUrl: "https://tiles.openfreemap.org/styles/positron",
  attribution:
    '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
} as const;

/**
 * Capas del estilo que toman un color de la paleta. El color sale de la clase del tema (se lee ya
 * calculado en el navegador), así que no hay hexadecimales repetidos aquí.
 */
export const MAP_TINTS = [
  { layer: "background", property: "background-color", className: "bg-cream" },
  { layer: "landuse_residential", property: "fill-color", className: "bg-surface-soft" },
  { layer: "building", property: "fill-color", className: "bg-line" },
] as const;
