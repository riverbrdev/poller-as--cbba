import type { RatingScores } from "@/domain/rating/criteria";
import type { FoodCategory } from "@/domain/restaurant/category";

/** Local guardado, con las notas de la calificación del dueño de la lista (null si no lo calificó). */
export type FavoriteRow = {
  restaurantId: string;
  slug: string;
  name: string;
  zone: string;
  category: FoodCategory;
  photoUrl: string | null;
  scores: RatingScores | null;
};

/** Puerto: lo implementa infrastructure/. */
export interface FavoriteRepository {
  /** Guarda si el local existe y está activo (guardar dos veces no falla). Si no, devuelve false. */
  addIfRestaurantActive(userId: string, restaurantId: string): Promise<boolean>;
  remove(userId: string, restaurantId: string): Promise<void>;
  has(userId: string, restaurantId: string): Promise<boolean>;
  /** Solo locales `active`, del guardado más reciente al más antiguo. */
  listActive(userId: string): Promise<FavoriteRow[]>;
}

/** Si la lista de favoritos de una cuenta se ve en su perfil público. */
export interface FavoritesVisibilityRepository {
  /** `null` si la cuenta no existe. */
  isPublic(userId: string): Promise<boolean | null>;
  /** Devuelve false si la cuenta no existe. */
  setPublic(userId: string, isPublic: boolean): Promise<boolean>;
}
