import { describe, expect, it } from "vitest";
import { getPublicReviewBadges } from "@/domain/user/public-review-badges";

describe("insignias públicas de reseñas", () => {
  it.each([
    [0, "beginner"], [4, "beginner"], [5, "explorer"], [19, "explorer"],
    [20, "foodie"], [39, "foodie"], [40, "critic"], [99, "critic"], [100, "legend"],
  ] as const)("asigna el rango para %i votos", (validRatingCount, rank) => {
    expect(getPublicReviewBadges({ validRatingCount, isAdmin: false, isInfluencer: false })).toEqual([rank]);
  });

  it("combina el rango con influencer cuando se habilite", () => {
    expect(getPublicReviewBadges({ validRatingCount: 5, isAdmin: false, isInfluencer: true })).toEqual(["explorer", "influencer"]);
  });

  it("admin tiene prioridad incluso sobre influencer", () => {
    expect(getPublicReviewBadges({ validRatingCount: 100, isAdmin: true, isInfluencer: true })).toEqual(["admin"]);
  });
});
