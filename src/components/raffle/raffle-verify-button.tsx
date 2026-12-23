"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RAFFLE_TEXT } from "./messages";

/**
 * Pide al servidor que recalcule los pasos del sorteo. No decide nada: solo refresca la página.
 * También se re-verifica una vez cuando la persona vuelve a la pestaña (sin temporizadores).
 */
export function RaffleVerifyButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [verified, setVerified] = useState(false);

  const verify = useCallback(() => {
    startTransition(() => {
      router.refresh();
      setVerified(true);
    });
  }, [router]);

  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") verify();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [verify]);

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" variant="brand-outline" size="touch-lg" className="w-full" onClick={verify} disabled={pending}>
        <RefreshCwIcon aria-hidden="true" className={pending ? "motion-safe:animate-spin" : undefined} />
        {pending ? RAFFLE_TEXT.verify.pending : RAFFLE_TEXT.verify.button}
      </Button>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-ink-muted">
        {pending ? RAFFLE_TEXT.verify.pending : verified ? RAFFLE_TEXT.verify.done : RAFFLE_TEXT.verify.hint}
      </p>
    </div>
  );
}
