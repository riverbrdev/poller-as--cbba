import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { suggestRestaurantAction } from "@/app/_actions/suggestion";
import { HeaderAccount } from "@/app/_components/header-account";
import { ParticipateLink, SiteHeader } from "@/components/home/site-header";
import { RANKING_HREF } from "@/components/navigation/routes";
import { SUGGESTION_TEXT } from "@/components/suggestion/messages";
import { SuggestionForm } from "@/components/suggestion/suggestion-form";
import { auth } from "@/composition/auth";

const TITLE = `${SUGGESTION_TEXT.title} · ComiDeli`;

export const metadata: Metadata = {
  title: TITLE,
  description: SUGGESTION_TEXT.lead,
  // Requiere sesión: se puede compartir, pero no se indexa.
  robots: { index: false, follow: false },
  openGraph: { title: TITLE, description: SUGGESTION_TEXT.lead, type: "website" },
};

// Sin la barra de pestañas, como en calificar: al soltar un campo reaparecería justo sobre "Enviar" y taparía el toque.
export default function SuggestPage() {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8 sm:px-6 md:py-10">
        <Link
          href={RANKING_HREF}
          className="mb-5 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-brand/20 bg-white px-4 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-soft"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          {SUGGESTION_TEXT.backToRanking}
        </Link>
        <h1 className="text-3xl font-black tracking-tight">{SUGGESTION_TEXT.title}</h1>
        <p className="mt-2 text-base leading-7 text-ink-muted">{SUGGESTION_TEXT.lead}</p>
        <p className="mt-1 text-base leading-7 text-ink-muted">{SUGGESTION_TEXT.cityOnly}</p>
        <section className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <Suspense fallback={<div aria-hidden="true" className="h-112 animate-pulse rounded-xl bg-surface-soft" />}>
            <SuggestionGate />
          </Suspense>
        </section>
      </main>
    </div>
  );
}

/** Segunda verificación en el servidor: el proxy solo redirige, no autoriza. */
async function SuggestionGate() {
  await connection();
  const session = await auth();
  if (!session?.user.id) {
    redirect("/login?callbackUrl=%2Fsugerir");
  }
  if (!session.user.username) {
    redirect("/onboarding/username?callbackUrl=%2Fsugerir");
  }
  return <SuggestionForm action={suggestRestaurantAction} rankingHref={RANKING_HREF} />;
}
