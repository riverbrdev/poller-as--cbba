import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, KeyRound, LogOut, Mail, Star, UtensilsCrossed } from "lucide-react";
import type { MyProfile } from "@/application/user/get-my-profile";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { restaurantHref } from "@/components/navigation/routes";
import { PhotoImage } from "@/components/photo/photo-image";
import { ACCOUNT_TEXT, RANK_NAMES, SIGN_IN_METHOD_TEXT } from "./messages";
import { RankBadge } from "./rank-badge";
import { UserAvatar } from "./user-avatar";

const reviewDate = new Intl.DateTimeFormat("es-BO", { dateStyle: "medium", timeZone: "America/La_Paz" });

type ProfileCardProps = {
  profile: MyProfile;
  isAdmin: boolean;
  /** Server action que cierra la sesión. */
  signOut: () => Promise<void>;
  /** Sección de favoritos, entre el rango y las reseñas. */
  children?: ReactNode;
};

export function ProfileCard({ profile, isAdmin, signOut, children }: ProfileCardProps) {
  return (
    <div>
      <section aria-label="Datos del perfil" className="rounded-2xl border border-brand/20 bg-linear-to-br from-brand-soft via-white to-white p-5 shadow-card sm:p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <UserAvatar name={profile.name} avatarUrl={profile.avatarUrl} size="lg" className="size-20 rounded-2xl bg-linear-to-br from-brand to-brand-dark text-white ring-4 ring-white shadow-card md:size-24" />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl leading-tight font-extrabold tracking-tight wrap-anywhere md:text-3xl">{profile.name}</h2>
            {profile.username ? <p className="mt-2 text-sm font-semibold text-brand-ink wrap-anywhere">@{profile.username}</p> : null}
            <p className="mt-2 text-xs text-ink-muted">Comunidad ComiDeli</p>
          </div>
          <div className="w-full rounded-xl border border-brand/20 bg-white px-5 py-4 text-center shadow-soft sm:w-auto sm:min-w-36">
            <span className="block text-3xl font-extrabold text-brand-ink tabular-nums">{profile.validRatingCount}</span>
            <span className="mt-1 block text-[10px] font-bold uppercase tracking-wider text-ink-muted">Calificaciones válidas</span>
          </div>
        </div>

        <dl className="mt-6 grid gap-3 border-t border-brand/10 pt-5 sm:grid-cols-2">
          <ProfileField label={ACCOUNT_TEXT.emailLabel} icon={<Mail size={18} aria-hidden="true" />}>
            <span className="wrap-anywhere">{profile.email}</span>
          </ProfileField>
          <ProfileField label={ACCOUNT_TEXT.signInMethodLabel} icon={<KeyRound size={18} aria-hidden="true" />}>
            {SIGN_IN_METHOD_TEXT[profile.signInMethod]}
          </ProfileField>
        </dl>
      </section>

      <section aria-labelledby="my-rank-title" className="mt-8 rounded-2xl border border-brand/20 bg-white p-5 shadow-soft sm:p-6">
        <h2 id="my-rank-title" className="text-xl font-extrabold tracking-tight">Tu rango gastronómico</h2>
        <div className="mt-4 flex items-center gap-4">
          <RankBadge rank={profile.rank.id} />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-extrabold text-brand-ink">{RANK_NAMES[profile.rank.id]}</p>
            <p className="mt-1 text-sm text-ink-muted">{profile.rank.nextRankId ? `${profile.rank.remaining === 1 ? "Te falta 1 calificación válida" : `Te faltan ${profile.rank.remaining} calificaciones válidas`} para ${RANK_NAMES[profile.rank.nextRankId]}.` : "¡Alcanzaste el rango máximo!"}</p>
            <div role="progressbar" aria-label="Progreso hacia el siguiente rango" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(profile.rank.progressPercent)} className="mt-3 h-3 overflow-hidden rounded-full bg-brand-soft">
              <div className="h-full rounded-full bg-brand" style={{ width: `${profile.rank.progressPercent}%` }} />
            </div>
          </div>
        </div>
        {isAdmin ? <div className="mt-5 flex items-center gap-4 border-t border-line pt-5"><RankBadge rank="admin" /><div><p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Insignia honorífica</p><p className="mt-1 font-extrabold text-brand-ink">Administrador</p></div></div> : null}
      </section>

      {children}

      <section aria-labelledby="my-reviews-title" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="my-reviews-title" className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            {ACCOUNT_TEXT.myReviews}
            <span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-bold text-brand-ink tabular-nums">{profile.reviews.length}</span>
          </h2>
          <p className="text-xs text-ink-muted">Historial de opiniones y calificaciones</p>
        </div>
        {profile.reviews.length === 0 ? (
          <p className="mt-5 rounded-xl border border-line bg-white p-5 text-sm text-ink-muted">{ACCOUNT_TEXT.noReviews}</p>
        ) : (
          <ul className="mt-5 space-y-4">
            {profile.reviews.map((review) => (
              <li key={review.id} className="overflow-hidden rounded-2xl border border-brand/20 bg-white">
                <div className="flex items-center justify-between gap-4 border-l-4 border-brand bg-brand-soft p-5 sm:p-6">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl bg-photo-placeholder">
                      {review.restaurantPhotoUrl ? <PhotoImage src={review.restaurantPhotoUrl} alt={`Foto de ${review.restaurantName}`} sizes="4rem" className="object-cover" /> : <span aria-hidden="true" className="grid h-full place-items-center text-brand-ink/60"><UtensilsCrossed className="size-6" /></span>}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg leading-snug font-extrabold tracking-tight wrap-anywhere sm:text-xl">{review.restaurantStatus === "active" ? <Link className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2" href={restaurantHref({ category: review.restaurantCategory, slug: review.restaurantSlug })}>{review.restaurantName}</Link> : review.restaurantName}</h3>
                      <p className="mt-1 text-xs font-semibold text-brand-ink">{CATEGORY_TEXT[review.restaurantCategory].name}</p>
                      <time dateTime={review.createdAt} className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                        <CalendarDays size={14} className="shrink-0 text-brand-ink" aria-hidden="true" />
                        {reviewDate.format(new Date(review.createdAt))}
                      </time>
                      {review.restaurantStatus !== "active" || review.ratingStatus !== "visible" ? <p className="mt-2 text-xs font-semibold text-ink-muted">No cuenta para tu rango</p> : null}
                    </div>
                  </div>
                  <div className="shrink-0 rounded-xl bg-brand-ink px-3 py-3 text-center text-white sm:px-4">
                    <span className="mb-1 flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider">
                      <Star size={12} className="fill-current" aria-hidden="true" />
                      Tu nota
                    </span>
                    <span className="text-2xl leading-none font-extrabold tabular-nums sm:text-3xl">{review.overall.toFixed(1)}<span className="text-xs font-semibold">/10</span></span>
                  </div>
                </div>
                {review.comment && (
                  <div className="border-t border-brand/10 p-5 sm:p-6">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-brand-ink">Tu comentario</p>
                    <p className="text-base leading-7 wrap-anywhere whitespace-pre-wrap">{review.comment}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 flex flex-col border-t border-line pt-5 sm:items-end">
        <form action={signOut}>
          <button type="submit" className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-brand/30 bg-white px-6 text-sm font-bold text-brand-ink transition-colors hover:bg-brand-soft sm:w-auto">
            <LogOut size={16} aria-hidden="true" />
            {ACCOUNT_TEXT.signOut}
          </button>
        </form>
      </div>
    </div>
  );
}

function ProfileField({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-brand/10 bg-white p-4 shadow-soft">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">{icon}</span>
      <div className="min-w-0">
        <dt className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">{label}</dt>
        <dd className="text-sm font-semibold">{children}</dd>
      </div>
    </div>
  );
}
