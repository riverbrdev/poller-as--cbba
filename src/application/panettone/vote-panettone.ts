import type { PanettoneVoteRepository } from "@/application/ports/panettone-vote-repository";
import type { UserRepository } from "@/application/ports/user-repository";
import { isPanettoneSlug, type PanettoneSlug } from "@/domain/panettone/choices";

export type VotePanettoneInput = { userId: string; choice: string };

export type VotePanettoneError =
  | "invalid_choice"
  | "user_not_found"
  | "username_required"
  | "already_voted";

export type VotePanettoneResult =
  | { ok: true; choice: PanettoneSlug }
  | { ok: false; error: VotePanettoneError };

/**
 * Registra un upvote en el Especial Navidad: solo cuentas con @usuario, un voto por persona,
 * un solo panetón y sin cambios posteriores (la unicidad vive en panettone_votes.user_id).
 */
export function createVotePanettone(deps: {
  votes: PanettoneVoteRepository;
  users: UserRepository;
}) {
  return async function votePanettone(input: VotePanettoneInput): Promise<VotePanettoneResult> {
    if (!isPanettoneSlug(input.choice)) {
      return { ok: false, error: "invalid_choice" };
    }

    const user = await deps.users.findById(input.userId);
    if (!user) {
      return { ok: false, error: "user_not_found" };
    }
    if (user.username === null) {
      return { ok: false, error: "username_required" };
    }

    const saved = await deps.votes.voteIfAbsent(user.id, input.choice);
    if (!saved) {
      return { ok: false, error: "already_voted" };
    }
    return { ok: true, choice: input.choice };
  };
}
