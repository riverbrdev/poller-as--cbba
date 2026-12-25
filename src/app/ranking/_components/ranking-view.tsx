import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { RaffleNoticeGate } from "@/app/_components/raffle-notice-gate";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { getAvailableCategories, getCatalogRestaurants } from "@/app/_data/restaurants";
import { CategorySelector } from "@/components/home/category-selector";
import { RestaurantCatalog } from "@/components/home/restaurant-catalog";
import { SiteFooter } from "@/components/home/site-footer";
import { ParticipateLink } from "@/components/home/site-header";
import type { FoodCategory } from "@/domain/restaurant/category";

export type RankingPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** El ranking de una comida. Las tres rutas usan esta vista. */
export async function RankingView({ category, searchParams }: RankingPageProps & { category: FoodCategory }) {
  const [{ restaurants, zones }, categories] = await Promise.all([
    getCatalogRestaurants(category),
    getAvailableCategories(),
  ]);
  // Sin locales publicados, esa comida todavía no existe para la gente. Pollo conserva su aviso de catálogo vacío.
  if (category !== "chicken" && restaurants.length === 0) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      {/* El sorteo es solo de pollerías. */}
      {category === "chicken" ? (
        <Suspense fallback={null}>
          <RaffleNoticeGate searchParams={searchParams} />
        </Suspense>
      ) : null}
      <main className="flex-1">
        <RestaurantCatalog
          key={category}
          category={category}
          restaurants={restaurants}
          zones={zones}
          selector={<CategorySelector categories={categories} active={category} />}
        />
      </main>
      <SiteFooter />
      <AppTabBar />
    </div>
  );
}
