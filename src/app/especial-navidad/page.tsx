import type { Metadata } from "next";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { CHRISTMAS_PANETTONES } from "@/app/_data/panettones";
import { ChristmasLanding } from "@/components/christmas/christmas-landing";
import { ParticipateLink, SiteHeader } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";

const TITLE = "Especial Navidad: el mejor panetón | ComiDeli";
const DESCRIPTION = "D'Onofrio, Arcor, PIL, Hipermaxi o La Suprema: conoce los panetones con chispas de chocolate del Especial Navidad de ComiDeli. Muy pronto podrás votar por tu favorito.";

export const metadata: Metadata = {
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

export default function ChristmasSpecialPage() {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="flex-1">
        <ChristmasLanding panettones={CHRISTMAS_PANETTONES} />
      </main>
      <SiteFooter />
      <AppTabBar />
    </div>
  );
}
