import { getGastronomicRank, type GastronomicRankId } from "./gastronomic-rank";

export type PublicReviewBadgeId = GastronomicRankId | "admin" | "influencer";

/** El administrador tiene una insignia exclusiva; influencer se reserva para el futuro. */
export function getPublicReviewBadges(args: {
  validRatingCount: number;
  isAdmin: boolean;
  isInfluencer: boolean;
}): PublicReviewBadgeId[] {
  if (args.isAdmin) return ["admin"];

  const rank = getGastronomicRank(args.validRatingCount).id;
  return args.isInfluencer ? [rank, "influencer"] : [rank];
}
