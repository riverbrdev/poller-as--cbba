import Link from "next/link";
import { CheckIcon, CircleIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/components/lib/utils";
import { RAFFLE_TEXT } from "./messages";
import { getRequirementsState } from "./requirements-state";
import { RaffleVerifyButton } from "./raffle-verify-button";

type RaffleRequirementsProps = {
  /** Calificó al menos una pollería desde que sale el sorteo. */
  hasRating: boolean;
  /** Dejó un comentario en alguna de sus calificaciones desde que sale el sorteo. */
  hasComment: boolean;
  /** Adonde lleva el botón para calificar (el ranking). */
  rankingHref: string;
};

/**
 * Lista de los dos pasos que hacen válida la participación. Cada paso tiene icono y la palabra
 * "Listo" o "Pendiente" para lectores de pantalla, no solo el color.
 */
export function RaffleRequirements({ hasRating, hasComment, rankingHref }: RaffleRequirementsProps) {
  const { confirmed, nextStep } = getRequirementsState(hasRating, hasComment);

  return (
    <section aria-labelledby="raffle-requirements-title" className="flex flex-col gap-4">
      <h2 id="raffle-requirements-title" className="text-xl leading-tight font-bold tracking-tight text-ink text-balance">
        {RAFFLE_TEXT.requirements.title}
      </h2>
      <ol className="flex flex-col gap-2">
        <RaffleRequirementStep
          done={hasRating}
          label={RAFFLE_TEXT.requirements.ratingStep}
          hint={RAFFLE_TEXT.requirements.rateHint}
        />
        <RaffleRequirementStep
          done={hasComment}
          label={RAFFLE_TEXT.requirements.commentStep}
          hint={RAFFLE_TEXT.requirements.commentHint}
        />
      </ol>
      {confirmed ? (
        <p role="status" className="rounded-xl bg-brand-soft px-4 py-3 text-base leading-relaxed font-semibold text-brand-ink text-pretty">
          {RAFFLE_TEXT.requirements.allDone}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {nextStep === "comment" ? (
            <p className="max-w-prose text-base leading-relaxed text-ink-muted text-pretty">{RAFFLE_TEXT.requirements.commentLead}</p>
          ) : null}
          <Link
            href={rankingHref}
            className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "w-full")}
          >
            {nextStep === "comment" ? RAFFLE_TEXT.requirements.commentCta : RAFFLE_TEXT.requirements.rateCta}
          </Link>
          <RaffleVerifyButton />
        </div>
      )}
    </section>
  );
}

type RaffleRequirementStepProps = {
  done: boolean;
  /** Si se da, el círculo muestra este número en vez del check (guía de pasos). */
  number?: number;
  /** Paso en el que está la persona ahora mismo. */
  current?: boolean;
  label: string;
  /** Pista corta de cómo cumplirlo; solo se muestra mientras está pendiente. */
  hint: string;
};

/** Un paso con icono de check o círculo vacío, el texto del paso y su estado oculto para lectores. */
export function RaffleRequirementStep({ done, number, current, label, hint }: RaffleRequirementStepProps) {
  const Icon = done ? CheckIcon : CircleIcon;

  return (
    <li className="flex min-h-11 items-start gap-3 rounded-xl border border-line bg-white px-4 py-3">
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-6 shrink-0 items-center justify-center rounded-full",
          done || current ? "bg-brand-dark text-white" : "border border-ink-muted text-ink-muted"
        )}
      >
        {number !== undefined && !done ? <span className="text-xs font-bold tabular-nums">{number}</span> : <Icon className="size-4" />}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className={cn("text-base leading-snug", done || current ? "font-semibold text-ink" : "text-ink-muted")}>
          {label}
        </span>
        {done ? null : <span className="text-sm leading-snug text-ink-muted">{hint}</span>}
      </span>
      <span className="sr-only">
        {done ? RAFFLE_TEXT.requirements.done : current ? RAFFLE_TEXT.guide.current : RAFFLE_TEXT.requirements.pending}
      </span>
    </li>
  );
}
