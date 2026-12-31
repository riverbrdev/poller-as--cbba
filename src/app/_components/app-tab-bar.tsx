import { Suspense } from "react";
import { TabAccount } from "@/app/_components/header-account";
import { isChristmasSeasonNow } from "@/app/_data/christmas-season";
import { BottomTabBar } from "@/components/navigation/bottom-tab-bar";
import { LoginTab } from "@/components/navigation/login-tab";
import { friendshipsEnabled } from "@/app/_lib/friendships-enabled";

function TabBar({ showChristmas }: { showChristmas?: boolean }) {
  return <BottomTabBar showChristmas={showChristmas} showFriends={friendshipsEnabled()} account={<Suspense fallback={<LoginTab />}><TabAccount /></Suspense>} />;
}

/** Decide en el servidor, en cada pedido, si la pestaña Navidad sigue vigente. */
async function SeasonalTabBar() {
  return <TabBar showChristmas={await isChristmasSeasonNow()} />;
}

/**
 * Barra de pestañas de celular con la cuenta de quien mira. Va al final de cada página que lleva el header.
 * Mientras se lee la fecha (dentro de Suspense, ver isChristmasSeasonNow) muestra la barra completa.
 */
export function AppTabBar() {
  return (
    <Suspense fallback={<TabBar />}>
      <SeasonalTabBar />
    </Suspense>
  );
}
