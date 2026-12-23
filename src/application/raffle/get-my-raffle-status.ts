import type { RaffleRepository, RaffleRequirementsProgress } from "@/application/ports/raffle-repository";
import { isRaffleOpen, RAFFLE_STARTS_AT } from "@/domain/raffle/window";

export type MyRaffleStatus = {
  open: boolean;
  participated: boolean;
  /** Solo con sesión. */
  progress: RaffleRequirementsProgress | null;
};

export function createGetMyRaffleStatus(deps: { raffle: RaffleRepository; now: () => Date }) {
  return async function getMyRaffleStatus(userId: string | null): Promise<MyRaffleStatus> {
    const open = isRaffleOpen(deps.now());
    if (userId === null) return { open, participated: false, progress: null };

    const [entry, progress] = await Promise.all([
      deps.raffle.findEntryByUserId(userId),
      deps.raffle.getRequirementsProgress(userId, RAFFLE_STARTS_AT),
    ]);
    return { open, participated: entry !== null, progress };
  };
}
