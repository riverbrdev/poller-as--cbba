import { describe, expect, it } from "vitest";
import { getGastronomicRank } from "@/domain/user/gastronomic-rank";

describe("rangos gastronómicos", () => {
  it.each([
    [0, "beginner", "explorer", 5, 0],
    [4, "beginner", "explorer", 1, 80],
    [5, "explorer", "foodie", 15, 0],
    [19, "explorer", "foodie", 1, 14 / 15 * 100],
    [20, "foodie", "critic", 20, 0],
    [39, "foodie", "critic", 1, 95],
    [40, "critic", "legend", 60, 0],
    [99, "critic", "legend", 1, 59 / 60 * 100],
    [100, "legend", null, 0, 100],
    [125, "legend", null, 0, 100],
  ] as const)("con %i calificaciones calcula rango y progreso", (count, id, nextRankId, remaining, progressPercent) => {
    expect(getGastronomicRank(count)).toEqual({ id, nextRankId, remaining, progressPercent });
  });
});
