import type { RestaurantDetails } from "@/domain/restaurant/details";

export type NewSuggestion = RestaurantDetails & { userId: string };

/** Sugerencia que espera revisión. `suggestedBy` es el `@usuario`: nunca su nombre ni su correo (FR-019). */
export type PendingSuggestionRecord = {
  id: string;
  name: string;
  zone: string;
  address: string;
  mapsUrl: string | null;
  createdAt: Date;
  suggestedBy: string;
};

/** Pollería que nace de una sugerencia, con los datos finales del admin. */
export type SuggestionApproval = {
  suggestionId: string;
  reviewerId: string;
  restaurant: RestaurantDetails & { slug: string; photoUrl: string | null };
};

export type ApproveOutcome = "approved" | "already_reviewed" | "slug_taken";

/** Puerto: lo implementa infrastructure/. */
export interface SuggestionRepository {
  /** Guarda la sugerencia como pendiente. `false` si esa persona ya tiene una pendiente igual (nombre y zona). */
  createIfAbsent(suggestion: NewSuggestion): Promise<boolean>;
  /** Pendientes de una persona, para avisarle que ya sugirió esa pollería. */
  listPendingByUser(userId: string): Promise<{ name: string; zone: string }[]>;
  /** Todas las pendientes, de la más antigua a la más nueva. */
  listPending(): Promise<PendingSuggestionRecord[]>;
  /**
   * Publica la pollería y cierra la sugerencia en una sola operación: o pasan las dos cosas o ninguna (FR-013).
   * Con `slug_taken` nada cambió, así que se puede reintentar con otro slug.
   */
  approve(approval: SuggestionApproval): Promise<ApproveOutcome>;
  /** `false` si ya estaba revisada o no existe. */
  reject(suggestionId: string, reviewerId: string): Promise<boolean>;
}
