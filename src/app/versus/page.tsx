import { BackHomeLink } from "@/components/ui/back-home-link";
import type { Metadata } from "next";



import { Suspense } from "react";
import { connection } from "next/server";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { voteVersusAction } from "@/app/_actions/versus";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { ParticipateLink } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { VersusBoard } from "@/components/versus/versus-board";
import { VersusSkeleton } from "@/components/versus/versus-skeleton";

export const metadata: Metadata = {
  title: "Lolo Chicken vs. Ricono · ComiDeli",
  alternates: { canonical: "/versus" },
  description: "Elige tu favorito en el Versus de ComiDeli. Un duelo, dos pollerías y un voto por persona.",
  openGraph: { title: "Lolo Chicken vs. Ricono", description: "¿Quién se lleva tu voto? Participa en el Versus de ComiDeli.", url: "/versus" },
};
export default function VersusPage() {
  return <div className="flex min-h-screen flex-col bg-cream text-ink">
    <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-8">
      <div className="mb-6">
        <BackHomeLink />
      </div>
      <Suspense fallback={<VersusSkeleton />}><Duel /></Suspense>
    </main>
    <SiteFooter />
    <AppTabBar />
  </div>;
}
async function Duel() {
  await connection();
  const session = await auth();
  const data = await useCases.getVersus(session?.user.id);
  if (!data) return <p className="rounded-2xl border border-line bg-white p-8 text-center">Este duelo no está disponible por el momento.</p>;
  return <VersusBoard data={data} access={!session?.user.id ? "guest" : !session.user.username ? "onboarding" : "ready"} action={voteVersusAction} />;
}
