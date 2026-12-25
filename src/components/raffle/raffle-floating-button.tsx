import Link from "next/link";
import { Drumstick } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { RAFFLE_TEXT } from "./messages";

/**
 * Botón discreto del sorteo para la portada. Es un enlace de servidor: sin estado, sin temporizadores
 * y sin descarte, porque no tapa nada.
 *
 * Posición: en celular va fijo en el hueco derecho del header (que ahí solo tiene el logo), así no tapa
 * ningún control; `raffle-entry` hace que ese header no se esconda al bajar (globals.css). Va en z-[41],
 * sobre el header (z-40) y bajo los diálogos (z-50). Desde md flota a 1.5rem de la esquina de abajo.
 */
export function RaffleFloatingButton() {
  return (
    <Link
      href="/sorteo"
      className={cn(
        buttonVariants({ variant: "brand", size: "touch" }),
        "raffle-entry fixed isolate top-2 right-4 z-[41] h-auto min-h-12 min-w-11 gap-2.5 rounded-full border-2 border-white py-1.5 pr-5 pl-2 shadow-[0_10px_24px_-6px_rgb(0_0_0/0.45)] sm:top-3 md:top-auto md:right-6 md:bottom-6 md:z-30",
        "transition-transform duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.97]",
        "motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300",
      )}
    >
      <span aria-hidden="true" className="raffle-glow pointer-events-none absolute inset-0 -z-10 rounded-full text-brand" />
      <span aria-hidden="true" className="raffle-ring pointer-events-none absolute inset-0 -z-10 rounded-full text-brand" />
      <span aria-hidden="true" className="raffle-shine pointer-events-none absolute inset-0 overflow-hidden rounded-full" />
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-brand">
        <Drumstick className="size-[18px]" />
      </span>
      <span className="flex flex-col items-start text-left leading-tight">
        <span className="text-base font-extrabold">{RAFFLE_TEXT.button.short}</span>
        <span className="text-xs font-semibold text-white/90">{RAFFLE_TEXT.button.longSuffix.trim()}</span>
      </span>
    </Link>
  );
}
