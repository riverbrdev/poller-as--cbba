import { describe, expect, it } from "vitest";
import { inspectLocations, type LocationRow } from "@/infrastructure/db/seed/inspect-locations";

const point = { latitude: -17.39, longitude: -66.15 };

function row(slug: string, over: Partial<LocationRow> = {}): LocationRow {
  return { slug, status: "active", latitude: null, longitude: null, ...over };
}

describe("inspectLocations", () => {
  const report = inspectLocations({ empty: point, filled: point, hidden: point, absent: point }, [
    row("empty"),
    row("filled", { latitude: -17.4, longitude: -66.2 }),
    row("hidden", { status: "hidden" }),
    row("unlisted"),
  ]);

  it("solo quedan por cargar las filas sin ubicación, también las ocultas", () => {
    expect(report.pending).toEqual(["empty", "hidden"]);
  });

  it("informa los de la lista que no están en la base", () => {
    expect(report.missing).toEqual(["absent"]);
  });

  it("lista los activos sin coordenadas, aunque no estén en la lista", () => {
    expect(report.activeWithoutLocation).toEqual(["empty", "unlisted"]);
  });
});
