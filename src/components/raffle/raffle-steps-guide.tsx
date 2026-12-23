import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/components/lib/utils";
import { RAFFLE_TEXT } from "./messages";
import { RaffleRequirementStep } from "./raffle-requirements";

type RaffleStepsGuideProps =
  | { variant: "before" }
  | { variant: "after"; rankingHref: string };

/**
 * Guía de pasos para quien aún no se inscribió ("before": 3 pasos, el 1 en curso) o acaba de
 * inscribirse ("after": los 2 pasos que faltan, con el botón para ir a calificar).
 */
export function RaffleStepsGuide(props: RaffleStepsGuideProps) {
  const t = RAFFLE_TEXT.guide;
  const before = props.variant === "before";
  const titleId = `raffle-guide-${props.variant}`;

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={titleId} className="text-xl leading-tight font-bold tracking-tight text-ink text-balance">
          {before ? t.title : t.afterTitle}
        </h2>
        <p className="max-w-prose text-base leading-relaxed font-semibold text-brand-ink text-pretty">{before ? t.warning : t.afterWarning}</p>
      </div>
      <ol className="flex flex-col gap-2">
        {before ? <RaffleRequirementStep done={false} current number={1} label={t.dataStep} hint={t.dataHint} /> : null}
        <RaffleRequirementStep done={false} number={before ? 2 : 1} label={t.ratingStep} hint={t.ratingHint} />
        <RaffleRequirementStep done={false} number={before ? 3 : 2} label={t.commentStep} hint={t.commentHint} />
      </ol>
      {props.variant === "after" ? (
        <Link href={props.rankingHref} className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "w-full")}>
          {t.afterCta}
        </Link>
      ) : null}
    </section>
  );
}
