import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { requireAdmin } from "@/app/admin/_lib/require-admin";
import { previewLocationAction, saveLocationAction } from "@/app/admin/ubicaciones/actions";
import { LocationPanel } from "@/components/admin/location-panel";
import { ParticipateLink } from "@/components/home/site-header";
import { useCases } from "@/composition/container";

// Bloqueante a propósito (como /admin): la autorización corre antes del streaming para que
// notFound() sea un 404 real y redirect() un 307 real.
export const instant = false;

const LOCATIONS_ADMIN_PATH = "/admin/ubicaciones";

export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin(LOCATIONS_ADMIN_PATH);
  return { title: "Ubicaciones · Administración · ComiDeli", robots: { index: false, follow: false } };
}

export default async function AdminLocationsPage() {
  const admin = await requireAdmin(LOCATIONS_ADMIN_PATH);
  const result = await useCases.listRestaurantLocations(admin.id);
  // Si el rol se perdió entre la verificación y la consulta, responde como página inexistente.
  if (!result.ok) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 md:py-10">
        <LocationPanel
          restaurants={result.restaurants.map(({ restaurantId, name, zone, status, location }) => ({
            restaurantId,
            name,
            zone,
            status,
            location,
          }))}
          previewAction={previewLocationAction}
          saveAction={saveLocationAction}
          hrefs={{ back: "/admin" }}
        />
      </main>
      <AppTabBar />
    </div>
  );
}
