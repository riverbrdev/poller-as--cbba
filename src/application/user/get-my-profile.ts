import type { FavoritesVisibilityRepository } from "@/application/ports/favorite-repository";
import type { PersonalReviewReader, PersonalReviewRow } from "@/application/ports/review-repository";
import { overallScore } from "@/domain/rating/criteria";
import { getGastronomicRank, type GastronomicRank } from "@/domain/user/gastronomic-rank";
import type { UserRecord, UserRepository } from "@/application/ports/user-repository";
import { isValidRatingForRank } from "@/domain/user/valid-rating";

export type SignInMethod = "google" | "password";

export type PersonalReview = Omit<PersonalReviewRow, "scores" | "createdAt"> & {
  overall: number;
  createdAt: string;
};

/** Lo que la pantalla "Mi perfil" puede mostrar. Nunca incluye el hash de la contraseña ni el id de Google. */
export type MyProfile = {
  name: string;
  username: string | null;
  email: string;
  avatarUrl: string | null;
  signInMethod: SignInMethod;
  validRatingCount: number;
  rank: GastronomicRank;
  reviews: PersonalReview[];
  /** Si sus favoritos se ven en el perfil público. */
  favoritesPublic: boolean;
};

// Una cuenta creada con Google guarda su googleId; una de correo y contraseña, no.
const signInMethodOf = (user: UserRecord): SignInMethod => (user.googleId ? "google" : "password");

export function createGetMyProfile(deps: {
  users: UserRepository;
  reviews: PersonalReviewReader;
  visibility: FavoritesVisibilityRepository;
}) {
  return async function getMyProfile(userId: string): Promise<MyProfile | null> {
    const user = await deps.users.findById(userId);
    if (!user) {
      return null;
    }
    const [reviews, favoritesPublic] = await Promise.all([
      deps.reviews.listByAuthor(user.id),
      deps.visibility.isPublic(user.id),
    ]);
    const validRatingCount = reviews.filter(isValidRatingForRank).length;
    return {
      name: user.name,
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl,
      signInMethod: signInMethodOf(user),
      validRatingCount,
      favoritesPublic: favoritesPublic ?? false,
      rank: getGastronomicRank(validRatingCount),
      reviews: reviews.map(({ scores, createdAt, ...review }) => ({
        ...review,
        overall: overallScore(scores) ?? 0,
        createdAt: createdAt.toISOString(),
      })),
    };
  };
}
