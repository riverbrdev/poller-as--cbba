import { cacheLife, cacheTag } from "next/cache";
import type { PanettoneVoting } from "@/application/panettone/get-panettone-voting";
import type { PanettoneVoteAccess, PanettoneVoteCard, PanettoneCardData } from "@/components/christmas/panettone-card";
import { CHRISTMAS_PAGE_TEXT } from "@/components/christmas/messages";
import type { PanettoneVotingResult } from "@/domain/panettone/votes";
import { useCases } from "@/composition/container";

/** Etiqueta de caché del resumen público: un upvote la invalida para que la home muestre el resultado al día. */
export const PANETTONE_VOTES_CACHE_TAG = "panettone-votes";

/** Resumen público de la votación para el banner de la home (sin datos del usuario). */
export async function getPanettoneSummary(): Promise<PanettoneVotingResult> {
  "use cache";
  cacheLife({ stale: 0, revalidate: 15, expire: 60 });
  cacheTag(PANETTONE_VOTES_CACHE_TAG);
  return useCases.getPanettoneVoting();
}

export type PanettoneVotingView = {
  cards: PanettoneVoteCard[];
  total: number;
  leaderName: string | null;
  tied: boolean;
  myChoiceName: string | null;
  accessNotice: string | null;
};

/** Convierte el resultado del caso de uso en lo que pintan las tarjetas (ordenado por votos). */
export function buildPanettoneVotingView(args: {
  voting: PanettoneVoting;
  panettones: readonly PanettoneCardData[];
  access: PanettoneVoteAccess;
  loginHref: string;
  usernameHref: string;
}): PanettoneVotingView {
  const { voting, panettones, access, loginHref, usernameHref } = args;
  const ordered = panettones
    .map((panettone, index) => ({ panettone, index, votes: voting.counts[panettone.slug] ?? 0 }))
    .sort((a, b) => b.votes - a.votes || a.index - b.index);

  const cards: PanettoneVoteCard[] = ordered.map((item, position) => ({
    panettone: item.panettone,
    votes: item.votes,
    percentage: voting.percentages[item.panettone.slug] ?? 0,
    rank: position + 1,
    isLeader: voting.leader === item.panettone.slug,
    isMyChoice: voting.myChoice === item.panettone.slug,
    hasVotedElsewhere: voting.myChoice !== null && voting.myChoice !== item.panettone.slug,
    access,
    loginHref,
    usernameHref,
  }));

  const leaderName = ordered.find((item) => item.panettone.slug === voting.leader)?.panettone.name ?? null;
  const myChoiceName = ordered.find((item) => item.panettone.slug === voting.myChoice)?.panettone.name ?? null;
  const accessNotice =
    myChoiceName !== null
      ? null
      : access === "login"
        ? CHRISTMAS_PAGE_TEXT.loginNotice
        : access === "username"
          ? CHRISTMAS_PAGE_TEXT.usernameNotice
          : null;

  return {
    cards,
    total: voting.total,
    leaderName,
    tied: voting.total > 0 && voting.leader === null,
    myChoiceName,
    accessNotice,
  };
}
