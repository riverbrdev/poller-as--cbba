import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/components/lib/utils";
import type { PanettoneVotingView } from "@/app/_data/panettone-votes";
import { RANKING_HREF } from "@/components/navigation/routes";
import { ChristmasLights } from "./christmas-lights";
import type { PanettoneVoteFormState } from "./form-state";
import { PineBranches, Sparkle, SnowDrift } from "./decorations";
import { CHRISTMAS_PAGE_TEXT } from "./messages";
import type { PanettoneCardData } from "./panettone-card";
import { PanettoneFan } from "./panettone-fan";
import { PanettoneVoteGrid } from "./panettone-vote-grid";
import { Snowfall } from "./snowfall";
import { SnowToggle } from "./snow-toggle";
import { GOLD_BUTTON } from "./styles";

type ChristmasLandingProps = {
  panettones: readonly PanettoneCardData[];
  voting: PanettoneVotingView;
  action: (state: PanettoneVoteFormState, formData: FormData) => Promise<PanettoneVoteFormState>;
};

// Entra una sola vez al cargar. Con "reducir movimiento" no se anima (motion-safe).
const enter = "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700";

/** Página del Especial Navidad: portada guinda con nieve, votación en vivo y cierre. */
export function ChristmasLanding({ panettones, voting, action }: ChristmasLandingProps) {
  return (
    <>
      <ChristmasHero panettones={panettones} voting={voting} />
      <Contenders voting={voting} action={action} />
      <Closing />
    </>
  );
}

function ChristmasHero({
  panettones,
  voting,
}: {
  panettones: readonly PanettoneCardData[];
  voting: PanettoneVotingView;
}) {
  return (
    <section
      aria-labelledby="christmas-title"
      className="relative isolate overflow-hidden bg-xmas-wine bg-[radial-gradient(120%_80%_at_80%_0%,var(--color-xmas-wine)_0%,var(--color-xmas-wine-dark)_100%)] text-white"
    >
      <Snowfall flakes={64} seed={11} className="-z-10" />
      <PineBranches className="top-0" />
      <ChristmasLights className="top-0" />

      <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-14 lg:pb-32">
        <div className={enter}>
          <p className="inline-flex items-center gap-2 rounded-full border border-xmas-gold/30 bg-xmas-gold/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] text-xmas-gold">
            <Sparkle className="size-3" />
            {CHRISTMAS_PAGE_TEXT.eyebrow}
          </p>

          <h1 id="christmas-title" className="mt-5 font-extrabold tracking-tight">
            <span className="block text-[2rem] leading-[1.05] sm:text-5xl lg:text-[3.25rem]">{CHRISTMAS_PAGE_TEXT.titleStart}</span>
            <span className="relative mt-1 inline-block text-[clamp(3.75rem,19vw,7.5rem)] leading-[0.95] tracking-tighter text-xmas-gold">
              {CHRISTMAS_PAGE_TEXT.titleHighlight}
              <Sparkle className="absolute -right-4 top-1 size-6 text-xmas-gold-soft sm:-right-6 sm:size-9 md:-right-9" />
              <GoldUnderline />
            </span>
          </h1>

          <p className="mt-8 max-w-xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">{CHRISTMAS_PAGE_TEXT.lead}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <p className="inline-flex items-center gap-2.5 rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/15">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full rounded-full bg-xmas-gold opacity-75 status-ping" />
                <span className="relative inline-flex size-2.5 rounded-full bg-xmas-gold" />
              </span>
              {CHRISTMAS_PAGE_TEXT.status}
            </p>
            <SnowToggle />
          </div>

          <p className="mt-5 text-sm font-bold text-xmas-gold">
            {CHRISTMAS_PAGE_TEXT.voteCount(voting.total)}
            {voting.leaderName ? ` · ${CHRISTMAS_PAGE_TEXT.leading(voting.leaderName)}` : ""}
          </p>
          <p className="mt-1 text-xs font-semibold text-white/70">{CHRISTMAS_PAGE_TEXT.rule}</p>
        </div>

        <PanettoneFan panettones={panettones} eager className="mx-auto max-w-md lg:max-w-none" />
      </div>

      <SnowDrift />
    </section>
  );
}

/** Trazo dorado bajo "panetón": se dibuja una vez al cargar; con movimiento reducido ya aparece dibujado. */
function GoldUnderline() {
  return (
    <svg viewBox="0 0 200 20" fill="none" aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[96%] h-auto w-full">
      <path
        d="M4 13 C 45 6, 110 3, 196 9"
        pathLength={1}
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        className="text-xmas-gold-soft [stroke-dasharray:1] motion-safe:animate-draw"
      />
    </svg>
  );
}

function Contenders({
  voting,
  action,
}: {
  voting: PanettoneVotingView;
  action: (state: PanettoneVoteFormState, formData: FormData) => Promise<PanettoneVoteFormState>;
}) {
  return (
    <section aria-labelledby="contenders-title" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="mb-6 max-w-2xl sm:mb-8">
        <p className="text-xs font-extrabold uppercase tracking-widest text-xmas-wine">{CHRISTMAS_PAGE_TEXT.contendersEyebrow}</p>
        <h2 id="contenders-title" className="mt-2 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
          {CHRISTMAS_PAGE_TEXT.contendersTitle}
        </h2>
        <p className="mt-2 text-base text-ink-muted">{CHRISTMAS_PAGE_TEXT.contendersLead}</p>
      </div>

      <PanettoneVoteGrid
        cards={voting.cards}
        action={action}
        myChoiceName={voting.myChoiceName}
        accessNotice={voting.accessNotice}
        total={voting.total}
        leaderName={voting.leaderName}
        tied={voting.tied}
      />
    </section>
  );
}

function Closing() {
  return (
    <section aria-labelledby="closing-title" className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20">
      <div className="relative isolate overflow-hidden rounded-3xl bg-xmas-pine px-6 py-10 text-white sm:px-12 sm:py-12">
        <Snowfall flakes={24} seed={23} className="-z-10" />
        <div className="max-w-xl">
          <h2 id="closing-title" className="text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
            {CHRISTMAS_PAGE_TEXT.closingTitle}
          </h2>
          <p className="mt-3 leading-7 text-white/80">{CHRISTMAS_PAGE_TEXT.closingLead}</p>
          <Link
            href={RANKING_HREF}
            className={cn(GOLD_BUTTON, "mt-6 w-full sm:w-auto")}
          >
            {CHRISTMAS_PAGE_TEXT.closingAction}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
