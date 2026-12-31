import type { ReactNode } from "react";
import { Suspense } from "react";
import { isChristmasSeasonNow } from "@/app/_data/christmas-season";
import { SiteHeader } from "@/components/home/site-header";
import { friendshipsEnabled } from "@/app/_lib/friendships-enabled";

async function SeasonalHeader({ account }: { account: ReactNode }) {
  return <SiteHeader account={account} showChristmas={await isChristmasSeasonNow()} showFriends={friendshipsEnabled()} />;
}

/**
 * SiteHeader que oculta el enlace a Navidad fuera de temporada. La fecha se lee en el servidor, en cada
 * pedido; mientras tanto se muestra el header completo.
 */
export function SeasonalSiteHeader({ account }: { account: ReactNode }) {
  return (
    <Suspense fallback={<SiteHeader account={account} showFriends={friendshipsEnabled()} />}>
      <SeasonalHeader account={account} />
    </Suspense>
  );
}
