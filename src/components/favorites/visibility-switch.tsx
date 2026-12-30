"use client";

import { useOptimistic, useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { cn } from "@/components/lib/utils";
import { favoriteErrorMessage, FAVORITE_TEXT } from "./messages";
import type { SetVisibility } from "./types";

export function VisibilitySwitch({ isPublic, action }: { isPublic: boolean; action: SetVisibility }) {
  const [optimistic, setOptimistic] = useOptimistic(isPublic);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !optimistic;
    setError("");
    startTransition(async () => {
      setOptimistic(next);
      try {
        const result = await action(next);
        if (!result.ok) startTransition(() => setError(favoriteErrorMessage(result.error)));
      } catch (caught) {
        unstable_rethrow(caught);
        startTransition(() => setError(favoriteErrorMessage("network")));
      }
    });
  };

  return (
    <div>
      <button type="button" role="switch" aria-checked={optimistic} aria-busy={pending} aria-describedby="visibility-help" disabled={pending} onClick={toggle} className="flex min-h-11 w-full items-center justify-between gap-4 rounded-lg text-left">
        <span className="text-sm font-bold">{FAVORITE_TEXT.visibility}</span>
        <span aria-hidden="true" className={cn("flex h-7 w-12 shrink-0 items-center rounded-full px-0.5 transition-colors", optimistic ? "bg-brand-dark" : "bg-ink-muted/50")}>
          <span className={cn("size-6 rounded-full bg-white shadow-soft transition-transform motion-reduce:transition-none", optimistic && "translate-x-5")} />
        </span>
      </button>
      <p id="visibility-help" className="text-xs text-ink-muted">{optimistic ? FAVORITE_TEXT.visibilityOn : FAVORITE_TEXT.visibilityOff}</p>
      <p role="status" className="text-xs font-semibold text-brand-ink empty:hidden">{error}</p>
    </div>
  );
}
