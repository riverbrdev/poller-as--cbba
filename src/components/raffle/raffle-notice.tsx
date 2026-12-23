import Link from "next/link";
import { ArrowLeftIcon, CheckIcon, GiftIcon } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { RAFFLE_TEXT } from "./messages";
import { RAFFLE_HOME_HREF, type RaffleNoticeContent } from "./notice-state";

const { notice } = RAFFLE_TEXT;

/** Texto de la franja según lo que falta. */
export function raffleNoticeText(content: RaffleNoticeContent): string {
  if (content.kind === "success") return notice.success;
  return `${notice.pendingPrefix} ${notice[content.missing]}`;
}

/**
 * Franja discreta del sorteo para las pantallas por donde pasa la persona: dice cuánto le falta y la deja
 * volver al sorteo. No es fija ni se anima; el icono acompaña al color.
 */
export function RaffleNotice({ content }: { content: RaffleNoticeContent }) {
  const success = content.kind === "success";
  const Icon = success ? CheckIcon : GiftIcon;

  return (
    <div role="region" aria-label={notice.regionLabel} className="border-b border-line bg-brand-soft">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-8">
        <p role="status" className="flex min-w-0 flex-1 items-center gap-2 text-sm leading-snug font-semibold text-brand-ink">
          <Icon aria-hidden="true" className="size-4 shrink-0" />
          <span>{raffleNoticeText(content)}</span>
        </p>
        <Link
          href={RAFFLE_HOME_HREF}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-brand-ink underline-offset-4",
            "hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          )}
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          {notice.back}
        </Link>
      </div>
    </div>
  );
}
