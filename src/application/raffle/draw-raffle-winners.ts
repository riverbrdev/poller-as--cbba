import type { RaffleDraw, RaffleRepository, RaffleWinner } from "@/application/ports/raffle-repository";
import { pickWinnerIndex } from "@/domain/raffle/draw";
import { claimDeadlineFrom, RAFFLE_PRIZE_COUNT } from "@/domain/raffle/prize";
import { isRaffleOpen, RAFFLE_STARTS_AT } from "@/domain/raffle/window";
import type { GetAdminAccess, RandomInt } from "./admin-guard";

export type DrawRaffleWinnersResult =
  | { ok: true; draw: RaffleDraw; winners: RaffleWinner[] }
  | { ok: false; error: "forbidden" | "not_closed" | "already_drawn" | "no_confirmed" };

/** Elige `count` elementos distintos (Fisher-Yates parcial, sin reemplazo). No modifica la lista original. */
export function pickDistinct<T>(items: readonly T[], count: number, randomInt: RandomInt): T[] {
  const pool = [...items];
  const take = Math.min(count, pool.length);
  for (let i = 0; i < take; i++) {
    const j = i + pickWinnerIndex(pool.length - i, randomInt);
    const picked = pool[j] as T;
    pool[j] = pool[i] as T;
    pool[i] = picked;
  }
  return pool.slice(0, take);
}

export function createDrawRaffleWinners(deps: {
  raffle: RaffleRepository;
  getAdminAccess: GetAdminAccess;
  now: () => Date;
  randomInt: RandomInt;
}) {
  return async function drawRaffleWinners(actorId: string): Promise<DrawRaffleWinnersResult> {
    const access = await deps.getAdminAccess(actorId);
    if (!access.ok) return { ok: false, error: "forbidden" };

    const now = deps.now();
    if (isRaffleOpen(now)) return { ok: false, error: "not_closed" };

    const existing = await deps.raffle.listWinners();
    if (existing.some((winner) => winner.replacesWinnerId === null)) return { ok: false, error: "already_drawn" };

    const candidates = await deps.raffle.listConfirmedEntryIdsNotWinners(RAFFLE_STARTS_AT);
    if (candidates.length === 0) return { ok: false, error: "no_confirmed" };

    const chosenIds = pickDistinct(candidates, RAFFLE_PRIZE_COUNT, deps.randomInt);
    const entries = await deps.raffle.listEntriesByIds(chosenIds);
    const byId = new Map(entries.map((entry) => [entry.id, entry]));
    const claimDeadlineAt = claimDeadlineFrom(now);
    const winners = chosenIds.flatMap((id) => {
      const entry = byId.get(id);
      return entry ? [{ entryId: id, fullName: entry.fullName, phone: entry.phone, claimDeadlineAt }] : [];
    });

    const created = await deps.raffle.createDraw({
      kind: "initial",
      drawnBy: actorId,
      requestedCount: RAFFLE_PRIZE_COUNT,
      eligibleCount: candidates.length,
      reason: null,
      winners,
    });
    if (!created.ok) return { ok: false, error: "already_drawn" };
    return { ok: true, draw: created.draw, winners: created.winners };
  };
}
