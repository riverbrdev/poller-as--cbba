import type { RatingScores } from "@/domain/rating/criteria";
import type { FoodCategory } from "@/domain/restaurant/category";

/** Filtros de la lista de reseñas. */
export type ReviewFilter = "all" | "featured" | "with-comment";

/**
 * Reseña interna del repositorio. El correo candidato es privado y solo se usa
 * en el servidor para comprobar la lista de administradores; nunca sale en el DTO.
 * `comment` ya viene `null` si el comentario fue ocultado por moderación (comment_status = 'hidden').
 */
export type ReviewRow = {
  id: string;
  restaurantId: string;
  authorUsername: string | null;
  authorAvatarUrl: string | null;
  authorValidRatingCount: number;
  /** Solo para una cuenta admin de Google con username; no es información pública. */
  authorAdminCandidateEmail: string | null;
  scores: RatingScores;
  comment: string | null;
  helpfulCount: number;
  createdAt: Date;
};

export type ReviewCounts = { all: number; withComment: number; featured: number };

/** Historial privado del autor, incluidas las reseñas ocultas en la vista pública. */
export type PersonalReviewRow = {
  id: string;
  restaurantName: string;
  restaurantSlug: string;
  restaurantPhotoUrl: string | null;
  restaurantCategory: FoodCategory;
  restaurantStatus: "active" | "hidden";
  ratingStatus: "visible" | "hidden";
  scores: RatingScores;
  comment: string | null;
  createdAt: Date;
};

export interface PersonalReviewReader {
  listByAuthor(userId: string): Promise<PersonalReviewRow[]>;
}

/** Lo que necesita el caso de uso "Útil" de una reseña. `authorId` nunca sale al cliente. */
export type PublicReviewRef = {
  id: string;
  restaurantId: string;
  authorId: string;
  hasVisibleComment: boolean;
};

/**
 * Puerto: lo implementa infrastructure/.
 * Solo votos con status 'visible' de pollerías 'active'. Orden estable, siempre terminando en `id DESC`:
 * - all: created_at DESC
 * - with-comment: comentario no nulo y visible; created_at DESC
 * - featured: como with-comment y con al menos una marca "Útil"; marcas DESC, created_at DESC
 */
export interface ReviewRepository {
  list(args: { restaurantId: string; filter: ReviewFilter; limit: number }): Promise<ReviewRow[]>;
  counts(restaurantId: string): Promise<ReviewCounts>;
  /** La reseña si es pública (voto 'visible' de pollería 'active'); si no, null. */
  findPublicById(ratingId: string): Promise<PublicReviewRef | null>;
}
