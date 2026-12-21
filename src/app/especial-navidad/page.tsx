import type { Metadata } from "next";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { ParticipateLink, SiteHeader } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";

export const metadata: Metadata = {
  title: "Especial Navidad | ComiDeli",
  description: "Vota por tu panetón favorito en el Especial Navidad de ComiDeli.",
  openGraph: { title: "Especial Navidad | ComiDeli", description: "Muy pronto podrás votar por tu panetón favorito." },
};

export default function ChristmasSpecialPage() {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-5 py-20 text-center sm:px-8">
        <div className="rounded-3xl border border-line bg-white px-6 py-12 shadow-card sm:px-12">
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-brand-ink">Especial Navidad</p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">La votación viene pronto</h1>
          <p className="mx-auto mt-4 max-w-md leading-7 text-ink-muted">
            Estamos preparando la votación de panetones. Muy pronto podrás descubrirlos y elegir tu favorito.
          </p>
        </div>
      </main>
      <SiteFooter />
      <AppTabBar />
    </div>
  );
}
