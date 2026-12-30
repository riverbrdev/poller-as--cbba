import type {
  FavoriteRepository,
  FavoriteRow,
  FavoritesVisibilityRepository,
} from "@/application/ports/favorite-repository";
import type { PersonalReviewReader } from "@/application/ports/review-repository";
import type { UserRecord, UserRepository } from "@/application/ports/user-repository";
import { isAllowlistedEmail, type AdminAllowlist } from "@/domain/user/admin";
import { getGastronomicRank, type GastronomicRank } from "@/domain/user/gastronomic-rank";
import { getPublicReviewBadges, type PublicReviewBadgeId } from "@/domain/user/public-review-badges";
import { normalizeUsername, validateUsername } from "@/domain/user/username";
import { isValidRatingForRank } from "@/domain/user/valid-rating";

export type PublicFavorite = Omit<FavoriteRow, "scores">;

/** Lo único que se publica de una cuenta: nunca id, correo, nombre, foto ni historial de calificaciones. */
export type PublicProfile = {
  username: string;
  badges: PublicReviewBadgeId[];
  validRatingCount: number;
  rank: GastronomicRank;
} & ({ favoritesPublic: true; favorites: PublicFavorite[] } | { favoritesPublic: false });

// La misma comprobación que la insignia de las reseñas: rol, cuenta de Google y correo aún autorizado.
const isAuthorizedAdmin = (user: UserRecord, adminEmails: AdminAllowlist) =>
  user.role === "admin" && user.googleId !== null && isAllowlistedEmail(user.email, adminEmails);

// Se arma campo por campo para que las notas del dueño no puedan colarse.
const toPublicFavorite = (row: FavoriteRow): PublicFavorite => ({
  restaurantId: row.restaurantId,
  slug: row.slug,
  name: row.name,
  zone: row.zone,
  category: row.category,
  photoUrl: row.photoUrl,
});

export function createGetPublicProfile(deps: {
  users: UserRepository;
  reviews: PersonalReviewReader;
  favorites: FavoriteRepository;
  visibility: FavoritesVisibilityRepository;
  adminEmails: AdminAllowlist;
}) {
  /** `username` viene de la URL: sin distinguir mayúsculas; null si es inválido o no existe. */
  return async function getPublicProfile(username: string): Promise<PublicProfile | null> {
    if (!validateUsername(username).valid) {
      return null;
    }
    const user = await deps.users.findByUsername(normalizeUsername(username));
    if (!user?.username) {
      return null;
    }
    const [reviews, isPublic] = await Promise.all([
      deps.reviews.listByAuthor(user.id),
      deps.visibility.isPublic(user.id),
    ]);
    const validRatingCount = reviews.filter(isValidRatingForRank).length;
    const profile = {
      username: user.username,
      badges: getPublicReviewBadges({
        validRatingCount,
        isAdmin: isAuthorizedAdmin(user, deps.adminEmails),
        isInfluencer: false,
      }),
      validRatingCount,
      rank: getGastronomicRank(validRatingCount),
    };
    // Lista privada: ni siquiera se consulta.
    if (!isPublic) {
      return { ...profile, favoritesPublic: false };
    }
    const favorites = await deps.favorites.listActive(user.id);
    return { ...profile, favoritesPublic: true, favorites: favorites.map(toPublicFavorite) };
  };
}
