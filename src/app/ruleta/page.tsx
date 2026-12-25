import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { getRouletteRestaurants } from "@/app/_data/restaurants";
import { ROULETTE_METADATA } from "@/app/_lib/seo";
import { SiteFooter } from "@/components/home/site-footer";
import { ParticipateLink } from "@/components/home/site-header";
import { ROULETTE_TEXT } from "@/components/roulette/messages";
import { Roulette } from "@/components/roulette/roulette";

export const metadata = ROULETTE_METADATA;

export default async function RoulettePage() {
  const items = await getRouletteRestaurants();

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-12 pt-5 sm:px-8 sm:pt-10">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{ROULETTE_TEXT.title}</h1>
        <p className="mb-5 mt-1 text-base text-ink-muted sm:mb-8">{ROULETTE_TEXT.lead}</p>
        <Roulette items={items} />
      </main>
      <SiteFooter />
      <AppTabBar />
    </div>
  );
}
