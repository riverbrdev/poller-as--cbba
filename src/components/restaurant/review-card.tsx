import type { ReactNode } from "react";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import type { Review } from "@/application/rating/list-restaurant-reviews";
import { criteriaFor } from "@/domain/rating/criteria";
import type { FoodCategory } from "@/domain/restaurant/category";
import { initialsFrom } from "@/components/account/initials";
import { REVIEW_BADGE_NAMES } from "@/components/account/messages";
import { RankBadge } from "@/components/account/rank-badge";
import { PUBLIC_PROFILE_TEXT } from "@/components/favorites/messages";
import { publicProfileHref } from "@/components/favorites/public-profile-href";
import { REVIEW_TEXT } from "./messages";
import { RelativeTime } from "./relative-time";
import { MyReviewBadge } from "./viewer-state";

type ReviewCardProps = {
  review: Review;
  category: FoodCategory;
  /** Botón "Útil" (solo reseñas con comentario visible). */
  helpfulSlot?: ReactNode;
};

/** Una reseña: @usuario, fecha, nota del voto, las 4 notas y el comentario. Nunca nombre ni correo. */
export function ReviewCard({ review, category, helpfulSlot }: ReviewCardProps) {
  const { username, hasUsername, avatarUrl, badges } = review.author;
  const overall = review.overall.toFixed(1);

  return (
    <article id={`resena-${review.id}`} className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-sm font-extrabold text-brand-ink">
            {avatarUrl ? (
              <Image src={avatarUrl} alt={REVIEW_TEXT.avatarAlt(username)} fill sizes="2.5rem" className="object-cover" />
            ) : (
              <span aria-hidden="true">{initialsFrom(username)}</span>
            )}
          </span>
          <div className="min-w-0">
            {/* 44px de zona táctil sin estirar la cabecera: el margen negativo compensa el alto. */}
            {hasUsername ? (
              <Link
                href={publicProfileHref(username)}
                aria-label={PUBLIC_PROFILE_TEXT.profileLink(username)}
                className="-my-3 flex min-h-11 w-fit max-w-full min-w-11 items-center text-sm font-extrabold text-ink underline-offset-4 hover:underline"
              >
                <span className="truncate">@{username}</span>
              </Link>
            ) : (
              // Sin @usuario no hay perfil: enlazar "Usuario" llevaría a la cuenta de otra persona.
              <p className="truncate text-sm font-extrabold text-ink">{username}</p>
            )}
            <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <ul className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                {badges.map((badge) => (
                  <li key={badge} className="flex min-w-0 items-center gap-1 text-[11px] leading-tight font-medium text-ink-muted">
                    <RankBadge rank={badge} size="compact" />
                    <span>{REVIEW_BADGE_NAMES[badge]}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] leading-tight text-ink-muted">
                <RelativeTime iso={review.createdAt} />
              </p>
            </div>
          </div>
        </div>
        <p
          className="flex shrink-0 items-center gap-1 rounded-lg bg-brand-soft px-2 py-1 text-base font-extrabold text-brand-ink"
          aria-label={REVIEW_TEXT.overallLabel(overall)}
        >
          <Star size={15} className="fill-current" aria-hidden="true" />
          {overall}
        </p>
      </header>

      <Suspense fallback={null}>
        <div className="mt-2 empty:hidden">
          <MyReviewBadge ratingId={review.id} />
        </div>
      </Suspense>

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {criteriaFor(category).map((criterion) => (
          <li key={criterion.key} className="rounded-md bg-surface-soft px-2 py-0.5 text-xs text-ink-muted">
            {criterion.shortTitle}: <strong className="font-extrabold text-ink">{review.scores[criterion.key]}/10</strong>
          </li>
        ))}
      </ul>

      {review.comment ? (
        <p className="mt-3 text-sm leading-6 text-ink break-words [overflow-wrap:anywhere]">{review.comment}</p>
      ) : null}

      {helpfulSlot ? <div className="mt-3 border-t border-line pt-3">{helpfulSlot}</div> : null}
    </article>
  );
}
