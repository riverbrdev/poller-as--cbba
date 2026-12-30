export type GastronomicRankId = "beginner" | "explorer" | "foodie" | "critic" | "legend";

export type GastronomicRank = {
  id: GastronomicRankId;
  nextRankId: GastronomicRankId | null;
  remaining: number;
  progressPercent: number;
};

const RANKS: readonly { id: GastronomicRankId; threshold: number }[] = [
  { id: "beginner", threshold: 0 },
  { id: "explorer", threshold: 5 },
  { id: "foodie", threshold: 20 },
  { id: "critic", threshold: 40 },
  { id: "legend", threshold: 100 },
];

export function getGastronomicRank(validRatingCount: number): GastronomicRank {
  const count = Math.max(0, validRatingCount);
  const current = [...RANKS].reverse().find((rank) => count >= rank.threshold) ?? {
    id: "beginner" as const,
    threshold: 0,
  };
  const next = RANKS.find((rank) => rank.threshold > count);

  if (!next) {
    return { id: current.id, nextRankId: null, remaining: 0, progressPercent: 100 };
  }

  return {
    id: current.id,
    nextRankId: next.id,
    remaining: next.threshold - count,
    progressPercent: ((count - current.threshold) / (next.threshold - current.threshold)) * 100,
  };
}
