import type { RaffleRepository, RaffleWinnerWithUsername } from "@/application/ports/raffle-repository";
import { type RaffleWinnerStatus, winnerStatus } from "@/domain/raffle/prize";
import type { GetAdminAccess } from "./admin-guard";

export type RaffleWinnerListItem = RaffleWinnerWithUsername & { status: RaffleWinnerStatus; hasReplacement: boolean };

export type ListRaffleWinnersResult =
  | { ok: false; error: "forbidden" }
  | { ok: true; winners: RaffleWinnerListItem[] };

export function createListRaffleWinners(deps: {
  raffle: RaffleRepository;
  getAdminAccess: GetAdminAccess;
  now: () => Date;
}) {
  return async function listRaffleWinners(actorId: string): Promise<ListRaffleWinnersResult> {
    const access = await deps.getAdminAccess(actorId);
    if (!access.ok) return { ok: false, error: "forbidden" };

    const now = deps.now();
    const all = await deps.raffle.listWinners();
    const replaced = new Set(all.flatMap((winner) => (winner.replacesWinnerId ? [winner.replacesWinnerId] : [])));
    return {
      ok: true,
      winners: all.map((winner) => ({
        ...winner,
        status: winnerStatus(winner, now),
        hasReplacement: replaced.has(winner.id),
      })),
    };
  };
}
