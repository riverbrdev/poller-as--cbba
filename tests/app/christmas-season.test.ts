import { describe, expect, it } from "vitest";
import { CHRISTMAS_SEASON_END, isChristmasSeason } from "@/app/_data/christmas-season";

describe("isChristmasSeason", () => {
  it("el fin de temporada es el 28 de diciembre de 2026 a las 00:00 en Bolivia (UTC-4)", () => {
    expect(CHRISTMAS_SEASON_END.toISOString()).toBe("2026-12-28T04:00:00.000Z");
  });

  it("sigue vigente un milisegundo antes del fin", () => {
    expect(isChristmasSeason(new Date(CHRISTMAS_SEASON_END.getTime() - 1))).toBe(true);
  });

  it("termina justo en el instante del fin", () => {
    expect(isChristmasSeason(new Date(CHRISTMAS_SEASON_END.getTime()))).toBe(false);
  });

  it("ya no está vigente un milisegundo después", () => {
    expect(isChristmasSeason(new Date(CHRISTMAS_SEASON_END.getTime() + 1))).toBe(false);
  });

  it("está vigente en plena Navidad", () => {
    expect(isChristmasSeason(new Date("2026-12-25T12:00:00Z"))).toBe(true);
  });
});
