import type { Metadata } from "next";
import Link from "next/link";
import { mutateFriendshipAction } from "@/app/_actions/friendships";
import { friendshipsEnabled } from "@/app/_lib/friendships-enabled";
import { FriendshipControls } from "@/components/friends/friendship-controls";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { getPublicProfile } from "@/app/_data/public-profile";
import { RANK_NAMES } from "@/components/account/messages";
import { PUBLIC_PROFILE_TEXT } from "@/components/favorites/messages";
import { PublicProfileView } from "@/components/favorites/public-profile-view";
import { publicProfileHref } from "@/components/favorites/public-profile-href";
import { SiteFooter } from "@/components/home/site-footer";
import { ParticipateLink } from "@/components/home/site-header";

type PublicProfilePageProps = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: PublicProfilePageProps): Promise<Metadata> {
  const profile = await getPublicProfile((await params).username);
  // Perfiles de personas: se pueden compartir, pero no se indexan.
  const robots = { index: false, follow: false };
  if (!profile) {
    return { title: `${PUBLIC_PROFILE_TEXT.notFoundTitle} · ComiDeli`, robots };
  }
  const title = `@${profile.username} en ComiDeli`;
  const description = `${RANK_NAMES[profile.rank.id]} · ${profile.validRatingCount} ${PUBLIC_PROFILE_TEXT.ratings(profile.validRatingCount)} en ComiDeli, dónde comer en Cochabamba.`;
  const url = publicProfileHref(profile.username);
  return {
    title,
    description,
    robots,
    openGraph: { title, description, url, type: "profile", locale: "es_BO", siteName: "ComiDeli", images: [{ url: "/opengraph-image", alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
  };
}

export default function PublicProfilePage({ params }: PublicProfilePageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 md:py-10">
        <Suspense fallback={<div aria-hidden="true" className="h-96 animate-pulse rounded-2xl border border-line bg-white" />}>
          <PublicProfile params={params} />
        </Suspense>
      </main>
      <SiteFooter />
      {/* La barra lee la ruta, que aquí solo se conoce al pedir la página. */}
      <Suspense fallback={null}>
        <AppTabBar />
      </Suspense>
    </div>
  );
}

async function PublicProfile({ params }: PublicProfilePageProps) {
  const profile = await getPublicProfile((await params).username);
  if (!profile) {
    notFound();
  }
  return <PublicProfileView profile={profile} friendshipControl={friendshipsEnabled() ? await getFriendshipControl(profile.username) : undefined} />;
}

async function getFriendshipControl(username: string) {
  const session = await auth();
  const callback = encodeURIComponent(publicProfileHref(username));
  if (!session?.user.id) return <Link href={`/login?callbackUrl=${callback}`} className="inline-flex min-h-11 items-center rounded-xl border border-line bg-white px-4 text-sm font-bold text-brand-ink">Inicia sesión para añadir amigos</Link>;
  if (!session.user.username) return <Link href={`/onboarding/username?callbackUrl=${callback}`} className="inline-flex min-h-11 items-center rounded-xl border border-line bg-white px-4 text-sm font-bold text-brand-ink">Elige tu usuario para añadir amigos</Link>;
  const state = await useCases.getFriendshipState(session.user.id, username);
  return state === null ? undefined : <FriendshipControls username={username} state={state} action={mutateFriendshipAction} />;
}
