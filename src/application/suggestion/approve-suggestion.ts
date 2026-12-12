import {
  validateRestaurantDetails,
  type RestaurantDetailsError,
  type RestaurantDetailsInput,
} from "@/domain/restaurant/details";
import { slugCandidates } from "@/domain/restaurant/slug";
import type { AdminAccess } from "@/application/admin/get-admin-access";
import type { SuggestionRepository } from "@/application/ports/suggestion-repository";

export type ApproveSuggestionInput = RestaurantDetailsInput & { adminUserId: string; suggestionId: string };

export type ApproveSuggestionError = RestaurantDetailsError | "not_admin" | "already_reviewed" | "slug_unavailable";

export type ApproveSuggestionResult = { ok: true; slug: string } | { ok: false; error: ApproveSuggestionError };

/**
 * Publica una pollería sugerida, con los datos que el admin haya corregido (SPEC §4, regla 3).
 * Lo que envió la persona no se modifica: las correcciones van solo a la pollería (FR-012).
 */
export function createApproveSuggestion(deps: {
  suggestions: SuggestionRepository;
  getAdminAccess: (userId: string) => Promise<AdminAccess>;
}) {
  return async function approveSuggestion(input: ApproveSuggestionInput): Promise<ApproveSuggestionResult> {
    const access = await deps.getAdminAccess(input.adminUserId);
    if (!access.ok) {
      return { ok: false, error: "not_admin" };
    }

    const validation = validateRestaurantDetails(input);
    if (!validation.ok) {
      return validation;
    }
    const { details } = validation;

    // La base decide si un slug está libre: consultarlo antes dejaría un hueco entre la consulta y el alta.
    for (const slug of slugCandidates(details.name, details.zone)) {
      const outcome = await deps.suggestions.approve({
        suggestionId: input.suggestionId,
        reviewerId: input.adminUserId,
        restaurant: { ...details, slug },
      });
      if (outcome === "approved") {
        return { ok: true, slug };
      }
      if (outcome === "already_reviewed") {
        return { ok: false, error: "already_reviewed" };
      }
    }
    return { ok: false, error: "slug_unavailable" };
  };
}
