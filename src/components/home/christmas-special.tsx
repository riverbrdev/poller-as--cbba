import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { ChristmasLights } from "@/components/christmas/christmas-lights";
import { PineBranches, Sparkle } from "@/components/christmas/decorations";
import { CHRISTMAS_BANNER_TEXT } from "@/components/christmas/messages";
import type { PanettoneCardData } from "@/components/christmas/panettone-card";
import { PanettoneFan } from "@/components/christmas/panettone-fan";
import { Snowfall } from "@/components/christmas/snowfall";
import { SnowToggle } from "@/components/christmas/snow-toggle";
import { GOLD_BUTTON } from "@/components/christmas/styles";
import { CHRISTMAS_HREF } from "@/components/navigation/routes";

type ChristmasSpecialProps = {
  panettones: readonly PanettoneCardData[];
  /** Total de votos y líder, en vivo; opcional mientras carga la lectura cacheada. */
  summary?: { total: number; leaderName: string | null } | null;
};

/** Banner del Especial Navidad en la portada: guinda con nieve, el abanico de panetones y el enlace a la votación. */
export function ChristmasSpecial({ panettones, summary = null }: ChristmasSpecialProps) {
  return (
    <section
      aria-labelledby="christmas-special-title"
      className="relative isolate overflow-hidden bg-xmas-wine bg-[radial-gradient(120%_90%_at_85%_0%,var(--color-xmas-wine)_0%,var(--color-xmas-wine-dark)_100%)] text-white"
    >
      <Snowfall flakes={44} seed={5} className="-z-10" />
      <PineBranches className="top-0" />
      <ChristmasLights className="top-0" />
      <PineBranches className="bottom-0 rotate-180" />

      <div className="mx-auto grid max-w-7xl items-center gap-6 px-5 py-14 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,28rem)] lg:gap-14 lg:py-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-xmas-gold/30 bg-xmas-gold/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] text-xmas-gold">
            <Sparkle className="size-3" />
            {CHRISTMAS_BANNER_TEXT.eyebrow}
          </p>
          <h2 id="christmas-special-title" className="mt-4 max-w-xl text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
            {CHRISTMAS_BANNER_TEXT.title}
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-7 text-white/80 sm:text-base">{CHRISTMAS_BANNER_TEXT.lead}</p>
          {summary && summary.total > 0 ? (
            <p className="mt-3 text-sm font-bold text-xmas-gold">
              {CHRISTMAS_BANNER_TEXT.voteCount(summary.total)}
              {summary.leaderName ? ` · ${CHRISTMAS_BANNER_TEXT.leading(summary.leaderName)}` : ""}
            </p>
          ) : null}
          <Link href={CHRISTMAS_HREF} className={cn(GOLD_BUTTON, "mt-7 w-full sm:w-auto")}>
            {CHRISTMAS_BANNER_TEXT.action}
            <ArrowRight aria-hidden="true" />
          </Link>
          {/* Secundario: ancho automático, a la izquierda y con texto más discreto para que el CTA dorado domine. */}
          <SnowToggle className="mt-3 text-white/80 sm:ml-3 sm:mt-7" />
        </div>

        {/* El abanico también lleva a la página; fuera del tabulador porque el botón ya es el enlace accesible. */}
        <Link href={CHRISTMAS_HREF} tabIndex={-1} aria-hidden="true" className="mx-auto block w-full max-w-sm lg:max-w-none">
          <PanettoneFan panettones={panettones} />
        </Link>
      </div>
    </section>
  );
}
