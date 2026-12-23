import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { isRaffleOpenNow } from "@/app/_data/raffle-window";
import { requireAdmin } from "@/app/admin/_lib/require-admin";
import { parseRaffleSearchParams } from "@/app/admin/_lib/raffle-schemas";
import { claimAction, drawRaffleAction, replacementAction } from "@/app/admin/sorteo/actions";
import { RaffleAdminPanel } from "@/components/admin/raffle-panel";
import { ParticipateLink } from "@/components/home/site-header";
import { useCases } from "@/composition/container";
import { RAFFLE_PRIZE_COUNT } from "@/domain/raffle/prize";

// Bloqueante a propósito (como /admin): la autorización corre antes del streaming para que
// notFound() sea un 404 real y redirect() un 307 real.
export const instant = false;

const RAFFLE_ADMIN_PATH = "/admin/sorteo";

type SearchParams = Promise<{ q?: string | string[]; page?: string | string[] }>;

export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin(RAFFLE_ADMIN_PATH);
  return { title: "Sorteo · Administración · ComiDeli", robots: { index: false, follow: false } };
}

export default async function AdminRafflePage({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requireAdmin(RAFFLE_ADMIN_PATH);
  const { query, page } = parseRaffleSearchParams(await searchParams);

  const [entries, winners, open] = await Promise.all([
    useCases.listRaffleEntries(admin.id, { query, page }),
    useCases.listRaffleWinners(admin.id),
    isRaffleOpenNow(),
  ]);
  // Si el rol se perdió entre la verificación y la consulta, responde como página inexistente.
  if (!entries.ok || !winners.ok) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 md:py-10">
        <RaffleAdminPanel
          totalEntries={entries.total}
          confirmedEntries={entries.confirmed}
          page={entries.page}
          pageSize={entries.pageSize}
          query={query}
          entries={entries.entries.map((entry) => ({
            id: entry.id,
            fullName: entry.fullName,
            phone: entry.phone,
            username: entry.username ?? "",
            createdAtIso: entry.createdAt.toISOString(),
            confirmed: entry.confirmed,
          }))}
          winners={winners.winners.map((winner) => ({
            id: winner.id,
            fullName: winner.fullName,
            phone: winner.phone,
            username: winner.username,
            drawKind: winner.replacesWinnerId ? ("replacement" as const) : ("initial" as const),
            drawnAtIso: winner.createdAt.toISOString(),
            claimDeadlineIso: winner.claimDeadlineAt.toISOString(),
            status: winner.status,
            hasReplacement: winner.hasReplacement,
          }))}
          closed={!open}
          hasInitialDraw={winners.winners.some((winner) => winner.replacesWinnerId === null)}
          prizeCount={RAFFLE_PRIZE_COUNT}
          drawAction={drawRaffleAction}
          replacementAction={replacementAction}
          claimAction={claimAction}
          hrefs={{ base: RAFFLE_ADMIN_PATH }}
        />
      </main>
      <AppTabBar />
    </div>
  );
}
