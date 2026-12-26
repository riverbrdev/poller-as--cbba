import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { joinRaffleAction } from "@/app/_actions/raffle";
import { isRaffleOpenNow } from "@/app/_data/raffle-window";
import { ParticipateLink } from "@/components/home/site-header";
import { RaffleForm } from "@/components/raffle/raffle-form";
import { RAFFLE_RANKING_HREF } from "@/components/raffle/notice-state";
import { getRequirementsState } from "@/components/raffle/requirements-state";
import { RaffleStepsGuide } from "@/components/raffle/raffle-steps-guide";
import { RaffleProgress } from "@/components/raffle/raffle-progress";
import { RaffleRequirements } from "@/components/raffle/raffle-requirements";
import { RaffleSkeleton } from "@/components/raffle/raffle-skeleton";
import { RAFFLE_TEXT, RAFFLE_ERROR_TEXT, RAFFLE_TIKTOK_URL } from "@/components/raffle/messages";
import { BackHomeLink } from "@/components/ui/back-home-link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/components/lib/utils";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";

const SORTEO_HREF = "/sorteo";

export const metadata: Metadata = {
  title: "Sorteo de 100 pollos · ComiDeli",
  description: "Participa en el sorteo de 100 pollos de ComiDeli: califica una pollería, comenta y deja tus datos.",
  // Página privada y temporal: no se indexa.
  robots: { index: false, follow: false },
};

// Sin `instant`: la página depende de la sesión y de la hora, que se leen en el pedido dentro de <Suspense>.
export default function RafflePage() {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 md:py-10">
        <BackHomeLink href="/ranking" label={RAFFLE_TEXT.backToRanking} className="mb-6" />
        <h1 className="mb-8 text-3xl leading-tight font-black tracking-tight text-balance sm:text-4xl">{RAFFLE_TEXT.prompt.title}</h1>
        <Suspense fallback={<RaffleSkeleton />}>
          <RaffleContent />
        </Suspense>
      </main>
      <AppTabBar />
    </div>
  );
}

/** Segunda verificación en el servidor: el proxy solo redirige, no autoriza. */
async function RaffleContent() {
  const open = await isRaffleOpenNow();
  const session = await auth();
  const callbackUrl = encodeURIComponent(SORTEO_HREF);
  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${callbackUrl}`);
  }
  if (open && !session.user.username) {
    redirect(`/onboarding/username?callbackUrl=${callbackUrl}`);
  }

  if (!open) {
    return (
      <section className="flex flex-col gap-4">
        <p role="status" className="rounded-xl bg-brand-soft px-4 py-3 text-base leading-relaxed font-semibold text-brand-ink text-pretty">
          {RAFFLE_ERROR_TEXT.closed}
        </p>
        <TiktokLink />
      </section>
    );
  }

  const status = await useCases.getMyRaffleStatus(session.user.id);

  if (status.participated) {
    const hasRating = status.progress?.hasRating ?? false;
    const hasComment = status.progress?.hasComment ?? false;
    const { confirmed, missingCount } = getRequirementsState(hasRating, hasComment);
    return (
      <section className="flex flex-col gap-8">
        <RaffleProgress joined hasRating={hasRating} hasComment={hasComment} />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl leading-tight font-bold tracking-tight text-balance">
              {confirmed ? RAFFLE_TEXT.status.confirmedTitle : RAFFLE_TEXT.status.pendingTitle}
            </h2>
            <span
              className={cn(
                "inline-flex min-h-6 items-center rounded-full px-2.5 text-xs font-bold",
                confirmed ? "bg-brand-dark text-white" : "bg-brand-soft text-brand-ink"
              )}
            >
              {confirmed ? RAFFLE_TEXT.status.confirmedBadge : RAFFLE_TEXT.status.pendingBadge}
            </span>
          </div>
          {confirmed ? null : (
            <p className="mt-2 max-w-prose text-base leading-relaxed text-ink-muted text-pretty">
              {missingCount === 1 ? RAFFLE_TEXT.status.missingOne : RAFFLE_TEXT.status.missingTwo}
            </p>
          )}
        </div>
        <RaffleRequirements hasRating={hasRating} hasComment={hasComment} rankingHref={RAFFLE_RANKING_HREF} />
        <TiktokLink />
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <RaffleProgress joined={false} hasRating={false} hasComment={false} />
      <RaffleStepsGuide />
      <section aria-labelledby="raffle-rules-title">
        <h2 id="raffle-rules-title" className="mb-3 text-xl leading-tight font-bold tracking-tight text-balance">{RAFFLE_TEXT.rules.title}</h2>
        <ul className="max-w-prose list-disc space-y-2 pl-5 text-base leading-relaxed text-ink-muted text-pretty">
          {RAFFLE_TEXT.rules.items.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </section>
      <RaffleForm action={joinRaffleAction} />
    </div>
  );
}

function TiktokLink() {
  return (
    <a
      href={RAFFLE_TIKTOK_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "w-full")}
    >
      {RAFFLE_TEXT.form.tiktok}
    </a>
  );
}
