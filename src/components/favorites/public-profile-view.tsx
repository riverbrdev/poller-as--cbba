import Link from "next/link";
import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import type { PublicProfile } from "@/application/user/get-public-profile";
import { REVIEW_BADGE_NAMES } from "@/components/account/messages";
import { RankBadge } from "@/components/account/rank-badge";
import { cn } from "@/components/lib/utils";
import { RANKING_HREF } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import { FavoriteSummary } from "./favorite-summary";
import { PUBLIC_PROFILE_TEXT as TEXT } from "./messages";

export function PublicProfileView({ profile, friendshipControl }: { profile: PublicProfile; friendshipControl?: ReactNode }) {
  return (
    <>
      <section className="rounded-2xl border border-brand/20 bg-linear-to-br from-brand-soft via-white to-white p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h1 className="min-w-0 text-2xl leading-tight font-black tracking-tight wrap-anywhere sm:text-3xl">@{profile.username}</h1>
          <p className="text-sm text-ink-muted">
            <strong className="mr-1 text-2xl font-extrabold text-brand-ink tabular-nums">{profile.validRatingCount}</strong>
            {TEXT.ratings(profile.validRatingCount)}
          </p>
        </div>
        <ul aria-label={TEXT.badges} className="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-t border-brand/10 pt-4">
          {profile.badges.map((badge) => (
            <li key={badge} className="flex items-center gap-3">
              <RankBadge rank={badge} />
              <span className="text-sm leading-tight font-extrabold text-brand-ink">{REVIEW_BADGE_NAMES[badge]}</span>
            </li>
          ))}
        </ul>
        {friendshipControl && <div className="mt-4 border-t border-brand/10 pt-4">{friendshipControl}</div>}
      </section>

      {!profile.favoritesPublic ? (
        <Notice title={TEXT.privateTitle} lead={TEXT.privateLead} locked />
      ) : profile.favorites.length === 0 ? (
        <Notice title={TEXT.emptyTitle} lead={TEXT.emptyLead} />
      ) : (
        <section aria-labelledby="public-favorites-title" className="mt-8">
          <h2 id="public-favorites-title" className="text-xl font-extrabold tracking-tight">{TEXT.favoritesTitle}</h2>
          <ul className="mt-4 space-y-3">
            {profile.favorites.map((favorite) => (
              <li key={favorite.restaurantId} className="flex rounded-2xl border border-line bg-white p-3 shadow-soft sm:p-4">
                <FavoriteSummary restaurant={favorite} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Notice({ title, lead, locked = false }: { title: string; lead: string; locked?: boolean }) {
  return (
    <section className="mt-8 rounded-2xl border border-line bg-white p-6 text-center">
      {locked ? <Lock aria-hidden="true" className="mx-auto mb-2 size-6 text-brand-ink" /> : null}
      <h2 className="font-extrabold">{title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{lead}</p>
      <Link href={RANKING_HREF} className={cn(buttonVariants({ variant: "brand", size: "touch" }), "mt-4")}>
        {TEXT.ranking}
      </Link>
    </section>
  );
}
