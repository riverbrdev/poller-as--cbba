import { cn } from "@/components/lib/utils";
import { CategoryIcon } from "@/components/navigation/category-icon";
import type { FoodCategory } from "@/domain/restaurant/category";

/** Cuántos gajos entran con el nombre legible en un celular. */
export const WHEEL_MAX_SEGMENTS = 12;
export const SPIN_MS = 4000;

const RADIUS = 92;
const LABEL_MAX = 10;

const point = (degrees: number, radius = RADIUS) => {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return `${(radius * Math.cos(radians)).toFixed(3)} ${(radius * Math.sin(radians)).toFixed(3)}`;
};

const shorten = (name: string) => (name.length > LABEL_MAX ? `${name.slice(0, LABEL_MAX - 1).trimEnd()}…` : name);

const DARK = { slice: "fill-brand-dark", label: "fill-white", icon: "text-white" };
const LIGHT = { slice: "fill-brand-soft", label: "fill-brand-ink", icon: "text-brand-ink" };
const INK = { slice: "fill-ink", label: "fill-white", icon: "text-white" };
const CATEGORY_TONE: Record<FoodCategory, typeof DARK> = { chicken: DARK, burger: INK, pizza: LIGHT };

/**
 * Con varias comidas cada una tiene su color; con una sola se alternan (con cantidad impar, el último
 * va oscuro para no repetir con el primero). El ícono del gajo dice la comida además del color.
 */
function tone(segments: { category: FoodCategory }[], index: number) {
  const segment = segments[index]!;
  if (segments.some((other) => other.category !== segments[0]!.category)) return CATEGORY_TONE[segment.category];
  if (segments.length % 2 === 1 && index === segments.length - 1 && index > 0) return INK;
  return index % 2 === 0 ? DARK : LIGHT;
}

type RouletteWheelProps = {
  segments: { slug: string; name: string; category: FoodCategory }[];
  /** Grados acumulados: cada giro suma vueltas. El puntero está arriba. */
  rotation: number;
  spinning: boolean;
  /** Nombre accesible del botón. */
  label: string;
  /** Texto del centro. */
  hubText: string;
  disabled: boolean;
  onSpin: () => void;
};

export function RouletteWheel({ segments, rotation, spinning, label, hubText, disabled, onSpin }: RouletteWheelProps) {
  const step = segments.length > 0 ? 360 / segments.length : 360;

  return (
    <button
      type="button"
      onClick={onSpin}
      aria-label={label}
      aria-disabled={disabled}
      className="group relative mx-auto block aspect-square w-full max-w-[min(18.5rem,100%,38svh)] cursor-pointer rounded-full focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ink aria-disabled:cursor-default lg:max-w-[30rem]"
    >
      {/* El recorte evita que las esquinas del cuadrado que gira ensanchen la página. El puntero queda fuera. */}
      <span className="block size-full overflow-hidden rounded-full shadow-card-hover">
        <span
          className="block size-full ease-[cubic-bezier(0.12,0.8,0.16,1)] motion-reduce:transition-none"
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
                  data-slice={segment.category}
                  d={`M0 0 L${point(index * step)} A${RADIUS} ${RADIUS} 0 0 1 ${point((index + 1) * step)} Z`}
                  className={cn(tone(segments, index).slice, "stroke-white [stroke-width:0.8]")}
                />
              ))
            )}
            {segments.map((segment, index) => (
              <text
                key={segment.slug}
                x={segments.length === 1 ? 0 : RADIUS - 19}
                y={segments.length === 1 ? -55 : 0}
                transform={segments.length === 1 ? undefined : `rotate(${(index + 0.5) * step - 90})`}
                textAnchor={segments.length === 1 ? "middle" : "end"}
                dominantBaseline="central"
                className={cn(
                  "text-[7px] font-extrabold",
                  segments.length === 1 ? "fill-white" : tone(segments, index).label,
                )}
              >
                {shorten(segment.name)}
              </text>
            ))}
            {segments.map((segment, index) => (
              <g
                key={segment.slug}
                transform={segments.length === 1 ? "translate(0 55)" : `rotate(${(index + 0.5) * step - 90}) translate(${RADIUS - 10} 0) rotate(90)`}
                className={segments.length === 1 ? "text-white" : tone(segments, index).icon}
              >
                <svg x="-6" y="-6" width="12" height="12" viewBox="0 0 24 24">
                  <CategoryIcon category={segment.category} className="size-6" />
                </svg>
              </g>
            ))}
            {/* Foquitos del aro. */}
            {Array.from({ length: 24 }, (_, index) => {
              const [x, y] = point(index * 15, 96).split(" ");
              return <circle key={index} cx={x} cy={y} r="1.6" className={index % 2 === 0 ? "fill-white" : "fill-brand"} />;
            })}
          </svg>
        </span>
      </span>
      <span aria-hidden="true" className="absolute left-1/2 top-1/2 grid size-[26%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-ink bg-white text-base font-extrabold uppercase tracking-wide text-brand-ink shadow-card transition-transform group-aria-disabled:text-ink-muted group-hover:not-group-aria-disabled:scale-105 group-active:not-group-aria-disabled:scale-95 motion-reduce:transition-none lg:text-2xl">
        {hubText}
      </span>
      <svg aria-hidden="true" viewBox="0 0 40 44" className="absolute -top-3 left-1/2 w-9 -translate-x-1/2 drop-shadow-md lg:w-12">
        <path d="M4 4 H36 L20 40 Z" strokeWidth="4" strokeLinejoin="round" className="fill-brand stroke-white" />
      </svg>
    </button>
  );
}
