"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, CircleCheckIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/components/lib/utils";
import { RAFFLE_TEXT } from "./messages";
import { RAFFLE_HOME_HREF } from "./notice-state";

const RETURN_DELAY_MS = 3500;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const getReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;

/**
 * Tras calificar, una barra se llena sola (CSS) y al terminar lleva al sorteo. Se puede cancelar
 * ("Quedarme aquí") y no corre con movimiento reducido. El destino es siempre la constante /sorteo.
 * Solo presentación y navegación.
 */
export function RaffleAutoReturn() {
  const router = useRouter();
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => true);
  const [cancelled, setCancelled] = useState(false);
  const [filling, setFilling] = useState(false);
  const active = !cancelled && !reducedMotion;
  const text = RAFFLE_TEXT.afterRating;

  useEffect(() => {
    if (!active) return;
    // Un frame después de montar, para que el ancho pase de 0 % a 100 % con transición.
    const frame = window.requestAnimationFrame(() => setFilling(true));
    const timer = window.setTimeout(() => router.push(RAFFLE_HOME_HREF), RETURN_DELAY_MS);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [active, router]);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border-2 border-brand-dark bg-brand-soft p-4 text-left">
      {/* Se anuncia una sola vez, sin cuenta atrás. */}
      <p className="sr-only" role="status" aria-live="polite">
        {active ? text.announce : cancelled ? text.stayed : ""}
      </p>
      <div className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-lg leading-snug font-bold text-brand-ink text-pretty">
          <CircleCheckIcon aria-hidden="true" className="size-6 shrink-0" />
          {text.done}
        </p>
        {active ? (
          <div className="flex flex-col gap-2">
            <p aria-hidden="true" className="text-sm font-semibold text-ink">{text.returning}</p>
            <div aria-hidden="true" className="h-3 w-full overflow-hidden rounded-full border border-line-strong bg-white">
              <div
                className="h-full w-full origin-left rounded-full bg-brand-dark"
                style={{
                  transform: filling ? "scaleX(1)" : "scaleX(0)",
                  transition: `transform ${RETURN_DELAY_MS}ms linear`,
                }}
              />
            </div>
          </div>
        ) : null}
      </div>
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
