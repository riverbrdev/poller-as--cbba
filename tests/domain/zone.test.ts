import { describe, expect, it } from "vitest";
import { ZONES, isZone } from "@/domain/restaurant/zone";

describe("zonas (spec 005, FR-003)", () => {
  it("son exactamente las seis de la ciudad", () => {
    expect(ZONES).toEqual(["Centro", "Norte", "Sur", "Este", "Oeste", "Sarco"]);
  });

  it.each([...ZONES])("acepta %s", (zone) => {
    expect(isZone(zone)).toBe(true);
  });

  it.each(["norte", "Zona Norte", "Quillacollo", ""])("rechaza «%s»", (zone) => {
    expect(isZone(zone)).toBe(false);
  });
});
