"use client";

import { useActionState } from "react";
import { CircleAlert, CircleCheck, Crown } from "lucide-react";
import { cn } from "@/components/lib/utils";
import type { PanettoneVoteFormState } from "./form-state";
import { CHRISTMAS_PAGE_TEXT } from "./messages";
import { PanettoneCard, type PanettoneVoteCard } from "./panettone-card";

type PanettoneVoteGridProps = {
  cards: readonly PanettoneVoteCard[];
  action: (state: PanettoneVoteFormState, formData: FormData) => Promise<PanettoneVoteFormState>;
  /** Nombre del panetón elegido por quien mira, si ya votó. */
  myChoiceName: string | null;
  /** Aviso para quien todavía no puede votar (sin sesión o sin @usuario). */
  accessNotice: string | null;
  total: number;
  leaderName: string | null;
  tied: boolean;
};

/** Rejilla de votación: un estado de formulario para las cinco tarjetas (un solo voto por persona). */
export function PanettoneVoteGrid({
  cards,
  action,
  myChoiceName,
  accessNotice,
  total,
  leaderName,
  tied,
}: PanettoneVoteGridProps) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" } satisfies PanettoneVoteFormState);

  const errorText =
    state.status === "error"
      ? CHRISTMAS_PAGE_TEXT.errors[state.error] ?? CHRISTMAS_PAGE_TEXT.defaultError
      : null;

  const savedName =
    state.status === "saved"
      ? cards.find((card) => card.panettone.slug === state.choice)?.panettone.name
      : undefined;

  const statusText =
    savedName
      ? CHRISTMAS_PAGE_TEXT.savedNotice(savedName)
      : myChoiceName
        ? CHRISTMAS_PAGE_TEXT.votedNotice(myChoiceName)
        : accessNotice;

  return (
    <div>
      {/* Hard fact de la votación, en vivo: total y quién lidera (o empate). */}
      <div className="mb-6 flex flex-wrap items-center gap-3 sm:mb-8">
        <p className="inline-flex items-center gap-2 rounded-full bg-xmas-wine px-4 py-2 text-sm font-extrabold text-xmas-gold">
          <Crown aria-hidden="true" className="size-4" />
          {total === 0
            ? "Aún no hay votos"
            : tied
              ? CHRISTMAS_PAGE_TEXT.tied
              : CHRISTMAS_PAGE_TEXT.leading(leaderName ?? "")}
        </p>
        <p className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-bold tabular-nums text-ink">
          {CHRISTMAS_PAGE_TEXT.voteCount(total)}
        </p>
      </div>

      {errorText ? (
        <p
          role="alert"
          className="mb-5 flex items-start gap-2 rounded-xl border border-xmas-wine/30 bg-xmas-wine/5 px-3.5 py-2.5 text-sm font-semibold text-xmas-wine"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {errorText}
        </p>
      ) : null}

      {statusText && !errorText ? (
        <p
          role="status"
          className={cn(
            "mb-5 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold",
            myChoiceName || savedName
              ? "border-xmas-gold bg-xmas-gold/20 text-xmas-wine-dark"
              : "border-line bg-white text-ink-muted",
          )}
        >
          {myChoiceName || savedName ? (
            <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          ) : null}
          {statusText}
        </p>
      ) : null}

      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
        {cards.map((card, index) => (
          <li key={card.panettone.slug}>
            <PanettoneCard card={card} formAction={formAction} pending={pending} eagerImage={index < 2} />
          </li>
        ))}
      </ol>
    </div>
  );
}
