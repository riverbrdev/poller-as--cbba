import type { PanettoneVoteRepository } from "@/application/ports/panettone-vote-repository";
import type { PanettoneSlug } from "@/domain/panettone/choices";
import { panettoneResult, type PanettoneVotingResult } from "@/domain/panettone/votes";

export type PanettoneVoting = PanettoneVotingResult & {
  /** Elección de quien consulta; null si no votó o no hay sesión. */
  myChoice: PanettoneSlug | null;
};

/** Resultado público de la votación, más la elección de quien la consulta (si hay usuario). */
export function createGetPanettoneVoting(deps: { votes: PanettoneVoteRepository }) {
  return async function getPanettoneVoting(userId?: string | null): Promise<PanettoneVoting> {
    const [counts, myChoice] = await Promise.all([
      deps.votes.counts(),
      userId ? deps.votes.choiceFor(userId) : Promise.resolve(null),
    ]);
    return { ...panettoneResult(counts), myChoice };
  };
}
