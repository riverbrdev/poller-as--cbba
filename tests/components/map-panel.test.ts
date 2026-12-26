import { describe, expect, it } from "vitest";
import { nearestStep, panelHeight } from "@/components/map/map-panel";

describe("panelHeight", () => {
  it("las tres alturas crecen en una pantalla normal", () => {
    expect(panelHeight("low", 700)).toBe(160);
    expect(panelHeight("mid", 700)).toBeCloseTo(322);
    expect(panelHeight("high", 700)).toBe(548);
  });

  it("en una pantalla baja nunca queda menor que recogido", () => {
    expect(panelHeight("mid", 400)).toBe(160);
    expect(panelHeight("high", 280)).toBe(160);
  });
});

describe("nearestStep", () => {
  it("elige la altura más cercana a donde se soltó", () => {
    expect(nearestStep(200, 700)).toBe("low");
    expect(nearestStep(300, 700)).toBe("mid");
    expect(nearestStep(500, 700)).toBe("high");
  });
});
