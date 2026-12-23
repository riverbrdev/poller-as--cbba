import Image from "next/image";
import Link from "next/link";
import { Check, Crown, Heart, Lock } from "lucide-react";
import { cn } from "@/components/lib/utils";
import type { PanettoneSlug } from "@/domain/panettone/choices";
import { CHRISTMAS_PAGE_TEXT } from "./messages";

/** Lo que la tarjeta necesita de un panetón (datos fijos, igual que las fotos en public/panetones/). */
export type PanettoneCardData = {
  slug: PanettoneSlug;
  name: string;
  /** Sabor o relleno principal, en pocas palabras. */
  flavor: string;
  photoUrl: string;
};

export type PanettoneVoteAccess = "open" | "login" | "username";

/** Estado de un panetón en la votación, ya resuelto en el servidor. */
export type PanettoneVoteCard = {
  panettone: PanettoneCardData;
  votes: number;
  percentage: number;
  /** Puesto por votos (1 = más votos). Sin votos conserva el orden del catálogo. */
  rank: number;
  isLeader: boolean;
  isMyChoice: boolean;
  hasVotedElsewhere: boolean;
  access: PanettoneVoteAccess;
  loginHref: string;
  usernameHref: string;
};

type PanettoneCardProps = {
  card: PanettoneVoteCard;
  /** Acción de voto del grid; ausente en usos solo de lectura. */
  formAction?: (formData: FormData) => void;
  pending?: boolean;
  /** Carga la foto sin esperar (primera fila visible al abrir la página). */
  eagerImage?: boolean;
};

/**
 * Tarjeta de un panetón del Especial Navidad.
 * Celular: dos por fila, foto cuadrada arriba, conteo y botón a lo ancho al alcance del pulgar.
 */
export function PanettoneCard({ card, formAction, pending = false, eagerImage = false }: PanettoneCardProps) {
  const {
    panettone,
    votes,
    percentage,
    rank,
    isLeader,
    isMyChoice,
    hasVotedElsewhere,
    access,
    loginHref,
    usernameHref,
  } = card;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-white shadow-card transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        isMyChoice ? "border-xmas-gold ring-2 ring-xmas-gold/70" : isLeader ? "border-xmas-gold/70" : "border-line",
      )}
    >
      <div className="relative aspect-square bg-[radial-gradient(circle_at_50%_60%,var(--color-xmas-gold-soft)_0%,white_68%)]">
        <Image
          src={panettone.photoUrl}
          alt={CHRISTMAS_PAGE_TEXT.photoAlt(panettone.name)}
          fill
          loading={eagerImage ? "eager" : undefined}
          sizes="(min-width: 1024px) 18rem, (min-width: 640px) 40vw, 46vw"
          className="object-contain p-3 mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 sm:p-5"
        />
        <GiftTag number={rank} isLeader={isLeader} />
        {isMyChoice ? <ChoiceBadge /> : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 border-t border-line px-3 pb-3 pt-3 sm:px-5 sm:pb-5 sm:pt-4">
        <h3 className="text-base font-extrabold leading-tight tracking-tight sm:text-xl">{panettone.name}</h3>
        <p className="text-[13px] leading-5 text-ink-muted sm:text-sm">{panettone.flavor}</p>

        <div className="mt-auto pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-extrabold tabular-nums text-ink">{CHRISTMAS_PAGE_TEXT.votesLabel(votes)}</span>
            <span className="text-xs font-extrabold tabular-nums text-xmas-wine">{percentage}%</span>
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-xmas-wine/10"
            role="img"
            aria-label={CHRISTMAS_PAGE_TEXT.percentLabel(percentage)}
          >
            <div
              className="h-full origin-left rounded-full bg-xmas-wine motion-safe:panettone-bar-enter"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <div className="mt-3">
            {isMyChoice ? (
              <span
                className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl border border-xmas-gold bg-xmas-gold/20 px-2 text-sm font-extrabold text-xmas-wine"
                aria-label={CHRISTMAS_PAGE_TEXT.yourVoteLabel(panettone.name)}
              >
                <Check aria-hidden="true" className="size-4 shrink-0" />
                {CHRISTMAS_PAGE_TEXT.yourVote}
              </span>
            ) : hasVotedElsewhere ? (
              <span
                className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-surface-soft px-2 text-sm font-bold text-ink-muted"
                aria-label={CHRISTMAS_PAGE_TEXT.alreadyVotedLabel(panettone.name)}
              >
                <Lock aria-hidden="true" className="size-4 shrink-0" />
                {CHRISTMAS_PAGE_TEXT.alreadyVoted}
              </span>
            ) : access === "login" ? (
              <Link href={loginHref} className={VOTE_LINK_CLASS}>
                {CHRISTMAS_PAGE_TEXT.loginToVote}
              </Link>
            ) : access === "username" ? (
              <Link href={usernameHref} className={VOTE_LINK_CLASS}>
                {CHRISTMAS_PAGE_TEXT.usernameToVote}
              </Link>
            ) : formAction ? (
              <form action={formAction}>
                <input type="hidden" name="choice" value={panettone.slug} />
                <button
                  type="submit"
                  disabled={pending}
                  aria-label={CHRISTMAS_PAGE_TEXT.voteLabel(panettone.name)}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-xmas-wine px-2 text-sm font-extrabold text-xmas-gold shadow-soft transition-[translate,background-color,scale] hover:-translate-y-px hover:bg-xmas-wine-dark active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <Heart aria-hidden="true" className="size-4 shrink-0" />
                  {pending ? "Enviando..." : CHRISTMAS_PAGE_TEXT.vote}
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

const VOTE_LINK_CLASS =
  "inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl border border-xmas-wine/50 bg-xmas-wine/5 px-2 text-sm font-bold text-xmas-wine transition-colors hover:bg-xmas-wine/10";

/** Etiqueta de regalo con el puesto: cartelito guinda con hilo dorado y corona para quien va ganando. */
function GiftTag({ number, isLeader }: { number: number; isLeader: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="absolute left-2.5 top-2.5 inline-flex h-8 items-center gap-1.5 rounded-full bg-xmas-wine pl-1.5 pr-2.5 text-xs font-extrabold tabular-nums text-xmas-gold shadow-soft sm:left-4 sm:top-4 sm:h-9 sm:text-sm"
    >
      {isLeader ? (
        <Crown className="size-3.5 sm:size-4" />
      ) : (
        <span className="size-2.5 rounded-full border-2 border-xmas-gold" />
      )}
      {String(number).padStart(2, "0")}
    </span>
  );
}

/** Sello sobre la foto del panetón elegido por quien mira. */
function ChoiceBadge() {
  return (
    <span className="absolute right-2.5 top-2.5 inline-flex h-8 items-center rounded-full bg-xmas-gold px-2.5 text-xs font-extrabold text-xmas-wine-dark shadow-soft sm:right-4 sm:top-4 sm:h-9 sm:text-sm">
      {CHRISTMAS_PAGE_TEXT.yourVote}
    </span>
  );
}
