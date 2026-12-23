import { Suspense } from "react";
import { RaffleNoticeGate } from "@/app/_components/raffle-notice-gate";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { getCatalogRestaurants } from "@/app/_data/restaurants";
import { RANKING_METADATA } from "@/app/_lib/seo";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { ParticipateLink } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { RestaurantCatalog } from "@/components/home/restaurant-catalog";

export const metadata = RANKING_METADATA;

/** El ranking en su propia página: quien busca su pollería entra y tiene el buscador arriba de todo. */
type RankingPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function RankingPage({ searchParams }: RankingPageProps) {
  const { restaurants, zones } = await getCatalogRestaurants();

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <Suspense fallback={null}>
        <RaffleNoticeGate searchParams={searchParams} />
      </Suspense>
      <main className="flex-1">
        <RestaurantCatalog restaurants={restaurants} zones={zones} />
      </main>
      <SiteFooter />
      <AppTabBar />
    </div>
  );
}
