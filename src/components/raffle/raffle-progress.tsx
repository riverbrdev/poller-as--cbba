import { RAFFLE_TEXT } from "./messages";
import { getRaffleProgressState } from "./progress-state";

type RaffleProgressProps = {
  joined: boolean;
  hasRating: boolean;
  hasComment: boolean;
};

function progressSummary({ percent, missingSteps }: { percent: number; missingSteps: number }): string {
  const t = RAFFLE_TEXT.progress;
  if (missingSteps === 0) return t.complete;
  const missing = missingSteps === 1 ? t.missingOne : t.missingMany.replace("{n}", String(missingSteps));
  return `${t.atPrefix} ${percent} %: ${missing}`;
}

/** Barra de avance del sorteo. El porcentaje llega calculado desde el servidor; aquí solo se dibuja. */
export function RaffleProgress({ joined, hasRating, hasComment }: RaffleProgressProps) {
  const state = getRaffleProgressState(joined, hasRating, hasComment);
  const summary = progressSummary(state);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-base leading-snug font-bold text-ink tabular-nums">{summary}</p>
      <div
        role="progressbar"
        aria-label={RAFFLE_TEXT.progress.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={state.percent}
        aria-valuetext={summary}
        className="h-3 w-full overflow-hidden rounded-full border border-line bg-white"
      >
        <div
          className="h-full rounded-full bg-brand-dark transition-[width] duration-500 ease-out motion-reduce:transition-none"
          style={{ width: `${state.percent}%` }}
        />
      </div>
    </div>
  );
}
