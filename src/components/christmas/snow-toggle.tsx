"use client";

import { useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { SNOW_TOGGLE_TEXT } from "./messages";
import { resolveSnowMotion, SNOW_ATTRIBUTE, toggleSnowMotion, type SnowMotion } from "./snow-motion";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener("change", onChange);
  return () => {
    listeners.delete(onChange);
    media.removeEventListener("change", onChange);
  };
}

function getSnapshot(): SnowMotion {
  return resolveSnowMotion(
    document.documentElement.getAttribute(SNOW_ATTRIBUTE),
    window.matchMedia(REDUCED_MOTION_QUERY).matches,
  );
}

// El servidor no sabe si la persona pidió reducir movimiento: dibuja "corriendo" y el navegador lo corrige al hidratar.
const getServerSnapshot = (): SnowMotion => "playing";

function setSnowMotion(next: SnowMotion) {
  document.documentElement.setAttribute(SNOW_ATTRIBUTE, next);
  listeners.forEach((notify) => notify());
}

/**
 * Botón para pausar y reanudar las animaciones del especial, nieve y luces (WCAG 2.2.2). El estado vive
 * en <html data-snow>, así que controla todos los bloques animados y se conserva al navegar entre la portada y /especial-navidad.
 * Es un <button> nativo: funciona con Tab, Enter y Espacio, y mide al menos 44x44px para el pulgar.
 */
export function SnowToggle({ className }: { className?: string }) {
  const motion = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const playing = motion === "playing";
  const Icon = playing ? Pause : Play;

  return (
    <button
      type="button"
      onClick={() => setSnowMotion(toggleSnowMotion(motion))}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 text-sm font-bold whitespace-nowrap text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-white motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
    >
      <Icon aria-hidden="true" />
      {playing ? SNOW_TOGGLE_TEXT.pause : SNOW_TOGGLE_TEXT.resume}
    </button>
  );
}
