import { Suspense } from "react";
import { HOME_METADATA } from "@/app/_lib/seo";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { HeaderAccount } from "@/app/_components/header-account";
import { getAvailableCategories, getCatalogRestaurants } from "@/app/_data/restaurants";
import { isChristmasSeasonNow } from "@/app/_data/christmas-season";
import { CHRISTMAS_PANETTONES } from "@/app/_data/panettones";
import { getPanettoneSummary } from "@/app/_data/panettone-votes";
import { RATING_CRITERIA } from "@/domain/rating/criteria";
import { HERO_LOGO_COUNT, HomeHero, type HeroLogo } from "@/components/home/home-hero";
import { ParticipateLink } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { MethodologySection } from "@/components/home/methodology-section";
import { BestOfEach } from "@/components/home/best-of-each";
import { TopRestaurants } from "@/components/home/top-restaurants";
import { RafflePrompt } from "@/app/_components/raffle-prompt";
import { ChristmasSpecial } from "@/components/home/christmas-special";

export const metadata = HOME_METADATA;

const christmasSpecial = <ChristmasSpecial panettones={CHRISTMAS_PANETTONES} />;

/**
 * El banner solo vive durante la temporada. La hora se lee en el pedido (isChristmasSeasonNow usa connection()),
 * por eso va en su propio Suspense y el resto de la portada sigue prerenderizada. Mientras se lee se muestra el
 * banner, que es lo normal en temporada y evita un salto de layout.
 */
async function SeasonalChristmasSpecial() {
  if (!(await isChristmasSeasonNow())) return null;
  const summary = await getPanettoneSummary();
  const leaderName = CHRISTMAS_PANETTONES.find((item) => item.slug === summary.leader)?.name ?? null;
  return <ChristmasSpecial panettones={CHRISTMAS_PANETTONES} summary={{ total: summary.total, leaderName }} />;
}

export default async function Home() {
  const categories = await getAvailableCategories();
  const catalogs = await Promise.all(
    categories.map(async (category) => ({ category, ...(await getCatalogRestaurants(category)) })),
  );
  const restaurants = catalogs.flatMap((catalog) => catalog.restaurants);
  const zones = new Set(restaurants.map((restaurant) => restaurant.zone));
  const manyFoods = categories.length > 1;

  const heroLogos = restaurants
    .filter((restaurant): restaurant is typeof restaurant & { photoUrl: string } => restaurant.photoUrl !== null)
    .slice(0, HERO_LOGO_COUNT)
    .map(({ name, slug, photoUrl }): HeroLogo => ({ name, slug, photoUrl }));

  return (
    <div className="min-h-screen bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />

      <main>
        <HomeHero
          restaurantCount={restaurants.length}
          zoneCount={zones.size}
          criteriaCount={RATING_CRITERIA.length}
          logos={heroLogos}
          foods={catalogs.map((catalog) => ({ category: catalog.category, count: catalog.restaurants.length }))}
        />
        <Suspense fallback={christmasSpecial}>
          <SeasonalChristmasSpecial />
        </Suspense>
        {manyFoods ? (
          <BestOfEach
            items={catalogs.map((catalog) => ({
              category: catalog.category,
              // El catálogo llega en orden "Top": el primero con nota es el líder.
              leader: catalog.restaurants.find((restaurant) => restaurant.rating.display !== null) ?? null,
            }))}
          />
        ) : (
          <TopRestaurants restaurants={restaurants} />
        )}
        {/* El catálogo con buscador vive en /ranking; arriba queda solo el adelanto del top. */}
        <MethodologySection allFood={manyFoods} />
      </main>
      <SiteFooter />
      <AppTabBar />
      <Suspense fallback={null}>
        <RafflePrompt />
      </Suspense>
    </div>
  );
}
