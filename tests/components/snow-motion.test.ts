import { describe, expect, it } from "vitest";
import { resolveSnowMotion, toggleSnowMotion } from "@/components/christmas/snow-motion";

describe("resolveSnowMotion", () => {
  it("empieza corriendo si la persona no pidió reducir movimiento", () => {
    expect(resolveSnowMotion(null, false)).toBe("playing");
  });

  it("empieza en pausa si la persona pidió reducir movimiento", () => {
    expect(resolveSnowMotion(null, true)).toBe("paused");
  });

  it("respeta lo que la persona eligió aunque pida reducir movimiento", () => {
    expect(resolveSnowMotion("playing", true)).toBe("playing");
    expect(resolveSnowMotion("paused", false)).toBe("paused");
  });

  it("ignora valores desconocidos del atributo", () => {
    expect(resolveSnowMotion("otro", true)).toBe("paused");
    expect(resolveSnowMotion("otro", false)).toBe("playing");
  });
});

describe("toggleSnowMotion", () => {
  it("alterna entre corriendo y en pausa", () => {
    expect(toggleSnowMotion("playing")).toBe("paused");
    expect(toggleSnowMotion("paused")).toBe("playing");
  });
});
