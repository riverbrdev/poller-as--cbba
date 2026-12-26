// Parte pura de `load-locations.ts`: compara las coordenadas del seed con lo que hay en la base.
import type { Coordinates } from "../../../domain/restaurant/location.ts";

export type LocationRow = {
  slug: string;
  status: "active" | "hidden";
  latitude: number | null;
  longitude: number | null;
};

export function inspectLocations(locations: Readonly<Record<string, Coordinates>>, rows: readonly LocationRow[]) {
  const bySlug = new Map(rows.map((row) => [row.slug, row]));
  const empty = (row: LocationRow) => row.latitude === null && row.longitude === null;
  const listed = Object.keys(locations);
  return {
    /** Del seed y en la base, todavía sin ubicación: lo único que `load` escribe. */
    pending: listed.filter((slug) => {
      const row = bySlug.get(slug);
      return row !== undefined && empty(row);
    }),
    /** Del seed pero sin fila en la base. */
    missing: listed.filter((slug) => !bySlug.has(slug)),
    /** Activos sin ubicación, estén o no en el seed. */
    activeWithoutLocation: rows.filter((row) => row.status === "active" && empty(row)).map((row) => row.slug),
  };
}
