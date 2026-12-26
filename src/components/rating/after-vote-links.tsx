import { BackHomeLink } from "@/components/ui/back-home-link";
import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { rankingHref, restaurantHref } from "@/components/navigation/routes";
import type { FoodCategory } from "@/domain/restaurant/category";
import { RAFFLE_HOME_HREF } from "@/components/raffle/notice-state";
import { RAFFLE_TEXT } from "@/components/raffle/messages";
import { RaffleAutoReturn } from "@/components/raffle/raffle-auto-return";


/** Después de votar (o si ya votó): ver su reseña en el perfil de la pollería, o volver al catálogo. */
/** `showRaffleLink`: la persona participa en el sorteo abierto, así que se le ofrece volver a él. */
/** `autoReturn`: tras calificar, si antes del voto le faltaba algún paso; vuelve solo al sorteo (con opción de quedarse). */
export function AfterVoteLinks({ slug, category, showRaffleLink = false, autoReturn = false }: { slug: string; category: FoodCategory; showRaffleLink?: boolean; autoReturn?: boolean }) {
  return (
    <div className="mt-6 flex flex-col gap-3">
      {showRaffleLink && autoReturn ? <RaffleAutoReturn /> : null}
      <Link
        href={`${restaurantHref({ category, slug })}#mi-resena`}
        className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand-dark px-5 text-base font-bold text-white transition-colors hover:bg-brand-ink active:scale-[0.98]"
      >
        <MessageSquareText size={18} aria-hidden="true" />
        Ver tu reseña
      </Link>
      {showRaffleLink && !autoReturn ? (
        <Link
          href={RAFFLE_HOME_HREF}
          className="inline-flex min-h-13 w-full items-center justify-center rounded-xl border-2 border-brand-dark px-5 text-base font-bold text-brand-ink transition-colors hover:bg-brand-soft active:scale-[0.98]"
        >
          {RAFFLE_TEXT.notice.back}
        </Link>
      ) : null}
      <BackHomeLink href={rankingHref(category)} label="Volver al catálogo" className="w-full" />
    </div>
  );
}
