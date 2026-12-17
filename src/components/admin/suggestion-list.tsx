"use client";

import { useState } from "react";
import { REVIEW_TEXT, outcomeMessage } from "./messages";
import type { ReviewAction } from "./review-state";
import { SuggestionCard, type PendingSuggestion } from "./suggestion-card";

type SuggestionListProps = {
  /** Total de pendientes: puede ser mayor que las que se muestran. */
  total: number;
  suggestions: PendingSuggestion[];
  approve: ReviewAction;
  reject: ReviewAction;
};

/** Cola de sugerencias, de la más antigua a la más nueva (FR-011). */
export function SuggestionList({ total, suggestions, approve, reject }: SuggestionListProps) {
  const [notice, setNotice] = useState("");

  return (
    <section aria-labelledby="suggestions-title" className="mt-8">
      <h2 id="suggestions-title" className="flex items-center gap-3 text-2xl font-extrabold tracking-tight">
        {REVIEW_TEXT.title}
        <span className="rounded-full bg-brand-soft px-3 py-1 text-base font-bold text-brand-ink">{total}</span>
      </h2>
      {/* Siempre montado, para que el lector de pantalla anuncie cada resultado. */}
      <p role="status" className="mt-3 min-h-6 text-base font-semibold text-brand-ink">
        {notice}
      </p>
      {suggestions.length === 0 ? (
        <p className="mt-2 rounded-2xl border border-line bg-white p-6 text-base text-ink-muted">{REVIEW_TEXT.empty}</p>
      ) : (
        <ul className="mt-2 grid gap-5">
          {suggestions.map((suggestion) => (
            <li key={suggestion.id}>
              <SuggestionCard
                suggestion={suggestion}
                approve={approve}
                reject={reject}
                onSettled={(outcome, name) => setNotice(outcomeMessage(outcome, name))}
              />
            </li>
          ))}
        </ul>
      )}
      {total > suggestions.length ? (
        <p className="mt-4 text-sm text-ink-muted">{REVIEW_TEXT.showingOldest(suggestions.length, total)}</p>
      ) : null}
    </section>
  );
}
