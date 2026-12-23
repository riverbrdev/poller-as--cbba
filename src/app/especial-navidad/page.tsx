import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { HeaderAccount } from "@/app/_components/header-account";
import { votePanettoneAction } from "@/app/_actions/panettone";
import { isChristmasSeasonNow } from "@/app/_data/christmas-season";
import { CHRISTMAS_PANETTONES } from "@/app/_data/panettones";
import { buildPanettoneVotingView } from "@/app/_data/panettone-votes";
import { ChristmasLanding } from "@/components/christmas/christmas-landing";
import type { PanettoneVoteAccess } from "@/components/christmas/panettone-card";
import { ParticipateLink } from "@/components/home/site-header";
import { SiteFooter } from "@/components/home/site-footer";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";

const TITLE = "Especial Navidad: el mejor panetón | ComiDeli";
const DESCRIPTION = "D'Onofrio, Arcor, PIL, Hipermaxi o La Suprema: vota por tu panetón favorito con chispas de chocolate en el Especial Navidad de ComiDeli.";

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

  const session = await auth();
  const voting = await useCases.getPanettoneVoting(session?.user.id);
  const access: PanettoneVoteAccess = !session?.user.id ? "login" : !session.user.username ? "username" : "open";
  const callbackUrl = encodeURIComponent("/especial-navidad");
  const view = buildPanettoneVotingView({
    voting,
    panettones: CHRISTMAS_PANETTONES,
    access,
    loginHref: `/login?callbackUrl=${callbackUrl}`,
    usernameHref: `/onboarding/username?callbackUrl=${callbackUrl}`,
  });

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="flex-1">
        <ChristmasLanding panettones={CHRISTMAS_PANETTONES} voting={view} action={votePanettoneAction} />
      </main>
      <SiteFooter />
      <AppTabBar />
    </div>
  );
}
