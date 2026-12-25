"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, UtensilsCrossed } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { CategoryIcon } from "@/components/navigation/category-icon";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { rankingHref, restaurantHref } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import type { RankingStatus, ScoreDisplay } from "@/domain/rating/ranking";
import { FOOD_CATEGORIES, type FoodCategory } from "@/domain/restaurant/category";
import { rouletteCandidates, spinRoulette, type RouletteEntry, type RouletteMode } from "@/domain/restaurant/roulette";
import { ROULETTE_TEXT } from "./messages";
import { RouletteWheel, SPIN_MS, WHEEL_MAX_SEGMENTS } from "./roulette-wheel";

export type RouletteItem = RouletteEntry & {
  name: string;
  zone: string;
  photoUrl: string | null;
  status: RankingStatus;
  display: ScoreDisplay | null;
};

type Filter = FoodCategory | "any";
type Spin = { winner: RouletteItem; only: boolean };

const EXTRA_TURNS = 5;

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other]!, copy[index]!];
  }
  return copy;
}

/** Los gajos a mostrar. El ganador ya salió entre todos los candidatos: aquí solo se asegura que se vea. */
function wheelSegments(candidates: RouletteItem[], winner: RouletteItem): RouletteItem[] {
  if (candidates.length <= WHEEL_MAX_SEGMENTS) return candidates;
  const others = shuffle(candidates.filter((item) => item.slug !== winner.slug)).slice(0, WHEEL_MAX_SEGMENTS - 1);
  return shuffle([winner, ...others]);
}

export function Roulette({ items }: { items: RouletteItem[] }) {
  const categories = FOOD_CATEGORIES.filter((category) => items.some((item) => item.category === category));
  const [filter, setFilter] = useState<Filter>("any");
  const [segments, setSegments] = useState<RouletteItem[] | null>(null);
  const [rotation, setRotation] = useState(0);
  const [pending, setPending] = useState<Spin | null>(null);
  const [result, setResult] = useState<Spin | null>(null);
  const [noFavorites, setNoFavorites] = useState(false);
  const previous = useRef<string | null>(null);
  const actions = useRef<HTMLDivElement>(null);

  const shown = segments ?? rouletteCandidates(items, filter, "any").slice(0, WHEEL_MAX_SEGMENTS);
  const spinning = pending !== null;

  // Se muestra el resultado cuando la rueda termina. Si la página se oculta a medio giro, el efecto vuelve a correr.
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => {
      setResult(pending);
      setPending(null);
    }, SPIN_MS + 100);
    return () => clearTimeout(timer);
  }, [pending]);

  useEffect(() => {
    if (result || noFavorites) actions.current?.scrollIntoView({ block: "nearest" });
  }, [result, noFavorites]);

  const chooseFilter = (next: Filter) => {
    setFilter(next);
    setSegments(null);
    setResult(null);
    setNoFavorites(false);
  };

  const spin = (mode: RouletteMode) => {
    const candidates = rouletteCandidates(items, filter, mode);
    const winner = spinRoulette(candidates, Math.random, previous.current);
    setResult(null);
    setNoFavorites(winner === null && mode === "safe");
    if (!winner) return;

    previous.current = winner.slug;
    const nextSegments = wheelSegments(candidates, winner);
    const step = 360 / nextSegments.length;
    const index = nextSegments.findIndex((item) => item.slug === winner.slug);
    // Grados para que el centro del gajo ganador quede bajo el puntero.
    const target = nextSegments.length === 1 ? 0 : (360 - (index + 0.5) * step) % 360;
    const delta = (((target - rotation) % 360) + 360) % 360;
    const only = candidates.length === 1;
    // Con un solo candidato no se finge un sorteo; con movimiento reducido se muestra directo.
    const instant = only || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setSegments(nextSegments);
    setRotation(rotation + delta + (instant ? 0 : EXTRA_TURNS * 360));
    if (instant) setResult({ winner, only });
    else setPending({ winner, only });
  };

  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line-strong bg-white p-8 text-center text-base text-ink-muted">
        {ROULETTE_TEXT.empty}
      </p>
    );
  }

  const status = spinning
    ? ROULETTE_TEXT.spinning
    : result
      ? `${ROULETTE_TEXT.winner} ${result.winner.name}, ${CATEGORY_TEXT[result.winner.category].one} en ${result.winner.zone}.${result.only ? ` ${ROULETTE_TEXT.only}` : ""}`
      : noFavorites
        ? ROULETTE_TEXT.noFavorites(filter)
        : "";

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:content-start lg:items-start lg:gap-x-12">
      {categories.length > 1 ? (
        <fieldset disabled={spinning} className="min-w-0 lg:col-start-1">
          <legend className="sr-only">{ROULETTE_TEXT.filterLabel}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
            {(["any", ...categories] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={filter === option}
                onClick={() => chooseFilter(option)}
                className={cn(
                  "flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-2 text-sm font-bold transition-colors disabled:opacity-60",
                  filter === option
                    ? "border-ink bg-ink text-white"
                    : "border-line-strong bg-white text-ink hover:border-brand-ink hover:text-brand-ink",
                )}
              >
                {option === "any" ? null : <CategoryIcon category={option} className="size-4 shrink-0" />}
                {option === "any" ? ROULETTE_TEXT.anyFood : CATEGORY_TEXT[option].name}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="py-2 lg:col-start-2 lg:row-span-4 lg:row-start-1">
        <RouletteWheel segments={shown} rotation={rotation} spinning={spinning} label={ROULETTE_TEXT.wheelLabel} />
      </div>

      <p role="status" className="sr-only">{status}</p>

      {result ? <Result spin={result} /> : null}
      {noFavorites ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-white p-4 lg:col-start-1">
          <p className="text-sm font-semibold text-ink">{ROULETTE_TEXT.noFavorites(filter)}</p>
          <Link
            href={rankingHref(filter === "any" ? (categories[0] ?? "chicken") : filter)}
            className="inline-flex min-h-11 items-center text-sm font-bold text-brand-ink underline underline-offset-4"
          >
            {ROULETTE_TEXT.rate}
          </Link>
        </div>
      ) : null}

      <div ref={actions} className="scroll-mb-24 lg:col-start-1">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => spin("any")}
            disabled={spinning}
            className={cn(buttonVariants({ variant: result ? "brand-outline" : "brand", size: "touch-lg" }), "disabled:cursor-wait")}
          >
            {ROULETTE_TEXT.risk}
          </button>
          <button
            type="button"
            onClick={() => spin("safe")}
            disabled={spinning}
            className={cn(buttonVariants({ variant: "brand-outline", size: "touch-lg" }), "disabled:cursor-wait")}
          >
            {ROULETTE_TEXT.safe}
          </button>
        </div>
        <p className="mt-2.5 text-center text-xs leading-5 text-ink-muted">{ROULETTE_TEXT.help}</p>
      </div>
    </div>
  );
}

