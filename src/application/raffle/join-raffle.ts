import type { RaffleRepository } from "@/application/ports/raffle-repository";
import type { UserRepository } from "@/application/ports/user-repository";
import { normalizeFullName } from "@/domain/raffle/full-name";
import { normalizeBolivianMobile } from "@/domain/raffle/phone";
import { isRaffleOpen } from "@/domain/raffle/window";

export type JoinRaffleError =
  | "closed"
  | "user_not_found"
  | "username_required"
  | "invalid_name"
  | "invalid_phone"
  | "already_participated"
  | "phone_taken";

export type JoinRaffleResult = { ok: true } | { ok: false; error: JoinRaffleError };

/** Los resultados nunca incluyen el celular: es un dato personal. */
export function createJoinRaffle(deps: { users: UserRepository; raffle: RaffleRepository; now: () => Date }) {
  return async function joinRaffle(
    userId: string,
    input: { fullName: string; phone: string },
  ): Promise<JoinRaffleResult> {
    if (!isRaffleOpen(deps.now())) return { ok: false, error: "closed" };

    const user = await deps.users.findById(userId);
    if (!user) return { ok: false, error: "user_not_found" };
    if (user.username === null) return { ok: false, error: "username_required" };

    const fullName = normalizeFullName(input.fullName);
    if (fullName === null) return { ok: false, error: "invalid_name" };
    const phone = normalizeBolivianMobile(input.phone);
    if (phone === null) return { ok: false, error: "invalid_phone" };

    if (await deps.raffle.findEntryByUserId(user.id)) return { ok: false, error: "already_participated" };

    const created = await deps.raffle.createEntry({ userId: user.id, fullName, phone });
    if (created.ok) return { ok: true };
    return { ok: false, error: created.conflict === "user" ? "already_participated" : "phone_taken" };
  };
}
