import type { CSSProperties } from "react";
import { cn } from "@/components/lib/utils";

// Medidas del dibujo de la guirnalda (unidades del viewBox). El SVG se estira a lo ancho,
// y los foquitos se ubican en porcentaje sobre la misma curva, así siempre cuelgan del cable.
const VIEW_WIDTH = 1200;
const VIEW_HEIGHT = 64;
const WIRE_TOP = 4;
const WIRE_SAG = 9;
const BULBS_PER_SWOOP = 4;

const BULB_COLORS = ["gold", "red", "green", "blue"] as const;
type BulbColor = (typeof BULB_COLORS)[number];

type Bulb = { left: number; top: number; tilt: number; color: BulbColor; delay: number };

type ChristmasLightsProps = { className?: string };

/**
 * Guirnalda de luces que cuelga del borde de arriba de un bloque.
 * En celular tiene menos curvas y menos foquitos. Las luces titilan en cadena (globals.css,
 * clase `xmas-bulb`); con "reducir movimiento" quedan encendidas y quietas, y el botón de pausa
 * (SnowToggle) las detiene igual que a la nieve. Decorativa.
 */
export function ChristmasLights({ className }: ChristmasLightsProps) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 h-12 sm:h-20", className)}>
      <LightString swoops={3} className="sm:hidden" />
      <LightString swoops={5} className="hidden sm:block" />
    </div>
  );
}

function LightString({ swoops, className }: { swoops: number; className: string }) {
  return (
    <div className={cn("absolute inset-0", className)}>
      <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d={wirePath(swoops)} fill="none" className="stroke-xmas-wire" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
      </svg>
      {buildBulbs(swoops).map((bulb, index) => (
        <span key={index} className="xmas-bulb-holder" style={bulbStyle(bulb)}>
          <span className="xmas-bulb-cap" />
          <span className={cn("xmas-bulb", `xmas-bulb-${bulb.color}`)} />
        </span>
      ))}
    </div>
  );
}

/** Cada curva es una Bézier cuadrática con el punto de control al medio: cuelga como un cable. */
function wirePath(swoops: number): string {
  const width = VIEW_WIDTH / swoops;
  const curves = Array.from({ length: swoops }, (_, swoop) => {
    const end = (swoop + 1) * width;
    return `Q${end - width / 2} ${WIRE_TOP + 2 * WIRE_SAG * 2} ${end} ${WIRE_TOP}`;
  });
  return `M0 ${WIRE_TOP}${curves.join("")}`;
}

/** Puntos de la curva donde va cada foquito: y(t) = arriba + 4·caída·2·t·(1−t). */
function buildBulbs(swoops: number): Bulb[] {
  const width = VIEW_WIDTH / swoops;
  return Array.from({ length: swoops * BULBS_PER_SWOOP }, (_, index) => {
    const swoop = Math.floor(index / BULBS_PER_SWOOP);
    const t = ((index % BULBS_PER_SWOOP) + 0.5) / BULBS_PER_SWOOP;
    const x = swoop * width + t * width;
    const y = WIRE_TOP + 8 * WIRE_SAG * t * (1 - t);
    return {
      left: (x / VIEW_WIDTH) * 100,
      top: (y / VIEW_HEIGHT) * 100,
      // Inclinación hacia afuera de la curva: en la mitad izquierda la punta cae a la izquierda y en la
      // derecha a la derecha, como un foco colgado del cable. Derecho en el fondo (t = 0.5).
      tilt: Math.round((1 - 2 * t) * 16),
      color: BULB_COLORS[index % BULB_COLORS.length] ?? "gold",
      // Retraso en cadena: la luz recorre la guirnalda.
      delay: (index % 6) * 0.5,
    };
  });
}

function bulbStyle(bulb: Bulb): CSSProperties {
  return {
    left: `${bulb.left}%`,
    top: `${bulb.top}%`,
    rotate: `${bulb.tilt}deg`,
    "--bulb-delay": `${bulb.delay}s`,
  } as CSSProperties;
}
