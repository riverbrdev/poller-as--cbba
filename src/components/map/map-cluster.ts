import { distanceInMeters, type Coordinates } from "@/domain/restaurant/location";

/** Cálculos puros del mapa: qué marcadores se enciman y qué puntos conviene encuadrar. */

/** Lado del mundo en píxeles al zoom 0 (MapLibre usa teselas de 512). */
const WORLD_SIZE = 512;
/** Más lejos que esto del centro de los locales, un punto no manda en el encuadre. */
const OUTLIER_METERS = 7_000;

export type ClusterPoint = { id: string; location: Coordinates; priority: number };

export type Cluster<T extends ClusterPoint> = { anchor: T; members: T[] };

/** Posición en píxeles (proyección Web Mercator) a un zoom dado. */
function project({ latitude, longitude }: Coordinates, zoom: number): { x: number; y: number } {
  const size = WORLD_SIZE * 2 ** zoom;
  const sin = Math.sin((latitude * Math.PI) / 180);
  return {
    x: ((longitude + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

function pixelDistance(a: Coordinates, b: Coordinates, zoom: number): number {
  const from = project(a, zoom);
  const to = project(b, zoom);
  return Math.hypot(from.x - to.x, from.y - to.y);
}

/**
 * Agrupa lo que quedaría a menos de `radius` píxeles. Cada punto se suma al primer grupo cuyo
 * ancla esté cerca; así las anclas nunca se tapan entre sí. Mandan los de mayor prioridad.
 */
export function clusterPoints<T extends ClusterPoint>(points: readonly T[], zoom: number, radius: number): Cluster<T>[] {
  const ordered = [...points].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  const clusters: Cluster<T>[] = [];
  for (const point of ordered) {
    const near = clusters.find(({ anchor }) => pixelDistance(anchor.location, point.location, zoom) < radius);
    if (near) near.members.push(point);
    else clusters.push({ anchor: point, members: [point] });
  }
  return clusters;
}

/** Zoom desde el que los dos puntos más alejados del grupo ya no se tapan. Infinito si coinciden. */
export function splitZoom(locations: readonly Coordinates[], radius: number): number {
  let farthest = 0;
  for (const [index, a] of locations.entries()) {
    for (const b of locations.slice(index + 1)) farthest = Math.max(farthest, pixelDistance(a, b, 0));
  }
  return farthest === 0 ? Infinity : Math.log2(radius / farthest);
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/**
 * Puntos que definen la vista: deja fuera los muy alejados del resto, para que uno solo no achique
 * todo. Si "los alejados" son la mitad o más, se encuadran todos.
 */
export function framingPoints(locations: readonly Coordinates[]): Coordinates[] {
  if (locations.length === 0) return [];
  const center = {
    latitude: median(locations.map((item) => item.latitude)),
    longitude: median(locations.map((item) => item.longitude)),
  };
  const core = locations.filter((item) => distanceInMeters(center, item) <= OUTLIER_METERS);
  return core.length * 2 > locations.length ? core : [...locations];
}
