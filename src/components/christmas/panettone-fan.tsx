import Image from "next/image";
import { cn } from "@/components/lib/utils";
import type { PanettoneCardData } from "./panettone-card";

type PanettoneFanProps = {
  panettones: readonly PanettoneCardData[];
  /** Carga las fotos sin esperar (para el bloque que se ve primero en la página). */
  eager?: boolean;
  className?: string;
};

// Cada foto entra girada como una carta en abanico. Posiciones para los 5 panetones.
const FAN_POSITIONS = [
  "left-0 top-[17%] -rotate-[11deg] z-10",
  "left-[17%] top-[7%] -rotate-[5deg] z-20",
  "left-[34%] top-[3%] rotate-0 z-30",
  "left-[51%] top-[7%] rotate-[5deg] z-20",
  "left-[68%] top-[17%] rotate-[11deg] z-10",
] as const;

/** Las fotos de los panetones abiertas en abanico. Decorativo: los nombres ya están en la página. */
export function PanettoneFan({ panettones, eager = false, className }: PanettoneFanProps) {
  return (
    <div aria-hidden="true" className={cn("relative aspect-[5/3] w-full", className)}>
      {/* Brillo dorado detrás del abanico. */}
      <div className="absolute inset-x-[12%] inset-y-[10%] rounded-full bg-xmas-gold/20 blur-3xl" />
      {panettones.slice(0, FAN_POSITIONS.length).map((panettone, index) => (
        <div
          key={panettone.slug}
          className={cn(
            "absolute w-[32%] overflow-hidden rounded-2xl border-4 border-white bg-white shadow-gift",
            FAN_POSITIONS[index],
          )}
        >
          <div className="relative aspect-square">
            <Image
              src={panettone.photoUrl}
              alt=""
              fill
              loading={eager ? "eager" : undefined}
              sizes="(min-width: 1024px) 10rem, 34vw"
              className="object-contain p-1.5"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
