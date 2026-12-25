import { Dices } from "lucide-react";
import { cn } from "@/components/lib/utils";

/** Cuántos gajos entran con el nombre legible en un celular. */
export const WHEEL_MAX_SEGMENTS = 12;
export const SPIN_MS = 4000;

const RADIUS = 92;
const LABEL_MAX = 13;

const point = (degrees: number, radius = RADIUS) => {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return `${(radius * Math.cos(radians)).toFixed(3)} ${(radius * Math.sin(radians)).toFixed(3)}`;
};

const shorten = (name: string) => (name.length > LABEL_MAX ? `${name.slice(0, LABEL_MAX - 1).trimEnd()}…` : name);

/** Colores alternados del tema; con cantidad impar, el último va oscuro para no repetir con el primero. */
function tone(index: number, total: number) {
  if (total % 2 === 1 && index === total - 1) return { slice: "fill-ink", label: "fill-white" };
  return index % 2 === 0
    ? { slice: "fill-brand-dark", label: "fill-white" }
    : { slice: "fill-brand-soft", label: "fill-brand-ink" };
}

type RouletteWheelProps = {
  segments: { slug: string; name: string }[];
  /** Grados acumulados: cada giro suma vueltas. El puntero está arriba. */
  rotation: number;
  spinning: boolean;
  label: string;
};

export function RouletteWheel({ segments, rotation, spinning, label }: RouletteWheelProps) {
  const step = segments.length > 0 ? 360 / segments.length : 360;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(18.5rem,100%)] lg:max-w-[30rem]" role="img" aria-label={label}>
      {/* El recorte evita que las esquinas del cuadrado que gira ensanchen la página. El puntero queda fuera. */}
      <div className="size-full overflow-hidden rounded-full shadow-card-hover">
        <div
          className="size-full ease-[cubic-bezier(0.12,0.8,0.16,1)] motion-reduce:transition-none"
          style={{
            transform: `rotate(${rotation}deg)`,
            transitionProperty: spinning ? "transform" : "none",
            transitionDuration: `${SPIN_MS}ms`,
          }}
        >
          <svg viewBox="-100 -100 200 200" className="size-full" aria-hidden="true">
            <circle r="100" className="fill-ink" />
            {segments.length < 2 ? (
              <circle r={RADIUS} className={segments.length === 1 ? "fill-brand-dark" : "fill-brand-soft"} />
            ) : (
              segments.map((segment, index) => (
                <path
                  key={segment.slug}
                  d={`M0 0 L${point(index * step)} A${RADIUS} ${RADIUS} 0 0 1 ${point((index + 1) * step)} Z`}
                  className={cn(tone(index, segments.length).slice, "stroke-white [stroke-width:0.8]")}
                />
              ))
            )}
            {segments.map((segment, index) => (
              <text
                key={segment.slug}
                x={segments.length === 1 ? 0 : RADIUS - 13}
                y={segments.length === 1 ? -55 : 0}
                transform={segments.length === 1 ? undefined : `rotate(${(index + 0.5) * step - 90})`}
                textAnchor={segments.length === 1 ? "middle" : "end"}
                dominantBaseline="central"
                className={cn(
                  "text-[7.5px] font-extrabold",
                  segments.length === 1 ? "fill-white" : tone(index, segments.length).label,
                )}
              >
                {shorten(segment.name)}
              </text>
            ))}
            {/* Foquitos del aro. */}
            {Array.from({ length: 24 }, (_, index) => {
              const [x, y] = point(index * 15, 96).split(" ");
              return <circle key={index} cx={x} cy={y} r="1.6" className={index % 2 === 0 ? "fill-white" : "fill-brand"} />;
            })}
          </svg>
        </div>
      </div>
      <span aria-hidden="true" className="absolute left-1/2 top-1/2 grid size-[18%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-ink bg-white text-brand-ink shadow-card">
        <Dices className="size-1/2" />
      </span>
      <svg aria-hidden="true" viewBox="0 0 40 44" className="absolute -top-3 left-1/2 w-9 -translate-x-1/2 drop-shadow-md lg:w-12">
        <path d="M4 4 H36 L20 40 Z" strokeWidth="4" strokeLinejoin="round" className="fill-brand stroke-white" />
      </svg>
    </div>
  );
}
