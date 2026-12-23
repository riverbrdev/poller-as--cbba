import { loadRaffleProgress } from "@/app/_data/raffle-notice";
import { RaffleNotice } from "@/components/raffle/raffle-notice";
import { getRaffleNoticeContent, isFromRaffle, RAFFLE_FROM_PARAM } from "@/components/raffle/notice-state";

type RaffleNoticeGateProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Aviso del sorteo para el ranking y el detalle. Va dentro de <Suspense fallback={null}>: lee hora, sesión y parámetros. */
export async function RaffleNoticeGate({ searchParams }: RaffleNoticeGateProps) {
  const progress = await loadRaffleProgress();
  if (!progress) return null;
  const fromRaffle = isFromRaffle((await searchParams)[RAFFLE_FROM_PARAM]);
  const content = getRaffleNoticeContent(progress.hasRating, progress.hasComment, fromRaffle);
  return content ? <RaffleNotice content={content} /> : null;
}
