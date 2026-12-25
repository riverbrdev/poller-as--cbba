import { Trophy } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { MIN_VOTES_FOR_RANKING, type RankingStatus, type ScoreDisplay } from "@/domain/rating/ranking";
import { SCORE_TEXT } from "./messages";

/** Nota de la pollería tal como llega del servidor (ya calculada y formateada). */
export type CardRating = {
  status: RankingStatus;
  voteCount: number;
  position: number | null;
  display: ScoreDisplay | null;
};

function accessibleLabel(rating: CardRating): string {
  const { display, status, voteCount, position } = rating;
  if (status === "new") {
    return SCORE_TEXT.freshLabel(voteCount, MIN_VOTES_FOR_RANKING);
  }
  if (!display) {
    return SCORE_TEXT.unratedLabel;
  }
  if (status === "ranked" && position !== null) {
    return SCORE_TEXT.ranked(display.text, display.label, voteCount, position);
  }
  return SCORE_TEXT.votingLabel(display.text, display.label, voteCount, MIN_VOTES_FOR_RANKING);
}

/**
 * Nota y votos juntos: un 9.5 con 2 votos no pesa lo mismo que un 8.7 con 40.
 * Naranja si ya está en el top, neutro si está por entrar, sin número si es nuevo o no tiene votos.
 */
export function RestaurantScore({ rating, className }: { rating: CardRating; className?: string }) {
  const { display, status, voteCount } = rating;
  const ranked = status === "ranked";
  const fresh = status === "new";
  const title = fresh ? SCORE_TEXT.fresh(voteCount, MIN_VOTES_FOR_RANKING) : (display?.label ?? SCORE_TEXT.noVotes);

  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-2.5", className)} data-testid="restaurant-score">
      <p className="sr-only">{accessibleLabel(rating)}</p>
      <span
        aria-hidden="true"
        className={cn(
          "grid h-10 min-w-10 shrink-0 place-items-center rounded-xl px-1.5 text-lg font-black sm:h-12 sm:min-w-12 sm:text-xl tabular-nums leading-none",
          ranked && "bg-brand text-white shadow-soft",
          !ranked && display && "border border-line-strong bg-surface-soft text-ink",
          // En celular no entra el cuadro vacío junto al texto completo: el texto ya lo dice.
          !display && "border border-dashed border-line-strong text-ink-muted max-sm:hidden",
        )}
      >
        {display ? display.text : "–"}
      </span>
      <span aria-hidden="true" className="flex min-w-0 flex-col gap-0.5 leading-tight">
        <span className="text-[13px] font-extrabold text-ink sm:text-sm">{title}</span>
        <span className="text-xs font-semibold text-ink-muted">
          {fresh ? (
            SCORE_TEXT.freshUnit
          ) : !display ? (
            SCORE_TEXT.beFirst
          ) : (
            <>
              {/* En celular la fila es compacta: el conteo va corto. */}
              <span className="sm:hidden">
                {ranked ? SCORE_TEXT.votesShort(voteCount) : SCORE_TEXT.votingShort(voteCount, MIN_VOTES_FOR_RANKING)}
              </span>
              <span className="hidden sm:inline">
                {ranked ? SCORE_TEXT.votes(voteCount) : SCORE_TEXT.votingShort(voteCount, MIN_VOTES_FOR_RANKING)}
              </span>
            </>
          )}
        </span>
      </span>
      {/* En su propia línea: junto a la nota no entra a 360px. */}
      {status === "voting" ? (
        <span aria-hidden="true" className="basis-full text-xs font-bold leading-tight text-brand-ink">
          {SCORE_TEXT.toTop}
        </span>
      ) : null}
    </div>
  );
}

/** Puesto del ranking sobre el logo. Decorativo: el puesto ya está en la frase de RestaurantScore. */
export function RankingPositionBadge({ position }: { position: number }) {
  return (
    <span
      aria-hidden="true"
      data-testid="ranking-position"
      className="absolute left-1 top-1 inline-flex items-center gap-1 rounded-full bg-brand-dark px-1.5 py-0.5 text-[11px] font-extrabold text-white shadow-soft sm:left-1.5 sm:top-1.5 sm:px-2 sm:text-xs"
    >
      <Trophy size={12} className="hidden shrink-0 sm:block" />
      {SCORE_TEXT.position(position)}
    </span>
  );
}
