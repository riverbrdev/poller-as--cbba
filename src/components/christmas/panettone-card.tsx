import Image from "next/image";
import { Clock } from "lucide-react";
import { CHRISTMAS_PAGE_TEXT } from "./messages";

/** Lo que la tarjeta necesita de un panetón. Por ahora son datos fijos (sin base de datos). */
export type PanettoneCardData = {
  slug: string;
  name: string;
  /** Sabor o relleno principal, en pocas palabras. */
  flavor: string;
  photoUrl: string;
};

type PanettoneCardProps = {
  panettone: PanettoneCardData;
  /** Puesto en la lista (1, 2, 3…): se muestra como etiqueta de regalo. */
  number: number;
};

/**
 * Tarjeta de un panetón del Especial Navidad.
 * Celular: dos por fila, foto cuadrada arriba y el botón a lo ancho al alcance del pulgar.
 * El botón de votar se ve pero está deshabilitado hasta que exista la votación.
 */
export function PanettoneCard({ panettone, number }: PanettoneCardProps) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-card transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-square bg-[radial-gradient(circle_at_50%_60%,var(--color-xmas-gold-soft)_0%,white_68%)]">
        <Image
          src={panettone.photoUrl}
          alt={CHRISTMAS_PAGE_TEXT.photoAlt(panettone.name)}
          fill
          sizes="(min-width: 1024px) 18rem, (min-width: 640px) 40vw, 46vw"
          className="object-contain p-3 mix-blend-multiply transition-[scale,rotate] duration-500 group-hover:scale-[1.04] group-hover:-rotate-2 motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-hover:rotate-0 sm:p-5"
        />
        <GiftTag number={number} />
      </div>

      <div className="flex flex-1 flex-col gap-1 border-t border-line px-3 pb-3 pt-3 sm:px-5 sm:pb-5 sm:pt-4">
        <h3 className="text-base font-extrabold leading-tight tracking-tight sm:text-xl">{panettone.name}</h3>
        <p className="text-[13px] leading-5 text-ink-muted sm:text-sm">{panettone.flavor}</p>
        <button
          type="button"
          disabled
          aria-label={CHRISTMAS_PAGE_TEXT.voteSoonLabel(panettone.name)}
          className="mt-auto inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-xmas-wine/30 bg-xmas-wine/5 px-2 text-[13px] font-bold text-xmas-wine disabled:cursor-not-allowed sm:mt-4 sm:text-sm"
        >
          <Clock aria-hidden="true" className="size-4 shrink-0" />
          {CHRISTMAS_PAGE_TEXT.voteSoon}
        </button>
      </div>
    </article>
  );
}

/** Etiqueta de regalo con el número: un cartelito guinda con hilo dorado. */
function GiftTag({ number }: { number: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute left-2.5 top-2.5 inline-flex h-8 items-center gap-1.5 rounded-full bg-xmas-wine pl-1.5 pr-2.5 text-xs font-extrabold tabular-nums text-xmas-gold shadow-soft sm:left-4 sm:top-4 sm:h-9 sm:text-sm"
    >
      <span className="size-2.5 rounded-full border-2 border-xmas-gold" />
      {String(number).padStart(2, "0")}
    </span>
  );
}
