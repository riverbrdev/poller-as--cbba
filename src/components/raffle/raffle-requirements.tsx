import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/components/lib/utils";
import { RAFFLE_TEXT } from "./messages";
import { getRequirementsState, getStepStatuses } from "./requirements-state";
import { RaffleStepper, type RaffleStepperItem } from "./raffle-stepper";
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
 * Los 3 pasos de quien ya se inscribió. La acción (calificar o comentar) vive dentro del paso en
 * curso; el verificador queda debajo como acción secundaria.
 */
export function RaffleRequirements({ hasRating, hasComment, rankingHref }: RaffleRequirementsProps) {
  const { confirmed, nextStep } = getRequirementsState(hasRating, hasComment);
  const status = getStepStatuses(true, hasRating, hasComment);
  const cta = (
    <Link href={rankingHref} className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "w-full")}>
      {nextStep === "comment" ? RAFFLE_TEXT.requirements.commentCta : RAFFLE_TEXT.requirements.rateCta}
    </Link>
  );
  const steps: RaffleStepperItem[] = [
    { id: "data", status: status.data },
    { id: "rating", status: status.rating, action: nextStep === "rate" ? cta : undefined },
    { id: "comment", status: status.comment, action: nextStep === "comment" ? cta : undefined },
  ];

  return (
    <section aria-labelledby="raffle-requirements-title" className="flex flex-col gap-4">
      <h2 id="raffle-requirements-title" className="text-xl leading-tight font-bold tracking-tight text-ink text-balance">
        {RAFFLE_TEXT.requirements.title}
      </h2>
      <RaffleStepper steps={steps} />
      {confirmed ? (
        <p role="status" className="rounded-xl bg-brand-soft px-4 py-3 text-base leading-relaxed font-semibold text-brand-ink text-pretty">
          {RAFFLE_TEXT.requirements.allDone}
        </p>
      ) : (
        <RaffleVerifyButton />
      )}
    </section>
  );
}
