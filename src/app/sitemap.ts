import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { getActiveRestaurants, getAvailableCategories } from "@/app/_data/restaurants";
import { SITE_ORIGIN } from "@/app/_lib/seo";
import { MAP_HREF, rankingHref, RANKING_HREF, restaurantHref, ROULETTE_HREF } from "@/components/navigation/routes";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  const [{ restaurants }, categories] = await Promise.all([getActiveRestaurants(), getAvailableCategories()]);
  // Solo páginas públicas y con locales activos. No inventamos lastModified sin una fecha real de actualización.
  const rankings = new Set([RANKING_HREF, ...categories.map(rankingHref)]);
  return [
    { url: `${SITE_ORIGIN}/` },
    ...[...rankings].map((path) => ({ url: `${SITE_ORIGIN}${path}` })),
    { url: `${SITE_ORIGIN}${ROULETTE_HREF}` },
    { url: `${SITE_ORIGIN}${MAP_HREF}` },
    ...restaurants.map((restaurant) => ({ url: `${SITE_ORIGIN}${restaurantHref(restaurant)}` })),
  ];
}
