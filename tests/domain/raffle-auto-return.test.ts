import { describe, expect, it } from "vitest";
import { shouldReturnToRaffle } from "@/domain/raffle/auto-return";

describe("shouldReturnToRaffle", () => {
  it("no regresa sin inscripción (o con el sorteo cerrado)", () => {
    expect(shouldReturnToRaffle(null)).toBe(false);
  });

  it.each([
    { hasRating: false, hasComment: false },
    { hasRating: true, hasComment: false },
    { hasRating: false, hasComment: true },
  ])("regresa si falta algún paso: %o", (progress) => {
    expect(shouldReturnToRaffle(progress)).toBe(true);
  });

  it("no regresa con la participación confirmada", () => {
    expect(shouldReturnToRaffle({ hasRating: true, hasComment: true })).toBe(false);
  });
});
