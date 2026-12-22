import { Suspense } from "react";
import { HOME_METADATA } from "@/app/_lib/seo";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { getCatalogRestaurants } from "@/app/_data/restaurants";
import { CHRISTMAS_PANETTONES } from "@/app/_data/panettones";
import { RATING_CRITERIA } from "@/domain/rating/criteria";
import { HERO_LOGO_COUNT, HomeHero, type HeroLogo } from "@/components/home/home-hero";
import { ParticipateLink, SiteHeader } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { MethodologySection } from "@/components/home/methodology-section";
import { TopRestaurants } from "@/components/home/top-restaurants";
import { ChristmasSpecial } from "@/components/home/christmas-special";

export const metadata = HOME_METADATA;

export default async function Home() {
  const { restaurants, zones } = await getCatalogRestaurants();

  const heroLogos = restaurants
    .filter((restaurant): restaurant is typeof restaurant & { photoUrl: string } => restaurant.photoUrl !== null)
    .slice(0, HERO_LOGO_COUNT)
    .map(({ name, slug, photoUrl }): HeroLogo => ({ name, slug, photoUrl }));

  return (
    <div className="min-h-screen bg-cream text-ink">
      <SiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />

      <main>
        <HomeHero
          restaurantCount={restaurants.length}
          zoneCount={zones.length}
          criteriaCount={RATING_CRITERIA.length}
          logos={heroLogos}
        />
        <ChristmasSpecial panettones={CHRISTMAS_PANETTONES} />
        <TopRestaurants restaurants={restaurants} />
        {/* El catálogo con buscador vive en /ranking; arriba queda solo el adelanto del top. */}
        <MethodologySection />
      </main>
      <SiteFooter />
      <AppTabBar />
    </div>
  );
}
