import { describe, expect, it } from "vitest";
import { isValidDrawReason, pickWinnerIndex, requiresDrawReason } from "@/domain/raffle/draw";

describe("pickWinnerIndex", () => {
  it("usa el generador inyectado con la cantidad de participantes", () => {
    const calls: number[] = [];
    const randomInt = (maxExclusive: number) => {
      calls.push(maxExclusive);
      return 2;
    };
    expect(pickWinnerIndex(5, randomInt)).toBe(2);
    expect(calls).toEqual([5]);
  });

  it("devuelve 0 cuando hay un solo participante", () => {
    expect(pickWinnerIndex(1, () => 0)).toBe(0);
  });

  it("devuelve el último índice posible", () => {
    expect(pickWinnerIndex(10, () => 9)).toBe(9);
  });

  it("lanza error si no hay participantes", () => {
    expect(() => pickWinnerIndex(0, () => 0)).toThrow();
  });

  it("lanza error si el conteo es negativo o no entero", () => {
    expect(() => pickWinnerIndex(-1, () => 0)).toThrow();
    expect(() => pickWinnerIndex(2.5, () => 0)).toThrow();
  });

  it("lanza error si el generador devuelve un índice fuera de rango", () => {
    expect(() => pickWinnerIndex(3, () => 3)).toThrow();
    expect(() => pickWinnerIndex(3, () => -1)).toThrow();
  });
});

describe("requiresDrawReason", () => {
  it("el primer sorteo no exige razón", () => {
    expect(requiresDrawReason(0)).toBe(false);
  });

  it("un re-sorteo sí exige razón", () => {
    expect(requiresDrawReason(1)).toBe(true);
    expect(requiresDrawReason(3)).toBe(true);
  });
});

describe("isValidDrawReason", () => {
  it.each(["Ganador no contactado", "  cinco  ", "a".repeat(200)])("acepta %j", (reason) => {
    expect(isValidDrawReason(reason)).toBe(true);
  });

  it.each(["", "    ", "abcd", "  abc  ", "a".repeat(201)])("rechaza %j", (reason) => {
    expect(isValidDrawReason(reason)).toBe(false);
  });
});
