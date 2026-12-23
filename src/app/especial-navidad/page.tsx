import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { HeaderAccount } from "@/app/_components/header-account";
import { isChristmasSeasonNow } from "@/app/_data/christmas-season";
import { CHRISTMAS_PANETTONES } from "@/app/_data/panettones";
import { ChristmasLanding } from "@/components/christmas/christmas-landing";
import { ParticipateLink } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";

const TITLE = "Especial Navidad: el mejor panetón | ComiDeli";
const DESCRIPTION = "D'Onofrio, Arcor, PIL, Hipermaxi o La Suprema: conoce los panetones con chispas de chocolate del Especial Navidad de ComiDeli. Muy pronto podrás votar por tu favorito.";

// Ruta bloqueante a propósito, como /admin: la temporada se comprueba ANTES de que empiece el streaming,
// así fuera de temporada notFound() devuelve un 404 real (dentro de un <Suspense> saldría con 200).
// Ver node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md (Status codes).
export const instant = false;

const SEO: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/especial-navidad" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/especial-navidad",
    type: "website",
    locale: "es_BO",
    siteName: "ComiDeli",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "ComiDeli: Especial Navidad" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/opengraph-image"] },
};

/** Fuera de temporada la página no existe: tampoco su metadata revela que estuvo. */
export async function generateMetadata(): Promise<Metadata> {
  if (!(await isChristmasSeasonNow())) {
    notFound();
  }
  return SEO;
}

export default async function ChristmasSpecialPage() {
  if (!(await isChristmasSeasonNow())) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="flex-1">
        <ChristmasLanding panettones={CHRISTMAS_PANETTONES} />
      </main>
      <SiteFooter />
      <AppTabBar />
    </div>
  );
}