function Result({ spin: { winner, only } }: { spin: Spin }) {
  return (
    <article className="rounded-2xl border-2 border-brand bg-white p-3 shadow-card-hover motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 lg:col-start-1">
      <div className="flex items-center gap-3">
        <span className="relative grid aspect-square w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-photo-placeholder text-brand-ink">
          {winner.photoUrl ? (
            <Image src={winner.photoUrl} alt="" fill sizes="5rem" className="object-cover" />
          ) : (
            <UtensilsCrossed aria-hidden="true" className="size-8" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-widest text-brand-ink">{ROULETTE_TEXT.winner}</p>
          <h2 className="text-xl font-extrabold leading-tight break-words">{winner.name}</h2>
          <p className="text-sm text-ink-muted">
            {CATEGORY_TEXT[winner.category].name} · {winner.zone}
          </p>
          <p className="text-sm font-bold text-ink">
            {winner.display
              ? ROULETTE_TEXT.score(winner.display.text, winner.display.label, winner.ratingCount)
              : winner.status === "new"
                ? ROULETTE_TEXT.fresh(winner.ratingCount)
                : ROULETTE_TEXT.unrated}
          </p>
          {winner.status === "voting" ? <p className="text-sm font-semibold text-ink-muted">{ROULETTE_TEXT.toTop}</p> : null}
        </div>
      </div>
      {only ? <p className="mt-2 text-sm font-semibold text-ink-muted">{ROULETTE_TEXT.only}</p> : null}
      <Link href={restaurantHref(winner)} className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "mt-3 w-full")}>
        {ROULETTE_TEXT.see}
        <ArrowRight aria-hidden="true" />
      </Link>
    </article>
  );
}
