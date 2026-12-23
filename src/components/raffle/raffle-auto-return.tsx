"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/components/lib/utils";
import { RAFFLE_TEXT } from "./messages";
import { RAFFLE_HOME_HREF } from "./notice-state";

const START_SECONDS = 4;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const getReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;

/**
 * Tras calificar, devuelve solo al sorteo en unos segundos. Se puede cancelar ("Quedarme aquí") y no corre con
 * movimiento reducido. El destino es siempre la constante /sorteo. Solo presentación y navegación.
 */
export function RaffleAutoReturn() {
  const router = useRouter();
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => true);
  const [seconds, setSeconds] = useState(START_SECONDS);
  const [cancelled, setCancelled] = useState(false);
  const active = !cancelled && !reducedMotion;
  const text = RAFFLE_TEXT.afterRating;

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setSeconds((current) => Math.max(current - 1, 0)), 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  useEffect(() => {
    if (active && seconds === 0) router.push(RAFFLE_HOME_HREF);
  }, [active, seconds, router]);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-brand-dark/30 bg-brand-soft p-4 text-left">
      {/* Se anuncia al inicio y al llegar, no cada segundo. */}
      <p className="sr-only" aria-live="polite">
        {active ? (seconds === 0 ? text.arriving : text.announce) : cancelled ? text.stayed : ""}
      </p>
      {active ? (
        <p aria-hidden="true" className="text-base leading-snug font-semibold text-brand-ink text-pretty tabular-nums">
          {text.done} {text.countdown} {Array.from({ length: seconds }, (_, i) => seconds - i).join("…")}
          {seconds > 0 ? "…" : ""}
        </p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => router.push(RAFFLE_HOME_HREF)}
          className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "w-full sm:flex-1")}
        >
          {text.goNow}
          <ArrowRightIcon aria-hidden="true" />
        </button>
        {active ? (
          <button
            type="button"
            onClick={() => setCancelled(true)}
            className={cn(buttonVariants({ variant: "brand-outline", size: "touch-lg" }), "w-full sm:flex-1")}
          >
            {text.stay}
          </button>
        ) : null}
      </div>
    </div>
  );
}
