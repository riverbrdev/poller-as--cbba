import type { ReviewCounts, ReviewFilter, ReviewRepository, ReviewRow } from "@/application/ports/review-repository";
import { overallScore, type RatingScores } from "@/domain/rating/criteria";
import { isAllowlistedEmail, type AdminAllowlist } from "@/domain/user/admin";
import { getPublicReviewBadges, type PublicReviewBadgeId } from "@/domain/user/public-review-badges";

/** Reseñas por tanda (botón "Cargar más") y máximo que se muestra de una vez. */
export const REVIEWS_PAGE_SIZE = 10;
export const REVIEWS_MAX_VISIBLE = 200;

/** Si un usuario no tuviera @usuario (no debería: calificar lo exige), se muestra esto y nunca su nombre. */
export const FALLBACK_USERNAME = "Usuario";

/** Reseña pública: identidad visible e insignias, sin datos privados del autor. */
export type Review = {
  id: string;
  author: { username: string; hasUsername: boolean; avatarUrl: string | null; badges: PublicReviewBadgeId[] };
  scores: RatingScores;
  /** Promedio simple de los 4 criterios del voto, con 1 decimal. */
  overall: number;
  comment: string | null;
  helpfulCount: number;
  /** ISO 8601. La pantalla lo convierte en "Hace 2 días". */
  createdAt: string;
};

export type ReviewList = { reviews: Review[]; counts: ReviewCounts; hasMore: boolean };

function toReview(row: ReviewRow, adminEmails: AdminAllowlist): Review {
  return {
    id: row.id,
    author: {
      username: row.authorUsername ?? FALLBACK_USERNAME,
      hasUsername: Boolean(row.authorUsername),
      avatarUrl: row.authorAvatarUrl,
      badges: getPublicReviewBadges({
        validRatingCount: row.authorValidRatingCount,
        isAdmin: row.authorAdminCandidateEmail !== null && isAllowlistedEmail(row.authorAdminCandidateEmail, adminEmails),
        isInfluencer: false,
      }),
    },
    scores: row.scores,
    overall: overallScore(row.scores) ?? 0,
    comment: row.comment,
    helpfulCount: row.helpfulCount,
    createdAt: row.createdAt.toISOString(),
  };
}

const clampLimit = (limit: number) =>
  Math.min(REVIEWS_MAX_VISIBLE, Math.max(REVIEWS_PAGE_SIZE, Number.isFinite(limit) ? Math.floor(limit) : REVIEWS_PAGE_SIZE));

/** Reseñas visibles de una pollería, por tandas, con los conteos de cada filtro. */
export function createListRestaurantReviews(deps: { reviews: ReviewRepository; adminEmails: AdminAllowlist }) {
  return async function listRestaurantReviews(args: {
    restaurantId: string;
    filter: ReviewFilter;
    limit: number;
  }): Promise<ReviewList> {
    const limit = clampLimit(args.limit);
    // Se pide una de más para saber si quedan reseñas sin mostrar.
    const [rows, counts] = await Promise.all([
      deps.reviews.list({ restaurantId: args.restaurantId, filter: args.filter, limit: limit + 1 }),
      deps.reviews.counts(args.restaurantId),
    ]);
    return {
      reviews: rows.slice(0, limit).map((row) => toReview(row, deps.adminEmails)),
      counts,
      hasMore: rows.length > limit,
    };
  };
}
