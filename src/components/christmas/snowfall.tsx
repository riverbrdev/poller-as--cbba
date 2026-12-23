import type { CSSProperties } from "react";
import { cn } from "@/components/lib/utils";

type SnowfallProps = {
  /** Cuántos copos dibujar. En celular se muestra solo la mitad para no cargar la pantalla. */
  flakes?: number;
  /** Semilla de la nieve: dos bloques con distinta semilla no caen igual. */
  seed?: number;
  className?: string;
};

/** Capa del copo: lejos (chico, borroso, lento), medio o cerca (cristal de seis puntas que gira). */
type Layer = "far" | "mid" | "near";

type Flake = {
  layer: Layer;
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  sway: number;
  spin: number;
  rest: number;
  opacity: number;
};

const LAYER_CLASS: Record<Layer, string> = {
  far: "snow-far",
  mid: "snow-mid",
  near: "snow-near",
};

/**
 * Nieve decorativa solo con CSS (las animaciones viven en globals.css, clase `snow-flake`).
 * Tres capas dan profundidad: los copos lejanos caen despacio y borrosos, los cercanos son
 * cristales que giran. Aparece suave arriba y se desvanece abajo (máscara del contenedor).
 * No captura clics, no la leen los lectores de pantalla y con "reducir movimiento" queda quieta.
 * Los valores salen de una semilla fija: el servidor y el navegador dibujan lo mismo.
 */
export function Snowfall({ flakes = 24, seed = 7, className }: SnowfallProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_88%,transparent)]",
        className,
      )}
    >
      {buildFlakes(flakes, seed).map((flake, index) => (
        <span
          key={index}
          className={cn("snow-flake", LAYER_CLASS[flake.layer], index % 2 === 1 && "hidden sm:block")}
          style={flakeStyle(flake)}
        >
          {flake.layer === "near" ? <Crystal size={flake.size} opacity={flake.opacity} /> : (
            <span className="snow-dot" style={{ width: flake.size, height: flake.size, opacity: flake.opacity }} />
          )}
        </span>
      ))}
    </div>
  );
}

/** Copo de seis puntas: tres ejes con ramitas en los extremos. */
function Crystal({ size, opacity }: { size: number; opacity: number }) {
  return (
    <span className="snow-sway" style={{ opacity }}>
      <svg viewBox="0 0 24 24" width={size} height={size} className="snow-crystal" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
        {[0, 60, 120].map((angle) => (
          <g key={angle} transform={`rotate(${angle} 12 12)`}>
            <path d="M12 1.5V22.5" />
            <path d="M9 4L12 6.5L15 4M9 20L12 17.5L15 20" />
          </g>
        ))}
      </svg>
    </span>
  );
}

function flakeStyle(flake: Flake): CSSProperties {
  return {
    left: `${flake.left}%`,
    "--snow-duration": `${flake.duration}s`,
    // Retraso negativo: al cargar, la nieve ya está cayendo en vez de empezar todos arriba.
    "--snow-delay": `-${flake.delay}s`,
    "--snow-drift": `${flake.drift}px`,
    "--snow-sway": `${flake.sway}s`,
    "--snow-spin": `${flake.spin}s`,
    "--snow-rest": `${flake.rest}%`,
  } as CSSProperties;
}

function buildFlakes(count: number, seed: number): Flake[] {
  const random = seededRandom(seed);
  return Array.from({ length: count }, () => {
    const depth = random(); // 0 = lejos, 1 = cerca.
    const layer: Layer = depth < 0.4 ? "far" : depth < 0.82 ? "mid" : "near";
    const duration = round(layer === "far" ? 16 + random() * 6 : layer === "mid" ? 10 + random() * 4 : 7 + random() * 3);
    return {
      layer,
      left: round(random() * 100),
      size: round(layer === "far" ? 2 + random() * 1.5 : layer === "mid" ? 3.5 + random() * 2.5 : 11 + random() * 6),
      duration,
      delay: round(random() * duration),
      drift: round((random() - 0.5) * (layer === "near" ? 70 : 40)),
      sway: round(3 + random() * 3),
      spin: round(8 + random() * 8),
      rest: round(5 + random() * 90),
      opacity: round(layer === "far" ? 0.4 + random() * 0.2 : layer === "mid" ? 0.65 + random() * 0.25 : 0.8 + random() * 0.2),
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
