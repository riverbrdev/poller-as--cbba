import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { getMapRestaurants } from "@/app/_data/restaurants";
import { MAP_METADATA } from "@/app/_lib/seo";
import { SiteFooter } from "@/components/home/site-footer";
import { ParticipateLink } from "@/components/home/site-header";
import { RestaurantMap } from "@/components/map/restaurant-map";

export const metadata = MAP_METADATA;

export default async function MapPage() {
  const restaurants = await getMapRestaurants();

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="flex-1">
        <RestaurantMap restaurants={restaurants} />
      </main>
      <SiteFooter />
      <AppTabBar />
    </div>
  );
}
