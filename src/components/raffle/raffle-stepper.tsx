import type { ReactNode } from "react";
import { CheckIcon, MessageSquareTextIcon, StarIcon, UserRoundIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { RAFFLE_TEXT } from "./messages";
import type { RaffleStepId, RaffleStepStatus } from "./requirements-state";

const STEP_ICONS: Record<RaffleStepId, LucideIcon> = {
  data: UserRoundIcon,
  rating: StarIcon,
  comment: MessageSquareTextIcon,
};

export type RaffleStepperItem = {
  id: RaffleStepId;
  status: RaffleStepStatus;
  /** Botón de la acción de este paso. Solo se pasa al paso en curso. */
  action?: ReactNode;
};

/**
 * Pasos del sorteo como tarjetas unidas por una línea. El estado se ve por el tratamiento de la
 * tarjeta (rellena = hecho, borde de marca = en curso, suave = pendiente) y se lee como texto.
 */
export function RaffleStepper({ steps }: { steps: RaffleStepperItem[] }) {
  return (
    <ol aria-label={RAFFLE_TEXT.steps.listLabel} className="flex flex-col">
      {steps.map((step, index) => (
        <RaffleStepCard key={step.id} step={step} isLast={index === steps.length - 1} />
      ))}
    </ol>
  );
}

function RaffleStepCard({ step, isLast }: { step: RaffleStepperItem; isLast: boolean }) {
  const { id, status, action } = step;
  const text = RAFFLE_TEXT.steps[id];
  const Icon = STEP_ICONS[id];
  const done = status === "done";
  const current = status === "current";

  return (
    <li className="flex flex-col" aria-current={current ? "step" : undefined}>
      <div
        className={cn(
          "relative flex items-start gap-4 rounded-2xl border-2 p-4",
          done && "border-brand-dark bg-brand-dark text-white",
          current && "border-brand-dark bg-white text-ink ring-1 ring-brand-dark shadow-soft",
          status === "pending" && "border-line bg-surface-soft text-ink-muted"
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex size-12 shrink-0 items-center justify-center rounded-full",
            done && "bg-white text-brand-dark",
            current && "bg-brand-dark text-white",
            status === "pending" && "bg-line text-ink-muted"
          )}
        >
          <Icon className="size-6" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-3 pr-6">
          <div className="flex flex-col gap-1">
            <span className={cn("text-xs font-bold tracking-wide text-brand-ink uppercase", !current && "sr-only")}>
              {RAFFLE_TEXT.steps.status[status]}
            </span>
            <span className={cn("text-base leading-snug font-bold text-pretty", status === "pending" && "font-semibold")}>
              {text.label}
            </span>
            {done ? null : <span className="text-sm leading-snug text-ink-muted text-pretty">{text.hint}</span>}
          </div>
          {current ? action : null}
        </div>
        {done ? (
          <span
            aria-hidden="true"
            className="absolute top-3 right-3 inline-flex size-6 items-center justify-center rounded-full bg-white text-brand-dark"
          >
            <CheckIcon className="size-4" strokeWidth={3} />
          </span>
        ) : null}
      </div>
      {isLast ? null : (
        <span
          aria-hidden="true"
          className={cn("ml-[41px] block h-4 w-0.5 self-start", done ? "bg-brand-dark" : "bg-line-strong")}
        />
      )}
    </li>
  );
}
