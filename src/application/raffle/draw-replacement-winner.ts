import type { RaffleDraw, RaffleRepository, RaffleWinner } from "@/application/ports/raffle-repository";
import { isValidDrawReason } from "@/domain/raffle/draw";
import { claimDeadlineFrom, winnerStatus } from "@/domain/raffle/prize";
import { RAFFLE_STARTS_AT } from "@/domain/raffle/window";
import type { GetAdminAccess, RandomInt } from "./admin-guard";
import { pickDistinct } from "./draw-raffle-winners";

export type DrawReplacementResult =
  | { ok: true; draw: RaffleDraw; winner: RaffleWinner }
  | {
      ok: false;
      error:
        | "forbidden"
        | "invalid_reason"
        | "winner_not_found"
        | "not_expired"
        | "already_replaced"
        | "no_candidates";
    };

export function createDrawReplacementWinner(deps: {
  raffle: RaffleRepository;
  getAdminAccess: GetAdminAccess;
  now: () => Date;
  randomInt: RandomInt;
}) {
  return async function drawReplacementWinner(
    actorId: string,
    input: { winnerId: string; reason: string },
  ): Promise<DrawReplacementResult> {
    const access = await deps.getAdminAccess(actorId);
    if (!access.ok) return { ok: false, error: "forbidden" };
    if (!isValidDrawReason(input.reason)) return { ok: false, error: "invalid_reason" };

    const now = deps.now();
    const original = await deps.raffle.findWinnerById(input.winnerId);
    if (!original) return { ok: false, error: "winner_not_found" };
    if (winnerStatus(original, now) !== "expired") return { ok: false, error: "not_expired" };

    const winners = await deps.raffle.listWinners();
    if (winners.some((winner) => winner.replacesWinnerId === original.id)) {
      return { ok: false, error: "already_replaced" };
    }

    const candidates = await deps.raffle.listConfirmedEntryIdsNotWinners(RAFFLE_STARTS_AT);
    const [chosenId] = pickDistinct(candidates, 1, deps.randomInt);
    if (chosenId === undefined) return { ok: false, error: "no_candidates" };
    const [entry] = await deps.raffle.listEntriesByIds([chosenId]);
    if (!entry) return { ok: false, error: "no_candidates" };

    const created = await deps.raffle.createDraw({
      kind: "replacement",
      drawnBy: actorId,
      requestedCount: 1,
      eligibleCount: candidates.length,
      reason: input.reason.trim(),
      winners: [
        {
          entryId: entry.id,
          fullName: entry.fullName,
          phone: entry.phone,
          claimDeadlineAt: claimDeadlineFrom(now),
          replacesWinnerId: original.id,
        },
      ],
    });
    if (!created.ok) {
      return { ok: false, error: created.conflict === "replacement_taken" ? "already_replaced" : "no_candidates" };
    }
    const [winner] = created.winners;
    if (!winner) return { ok: false, error: "no_candidates" };
    return { ok: true, draw: created.draw, winner };
  };
}
