import type { FavoriteRepository, FavoriteRow } from "@/application/ports/favorite-repository";
import { overallScore } from "@/domain/rating/criteria";

/** `myScore` es el promedio de los 4 criterios de mi calificación; null = "Por probar". */
export type MyFavorite = Omit<FavoriteRow, "scores"> & { myScore: number | null };

export function createListMyFavorites(deps: { favorites: FavoriteRepository }) {
  return async function listMyFavorites(userId: string): Promise<MyFavorite[]> {
    const rows = await deps.favorites.listActive(userId);
    return rows.map(({ scores, ...restaurant }) => ({
      ...restaurant,
      myScore: scores ? overallScore(scores) : null,
    }));
  };
}
