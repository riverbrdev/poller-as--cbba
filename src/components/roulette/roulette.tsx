"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, Dices, UtensilsCrossed } from "lucide-react";
import { PhotoImage } from "@/components/photo/photo-image";
import { cn } from "@/components/lib/utils";
import { CategoryIcon } from "@/components/navigation/category-icon";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { rankingHref, restaurantHref } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import type { ScoreDisplay } from "@/domain/rating/ranking";
import { FOOD_CATEGORIES, type FoodCategory } from "@/domain/restaurant/category";
import { rouletteCandidates, spinRoulette, type RouletteEntry, type RouletteMode } from "@/domain/restaurant/roulette";
import { ROULETTE_TEXT } from "./messages";
import { RouletteWheel, SPIN_MS, WHEEL_MAX_SEGMENTS } from "./roulette-wheel";
import { wheelSegments } from "./wheel-segments";

export type RouletteItem = RouletteEntry & {
  name: string;
  zone: string;
  photoUrl: string | null;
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

export function Roulette({ items }: { items: RouletteItem[] }) {
  const categories = FOOD_CATEGORIES.filter((category) => items.some((item) => item.category === category));
  const [filter, setFilter] = useState<Filter>("any");
  const [mode, setMode] = useState<RouletteMode>("any");
  const [segments, setSegments] = useState<RouletteItem[] | null>(null);
  const [rotation, setRotation] = useState(0);
  const [pending, setPending] = useState<Spin | null>(null);
  const [result, setResult] = useState<Spin | null>(null);
  const previous = useRef<string | null>(null);
  const actions = useRef<HTMLDivElement>(null);

  const candidates = rouletteCandidates(items, filter, mode);
  const shown = segments ?? wheelSegments(candidates, WHEEL_MAX_SEGMENTS);
  const noFavorites = mode === "safe" && candidates.length === 0;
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
    if (result) actions.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  const reset = () => {
    setSegments(null);
    setResult(null);
  };

  const spin = () => {
    if (spinning) return;
    const winner = spinRoulette(candidates, Math.random, previous.current);
    if (!winner) return;

    setResult(null);
    previous.current = winner.slug;
    // El ganador ya salió entre todos los candidatos: aquí solo se arma la rueda que lo muestra.
    const nextSegments = wheelSegments(shuffle(candidates), WHEEL_MAX_SEGMENTS, winner);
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
    <div className="grid gap-3 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-12 lg:gap-y-6">
      {categories.length > 1 ? (
        <fieldset disabled={spinning} className="min-w-0 lg:col-start-1 lg:row-start-1">
          <legend className="mb-2 text-sm font-extrabold">{ROULETTE_TEXT.filterLabel}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["any", ...categories] as const).map((option) => (
              <Option
                key={option}
                name="roulette-food"
                checked={filter === option}
                onSelect={() => {
                  setFilter(option);
                  reset();
                }}
                title={option === "any" ? ROULETTE_TEXT.anyFood : CATEGORY_TEXT[option].name}
                icon={option === "any" ? <Dices aria-hidden="true" className="size-4 shrink-0" /> : <CategoryIcon category={option} className="size-4 shrink-0" />}
              />
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="pt-2.5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
        <RouletteWheel
          segments={shown}
          rotation={rotation}
          spinning={spinning}
          label={ROULETTE_TEXT.wheelButton}
          hubText={ROULETTE_TEXT.spin}
          disabled={spinning || noFavorites}
          onSpin={spin}
        />
      </div>

      <p role="status" className="sr-only">{status}</p>

      <div ref={actions} className="grid scroll-mb-24 gap-3 lg:col-start-1 lg:row-start-2">
        {result ? <Result spin={result} /> : null}
        {noFavorites ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-white p-4">
            <p className="text-sm font-semibold text-ink">{ROULETTE_TEXT.noFavorites(filter)}</p>
            <Link
              href={rankingHref(filter === "any" ? (categories[0] ?? "chicken") : filter)}
              className="inline-flex min-h-11 items-center text-sm font-bold text-brand-ink underline underline-offset-4"
            >
              {ROULETTE_TEXT.rate}
            </Link>
          </div>
        ) : null}
        {/* aria-disabled y no disabled: el botón conserva el foco del teclado mientras gira. */}
        <button
          type="button"
          onClick={spin}
          aria-disabled={spinning || noFavorites}
          className={cn(
            buttonVariants({ variant: result ? "brand-outline" : "brand", size: "touch-lg" }),
            "min-h-14 w-full text-lg aria-disabled:opacity-60",
            spinning && "cursor-wait",
          )}
        >
          {spinning ? ROULETTE_TEXT.spinningButton : result ? ROULETTE_TEXT.again : ROULETTE_TEXT.spin}
        </button>
      </div>

      <fieldset disabled={spinning} className="mt-3 min-w-0 lg:col-start-1 lg:row-start-3 lg:mt-0">
        <legend className="mb-2 text-sm font-extrabold">{ROULETTE_TEXT.modeLabel}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["any", "safe"] as const).map((option) => (
            <Option
              key={option}
              name="roulette-mode"
              checked={mode === option}
              onSelect={() => {
                setMode(option);
                reset();
              }}
              title={option === "any" ? ROULETTE_TEXT.risk : ROULETTE_TEXT.safe}
              help={option === "any" ? ROULETTE_TEXT.riskHelp : ROULETTE_TEXT.safeHelp}
            />
          ))}
        </div>
      </fieldset>
    </div>
  );
}

type OptionProps = {
  name: string;
  checked: boolean;
  onSelect: () => void;
  title: string;
  help?: string;
  icon?: ReactNode;
};

/** Opción para elegir (radio nativo, con flechas del teclado): círculo a la vista para que no parezca un botón de acción. */
function Option({ name, checked, onSelect, title, help, icon }: OptionProps) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer gap-1 rounded-xl border-2 px-1.5 py-2 text-ink transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink has-disabled:cursor-default has-disabled:opacity-60",
        help ? "items-start" : "items-center",
        checked ? "border-brand-dark bg-brand-soft" : "border-line bg-white hover:border-line-strong",
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} aria-label={title} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          "grid size-4 shrink-0 place-items-center rounded-full border-2",
          help && "mt-0.5",
          checked ? "border-brand-dark bg-brand-dark text-white" : "border-ink-muted bg-white",
        )}
      >
        {checked ? <Check className="size-3" strokeWidth={4} /> : null}
      </span>
      {icon}
      <span className="min-w-0">
        <span className="block text-[0.8125rem] font-bold leading-5 sm:text-sm">{title}</span>
        {help ? <span className="block text-xs leading-4 text-ink-muted">{help}</span> : null}
      </span>
    </label>
  );
}

function Result({ spin: { winner, only } }: { spin: Spin }) {
  return (
    <article className="rounded-2xl border-2 border-brand bg-white p-3 shadow-card-hover motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 lg:col-start-1">
      <div className="flex items-center gap-3">
        <span className="relative grid aspect-square w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-photo-placeholder text-brand-ink">
          {winner.photoUrl ? (
            <PhotoImage src={winner.photoUrl} alt="" sizes="5rem" className="object-cover" />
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
              : ROULETTE_TEXT.unrated}
          </p>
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
