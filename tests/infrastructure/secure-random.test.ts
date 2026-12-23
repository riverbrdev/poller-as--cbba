import { describe, expect, it } from "vitest";
import { secureRandomInt } from "@/infrastructure/random/secure-random";

describe("secureRandomInt", () => {
  it("siempre devuelve un entero en [0, max)", () => {
    for (let i = 0; i < 500; i++) {
      const value = secureRandomInt(7);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(7);
    }
  });
  it("con max = 1 siempre da 0", () => {
    expect(secureRandomInt(1)).toBe(0);
  });
  it("cubre todos los valores de un rango pequeño", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) seen.add(secureRandomInt(4));
    expect(seen.size).toBe(4);
  });
  it.each([0, -1, 1.5, Number.NaN, Infinity, 2 ** 48])("rechaza %s", (value) => {
    expect(() => secureRandomInt(value)).toThrow(RangeError);
  });
});
