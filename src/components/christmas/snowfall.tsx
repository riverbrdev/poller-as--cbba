import type { CSSProperties } from "react";
import { cn } from "@/components/lib/utils";

type SnowfallProps = {
  /** Cuántos copos dibujar. En celular se muestra solo la mitad para no cargar la pantalla. */
  flakes?: number;
  /** Semilla de la nieve: dos bloques con distinta semilla no caen igual. */
  seed?: number;
  className?: string;
};

type Flake = { left: number; size: number; duration: number; delay: number; drift: number; sway: number; rest: number; opacity: number };

/**
 * Nieve decorativa solo con CSS (las animaciones viven en globals.css, clase `snow-flake`).
 * No captura clics (pointer-events-none), no la leen los lectores de pantalla y con
 * "reducir movimiento" los copos quedan quietos. Los valores salen de una semilla fija,
 * así el servidor y el navegador dibujan lo mismo (sin errores de hidratación).
 */
export function Snowfall({ flakes = 24, seed = 7, className }: SnowfallProps) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {buildFlakes(flakes, seed).map((flake, index) => (
        <span
          key={index}
          className={cn("snow-flake", index % 2 === 1 && "hidden sm:block")}
          style={flakeStyle(flake)}
        >
          <span style={{ width: flake.size, height: flake.size, opacity: flake.opacity }} />
        </span>
      ))}
    </div>
  );
}

function flakeStyle(flake: Flake): CSSProperties {
  return {
    left: `${flake.left}%`,
    width: flake.size,
    "--snow-duration": `${flake.duration}s`,
    // Retraso negativo: al cargar, la nieve ya está cayendo en vez de empezar todos arriba.
    "--snow-delay": `-${flake.delay}s`,
    "--snow-drift": `${flake.drift}px`,
    "--snow-sway": `${flake.sway}s`,
    "--snow-rest": `${flake.rest}%`,
  } as CSSProperties;
}

function buildFlakes(count: number, seed: number): Flake[] {
  const random = seededRandom(seed);
  return Array.from({ length: count }, () => {
    const depth = random(); // 0 = lejos (chico, lento, tenue), 1 = cerca.
    const duration = round(14 - depth * 6 + random() * 3);
    return {
      left: round(random() * 100),
      size: round(2 + depth * 4),
      duration,
      delay: round(random() * duration),
      drift: round((random() - 0.5) * 36),
      sway: round(3 + random() * 3),
      rest: round(5 + random() * 90),
      opacity: round(0.45 + depth * 0.5),
    };
  });
}

/** Generador congruencial: números "al azar" pero siempre los mismos para la misma semilla. */
function seededRandom(seed: number) {
  let state = seed % 2147483647 || 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}
