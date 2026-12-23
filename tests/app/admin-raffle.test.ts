import { describe, expect, it } from "vitest";
import { claimOutcome, drawOutcome, replacementOutcome } from "@/app/admin/_lib/raffle-messages";
import { claimSchema, parseRaffleSearchParams, replacementSchema } from "@/app/admin/_lib/raffle-schemas";

const UUID = "3f2b8c1e-9d4a-4e7b-8a61-2c5d7e9f0a1b";

describe("replacementSchema", () => {
  it("acepta uuid y razón recortada", () => {
    expect(replacementSchema.parse({ winnerId: UUID, reason: "  no respondió  " }).reason).toBe("no respondió");
  });
  it("rechaza uuid inválido y razones cortas o largas", () => {
    expect(replacementSchema.safeParse({ winnerId: "x", reason: "válida ok" }).success).toBe(false);
    expect(replacementSchema.safeParse({ winnerId: UUID, reason: "  ab  " }).success).toBe(false);
    expect(replacementSchema.safeParse({ winnerId: UUID, reason: "a".repeat(201) }).success).toBe(false);
  });
  it("claimSchema exige uuid", () => {
    expect(claimSchema.safeParse({ winnerId: UUID }).success).toBe(true);
    expect(claimSchema.safeParse({}).success).toBe(false);
  });
});

describe("parseRaffleSearchParams", () => {
  it("normaliza page y q", () => {
    expect(parseRaffleSearchParams({})).toEqual({ query: "", page: 1 });
    expect(parseRaffleSearchParams({ q: "  ana ", page: "3" })).toEqual({ query: "ana", page: 3 });
    expect(parseRaffleSearchParams({ page: "0" }).page).toBe(1);
    expect(parseRaffleSearchParams({ page: "-2" }).page).toBe(1);
    expect(parseRaffleSearchParams({ page: "1.5" }).page).toBe(1);
    expect(parseRaffleSearchParams({ page: ["2", "3"], q: ["a"] })).toEqual({ query: "", page: 1 });
    expect(parseRaffleSearchParams({ q: "a".repeat(300) }).query).toHaveLength(100);
  });
});

describe("mensajes del sorteo", () => {
  it("traduce cada error a un mensaje en español sin datos", () => {
    for (const error of ["forbidden", "not_closed", "already_drawn", "no_confirmed"] as const) {
      expect(drawOutcome({ ok: false, error }).error).toMatch(/\S/);
    }
    for (const error of ["forbidden", "invalid_reason", "winner_not_found", "not_expired", "already_replaced", "no_candidates"] as const) {
      expect(replacementOutcome({ ok: false, error }).error).toMatch(/\S/);
    }
    for (const error of ["forbidden", "not_found", "already_claimed", "expired"] as const) {
      expect(claimOutcome({ ok: false, error }).error).toMatch(/\S/);
    }
  });
  it("el éxito lleva solo message y cuenta ganadores", () => {
    const winners = [{}, {}] as never;
    const out = drawOutcome({ ok: true, draw: {} as never, winners });
    expect(out).toEqual({ message: "Sorteo hecho: 2 ganadores." });
    expect(claimOutcome({ ok: true, winner: {} as never }).error).toBeUndefined();
    expect(replacementOutcome({ ok: true, draw: {} as never, winner: {} as never }).message).toBeDefined();
  });
});
