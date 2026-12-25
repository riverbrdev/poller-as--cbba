import { RAFFLE_TEXT } from "./messages";
import { getStepStatuses } from "./requirements-state";
import { RaffleStepper, type RaffleStepperItem } from "./raffle-stepper";

/** Guía de los 3 pasos para quien aún no se inscribió (el 1 en curso). Ya inscrita, ver RaffleRequirements. */
export function RaffleStepsGuide() {
  const t = RAFFLE_TEXT.guide;
  const status = getStepStatuses(false, false, false);
  const steps: RaffleStepperItem[] = [
    { id: "data", status: status.data },
    { id: "rating", status: status.rating },
    { id: "comment", status: status.comment },
  ];

  return (
    <section aria-labelledby="raffle-guide-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="raffle-guide-title" className="text-xl leading-tight font-bold tracking-tight text-ink text-balance">
          {t.title}
        </h2>
        <p className="max-w-prose text-base leading-relaxed font-semibold text-brand-ink text-pretty">{t.warning}</p>
      </div>
      <RaffleStepper steps={steps} />
    </section>
  );
}
