import type { DrawRaffleWinnersResult } from "@/application/raffle/draw-raffle-winners";
import type { DrawReplacementResult } from "@/application/raffle/draw-replacement-winner";
import type { MarkClaimedResult } from "@/application/raffle/mark-raffle-winner-claimed";

export type RaffleActionOutcome = { error?: string; message?: string };

export const GENERIC_ERROR = "No pudimos completar la acción. Intenta de nuevo en un momento.";
export const INVALID_INPUT_ERROR = "Los datos enviados no son válidos. Revisa el formulario.";
export const REASON_ERROR = "Escribe una razón de entre 5 y 200 caracteres.";
export const FORBIDDEN_ERROR = "No tienes permiso para hacer esto.";

const DRAW_ERRORS: Record<Extract<DrawRaffleWinnersResult, { ok: false }>["error"], string> = {
  forbidden: FORBIDDEN_ERROR,
  not_closed: "El sorteo sigue abierto. Solo se puede sortear cuando termina la participación.",
  already_drawn: "El sorteo inicial ya se hizo. No se puede repetir.",
  no_confirmed: "Todavía no hay participaciones confirmadas para sortear.",
};

const REPLACEMENT_ERRORS: Record<Extract<DrawReplacementResult, { ok: false }>["error"], string> = {
  forbidden: FORBIDDEN_ERROR,
  invalid_reason: REASON_ERROR,
  winner_not_found: "No encontramos a ese ganador.",
  not_expired: "El plazo de este ganador todavía no venció.",
  already_replaced: "Este ganador ya tiene un reemplazo.",
  no_candidates: "No quedan participaciones confirmadas para elegir un reemplazo.",
};

const CLAIM_ERRORS: Record<Extract<MarkClaimedResult, { ok: false }>["error"], string> = {
  forbidden: FORBIDDEN_ERROR,
  not_found: "No encontramos a ese ganador.",
  already_claimed: "Este premio ya estaba marcado como reclamado.",
  expired: "El plazo para reclamar ya venció. Sortea un reemplazo.",
};

export function drawOutcome(result: DrawRaffleWinnersResult): RaffleActionOutcome {
  if (!result.ok) return { error: DRAW_ERRORS[result.error] };
  const count = result.winners.length;
  return { message: count === 1 ? "Sorteo hecho: 1 ganador." : `Sorteo hecho: ${count} ganadores.` };
}

export function replacementOutcome(result: DrawReplacementResult): RaffleActionOutcome {
  if (!result.ok) return { error: REPLACEMENT_ERRORS[result.error] };
  return { message: "Reemplazo sorteado." };
}

export function claimOutcome(result: MarkClaimedResult): RaffleActionOutcome {
  if (!result.ok) return { error: CLAIM_ERRORS[result.error] };
  return { message: "Premio marcado como reclamado." };
}
