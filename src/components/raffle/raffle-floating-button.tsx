import Link from "next/link";
import { Drumstick } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { RAFFLE_TEXT } from "./messages";

type RaffleFloatingButtonProps = {
  href: string;
  /** "complete": ya participó pero falta confirmar; el texto invita a terminar. */
  variant?: "join" | "complete";
};

/**
 * Botón discreto del sorteo para la portada. Es un enlace de servidor: sin estado, sin temporizadores
 * y sin descarte, porque no tapa nada.
 *
 * Posición: en celular flota abajo a la derecha, justo encima de la barra de pestañas (4.5rem + safe-area,
 * z-40); por eso usa z-30, por debajo de la barra y de los diálogos (z-50). Desde md no hay barra y
 * queda a 1.5rem de la esquina.
 */
export function RaffleFloatingButton({ href, variant = "join" }: RaffleFloatingButtonProps) {
  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant: "brand", size: "touch" }),
        "fixed isolate right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom)+0.75rem)] z-30 min-w-11 rounded-full px-5 shadow-lg md:right-6 md:bottom-6",
        "transition-transform duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.97]",
        "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300",
      )}
    >
      <span aria-hidden="true" className="raffle-glow pointer-events-none absolute inset-0 -z-10 rounded-full text-brand" />
      <span aria-hidden="true" className="raffle-shine pointer-events-none absolute inset-0 overflow-hidden rounded-full" />
      {variant === "complete" ? (
        <span aria-hidden="true" className="absolute -top-1 -right-1 flex size-3.5">
          <span className="absolute inline-flex size-full rounded-full bg-xmas-gold opacity-75 status-ping" />
          <span className="relative inline-flex size-3.5 rounded-full bg-xmas-gold ring-2 ring-background" />
        </span>
      ) : null}
      <Drumstick aria-hidden="true" />
      {variant === "complete" ? (
        RAFFLE_TEXT.button.completeLabel
      ) : (
        <>
          {RAFFLE_TEXT.button.short}
          <span className="sr-only sm:not-sr-only">{RAFFLE_TEXT.button.longSuffix}</span>
        </>
      )}
    </Link>
  );
}
