import { cn } from "@/components/lib/utils";

/** Montoncito de nieve que cierra un bloque guinda y lo une con el fondo crema de abajo. */
export function SnowDrift({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full sm:h-16", className)}
    >
      <path
        d="M0 62C96 38 168 30 262 46C360 63 420 78 530 66C650 53 700 22 820 26C950 30 1010 70 1130 68C1240 66 1330 36 1440 44V90H0Z"
        className="fill-xmas-snow"
        opacity={0.55}
      />
      <path
        d="M0 74C120 60 210 58 320 70C430 82 520 90 640 80C760 70 830 50 950 54C1080 58 1150 84 1270 82C1350 81 1400 74 1440 70V90H0Z"
        className="fill-cream"
      />
    </svg>
  );
}

/** Ramas de pino con bolitas en el borde de arriba o de abajo de un bloque (rotate-180 para abajo). */
export function PineBranches({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 h-16 opacity-90 sm:h-20", className)}>
      <svg viewBox="0 0 1200 100" preserveAspectRatio="none" className="h-full w-full">
        <g className="stroke-xmas-pine" strokeWidth="8" strokeLinecap="round" fill="none">
          <path d="M0 14C90 54 130 50 208 20C270-4 328 8 390 39C450 69 505 67 566 29" />
          <path d="M1200 14C1110 54 1070 50 992 20C930-4 872 8 810 39C750 69 695 67 634 29" />
        </g>
        <path
          d="M35 24L72 4M70 39L111 16M145 43L174 17M1165 24L1128 4M1130 39L1089 16M1055 43L1026 17"
          className="stroke-xmas-pine-light"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <g className="fill-xmas-gold">
          <circle cx="72" cy="24" r="6" />
          <circle cx="111" cy="34" r="5" />
          <circle cx="1128" cy="24" r="6" />
          <circle cx="1089" cy="34" r="5" />
        </g>
        <g className="fill-xmas-berry">
          <circle cx="174" cy="31" r="6" />
          <circle cx="1026" cy="31" r="6" />
        </g>
      </svg>
    </div>
  );
}

/** Estrellita de cuatro puntas para salpicar los títulos. */
export function Sparkle({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={cn("fill-current", className)}>
      <path d="M12 0C12.9 6.6 17.4 11.1 24 12C17.4 12.9 12.9 17.4 12 24C11.1 17.4 6.6 12.9 0 12C6.6 11.1 11.1 6.6 12 0Z" />
    </svg>
  );
}
