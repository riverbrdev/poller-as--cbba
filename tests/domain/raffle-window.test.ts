import { describe, expect, it } from "vitest";
import { RAFFLE_CLOSES_AT, isRaffleOpen } from "@/domain/raffle/window";

// Bolivia es UTC-4 sin horario de verano: 23:59:59.999 del 30 de diciembre es 03:59:59.999Z.
describe("isRaffleOpen", () => {
  it("cierra el 31 de diciembre a las 04:00 UTC (00:00 Bolivia)", () => {
    expect(RAFFLE_CLOSES_AT.toISOString()).toBe("2026-12-31T04:00:00.000Z");
  });

  it("sigue abierto hasta el último milisegundo del 30 en Bolivia", () => {
    expect(isRaffleOpen(new Date("2026-12-31T03:59:59.999Z"))).toBe(true);
  });

  it("está cerrado exactamente a las 00:00 del 31 en Bolivia (cierre exclusivo)", () => {
    expect(isRaffleOpen(new Date("2026-12-31T04:00:00.000Z"))).toBe(false);
  });

  it("está cerrado 1 ms después del cierre", () => {
    expect(isRaffleOpen(new Date("2026-12-31T04:00:00.001Z"))).toBe(false);
  });

  it("está abierto durante el período normal", () => {
    expect(isRaffleOpen(new Date("2026-12-23T12:00:00Z"))).toBe(true);
  });

  it("acepta una fecha de cierre distinta", () => {
    const closesAt = new Date("2026-01-01T00:00:00Z");
    expect(isRaffleOpen(new Date("2025-12-31T23:59:59.999Z"), closesAt)).toBe(true);
    expect(isRaffleOpen(new Date("2026-01-01T00:00:00Z"), closesAt)).toBe(false);
  });
});
