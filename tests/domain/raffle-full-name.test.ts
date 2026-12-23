import { describe, expect, it } from "vitest";
import { normalizeFullName } from "@/domain/raffle/full-name";

describe("normalizeFullName", () => {
  it.each([
    ["Juan Pérez", "Juan Pérez"],
    ["María Gutiérrez Ñuñez", "María Gutiérrez Ñuñez"],
    ["José Núñez", "José Núñez"],
    ["Ana María", "Ana María"],
    ["Ana   María", "Ana María"],
    ["  Juan\tPérez  ", "Juan Pérez"],
    ["D'Angelo Ríos", "D'Angelo Ríos"],
    ["Ana Ruiz-Lopez", "Ana Ruiz-Lopez"],
    ["Juan Pe\u0301rez", "Juan Pérez"], // tilde en forma descompuesta
  ])("acepta %j y devuelve el nombre normalizado", (input, expected) => {
    expect(normalizeFullName(input)).toBe(expected);
  });

  it.each([
    "Juan", // una sola palabra
    "Juan 1", // número
    "J P", // muy corto
    "Ana B", // una palabra de 2+ letras
    "Juan Pérez 2", // dígitos
    "Juan@Pérez", // símbolo no permitido
    "Juan Pérez.", // punto no permitido
    "",
    "     ",
    "A".repeat(81), // una sola palabra demasiado larga
    `Ana ${"B".repeat(80)}`, // supera 80 caracteres
  ])("rechaza %j", (input) => {
    expect(normalizeFullName(input)).toBeNull();
  });

  it("acepta exactamente 80 caracteres y rechaza 81", () => {
    const eighty = `Ana ${"B".repeat(76)}`;
    expect(eighty).toHaveLength(80);
    expect(normalizeFullName(eighty)).toBe(eighty);
    expect(normalizeFullName(`${eighty}C`)).toBeNull();
  });

  it("cuenta el mínimo de 5 caracteres después de recortar", () => {
    expect(normalizeFullName("Ana Li")).toBe("Ana Li");
    expect(normalizeFullName("Ana L")).toBeNull();
    expect(normalizeFullName("   Ana L   ")).toBeNull();
  });
});
