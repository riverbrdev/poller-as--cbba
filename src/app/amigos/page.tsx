import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { mutateFriendshipAction } from "@/app/_actions/friendships";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { friendshipSearchParamsSchema } from "@/app/_lib/friendship-schemas";
import { friendshipsEnabled } from "@/app/_lib/friendships-enabled";
import { FriendsView } from "@/components/friends/friends-view";
import { ParticipateLink } from "@/components/home/site-header";
import { FRIENDS_HREF, FRIEND_SEARCH_HREF } from "@/components/navigation/routes";
import { auth } from "@/composition/auth";
import { rateLimiters, useCases } from "@/composition/container";

export const metadata: Metadata = { title: "Amigos · ComiDeli", robots: { index: false, follow: false } };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function FriendsPage({ searchParams }: Props) {
  return <div className="flex min-h-screen flex-col bg-cream text-ink"><SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} /><main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6"><Suspense fallback={<div className="h-64 animate-pulse rounded-2xl border border-line bg-white" aria-hidden="true" />}><FriendsContent searchParams={searchParams} /></Suspense></main><AppTabBar /></div>;
}

async function FriendsContent({ searchParams }: Props) {
  await connection();
  if (!friendshipsEnabled()) notFound();
  const { tab, q, offset } = friendshipSearchParamsSchema.parse(await searchParams);
  const callbackUrl = encodeURIComponent(tab === "search" ? FRIEND_SEARCH_HREF : FRIENDS_HREF);
  const session = await auth();
  if (!session?.user.id) redirect(`/login?callbackUrl=${callbackUrl}`);
  if (!session.user.username) redirect(`/onboarding/username?callbackUrl=${callbackUrl}`);
  const userId = session.user.id;
  const incoming = await useCases.countIncomingFriendships(userId);
  if (incoming === null) redirect(`/login?callbackUrl=${callbackUrl}`);
  const prefix = q.trim().replace(/^@/, "");
  const validSearch = /^[a-zA-Z0-9_]{3,20}$/.test(prefix);
  let notice: string | undefined;
  if (tab === "search" && q && !validSearch) notice = "Usa entre 3 y 20 letras, números o guiones bajos.";
  if (tab === "search" && validSearch) {
    const limit = await rateLimiters.friendshipSearch.limit(`user:${userId}`);
    if (!limit.success) notice = "Demasiadas búsquedas. Inténtalo más tarde.";
  }
  const page = notice ? { people: [], hasMore: false } : await useCases.listFriendshipPeople(userId, tab, q, offset);
  if (!page) redirect(`/login?callbackUrl=${callbackUrl}`);
  return <FriendsView tab={tab} query={q} page={page} offset={offset} incoming={incoming} action={mutateFriendshipAction} notice={notice} />;
}
