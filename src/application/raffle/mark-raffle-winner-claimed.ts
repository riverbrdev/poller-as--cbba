import type { RaffleRepository, RaffleWinner } from "@/application/ports/raffle-repository";
import { winnerStatus } from "@/domain/raffle/prize";
import type { GetAdminAccess } from "./admin-guard";

export type MarkClaimedResult =
  | { ok: true; winner: RaffleWinner }
  | { ok: false; error: "forbidden" | "not_found" | "already_claimed" | "expired" };

export function createMarkRaffleWinnerClaimed(deps: {
  raffle: RaffleRepository;
  getAdminAccess: GetAdminAccess;
  now: () => Date;
}) {
  return async function markRaffleWinnerClaimed(actorId: string, winnerId: string): Promise<MarkClaimedResult> {
    const access = await deps.getAdminAccess(actorId);
    if (!access.ok) return { ok: false, error: "forbidden" };

    const now = deps.now();
    const winner = await deps.raffle.findWinnerById(winnerId);
    if (!winner) return { ok: false, error: "not_found" };
    const status = winnerStatus(winner, now);
    if (status === "claimed") return { ok: false, error: "already_claimed" };
    if (status === "expired") return { ok: false, error: "expired" };

    // El repositorio vuelve a verificar de forma atómica (carrera con otro admin).
    const result = await deps.raffle.markWinnerClaimed(winner.id, actorId, now);
    return result.ok ? result : { ok: false, error: result.conflict };
  };
}
