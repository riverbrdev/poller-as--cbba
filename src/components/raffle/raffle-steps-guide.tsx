import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/components/lib/utils";
import { RAFFLE_TEXT } from "./messages";
import { getStepStatuses } from "./requirements-state";
import { RaffleStepper, type RaffleStepperItem } from "./raffle-stepper";

type RaffleStepsGuideProps =
  | { variant: "before" }
  | { variant: "after"; rankingHref: string };

/**
 * Guía de los 3 pasos para quien aún no se inscribió ("before": el 1 en curso) o acaba de
 * inscribirse ("after": el 1 hecho y el botón para calificar dentro del paso 2).
 */
export function RaffleStepsGuide(props: RaffleStepsGuideProps) {
  const t = RAFFLE_TEXT.guide;
  const joined = props.variant === "after";
  const status = getStepStatuses(joined, false, false);
  const titleId = `raffle-guide-${props.variant}`;
  const steps: RaffleStepperItem[] = [
    { id: "data", status: status.data },
    {
      id: "rating",
      status: status.rating,
      action: props.variant === "after" ? (
        <Link href={props.rankingHref} className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "w-full")}>
          {t.afterCta}
        </Link>
      ) : undefined,
    },
    { id: "comment", status: status.comment },
  ];

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={titleId} className="text-xl leading-tight font-bold tracking-tight text-ink text-balance">
          {joined ? t.afterTitle : t.title}
        </h2>
        <p className="max-w-prose text-base leading-relaxed font-semibold text-brand-ink text-pretty">{joined ? t.afterWarning : t.warning}</p>
      </div>
      <RaffleStepper steps={steps} />
    </section>
  );
}
