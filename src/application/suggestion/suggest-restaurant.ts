import {
  validateRestaurantDetails,
  type RestaurantDetailsError,
  type RestaurantDetailsInput,
} from "@/domain/restaurant/details";
import { normalizedNameKey } from "@/domain/restaurant/similar-name";
import type { SuggestionQuota } from "@/application/ports/suggestion-quota";
import type { SuggestionRepository } from "@/application/ports/suggestion-repository";
import type { UserRepository } from "@/application/ports/user-repository";

export type SuggestRestaurantInput = RestaurantDetailsInput & { userId: string };

export type SuggestRestaurantError =
  | RestaurantDetailsError
  | "user_not_found"
  | "username_required"
  | "already_pending"
  | "rate_limited";

export type SuggestRestaurantResult = { ok: true } | { ok: false; error: SuggestRestaurantError };

/**
 * Envía una pollería a revisión (SPEC §4, reglas 3 y 7). Queda pendiente: no se publica hasta que un admin la apruebe.
 * El límite diario se gasta al final, para que un dato inválido o una sugerencia repetida no cuenten (FR-005).
 */
export function createSuggestRestaurant(deps: {
  users: UserRepository;
  suggestions: SuggestionRepository;
  quota: SuggestionQuota;
}) {
  return async function suggestRestaurant(input: SuggestRestaurantInput): Promise<SuggestRestaurantResult> {
    const validation = validateRestaurantDetails(input);
    if (!validation.ok) {
      return validation;
    }
    const { details } = validation;

    const user = await deps.users.findById(input.userId);
    if (!user) {
      return { ok: false, error: "user_not_found" };
    }
    if (user.username === null) {
      return { ok: false, error: "username_required" };
    }

    const nameKey = normalizedNameKey(details.name);
    const ownPending = await deps.suggestions.listPendingByUser(user.id);
    if (ownPending.some((item) => item.zone === details.zone && normalizedNameKey(item.name) === nameKey)) {
      return { ok: false, error: "already_pending" };
    }

    if (!(await deps.quota.consume(user.id))) {
      return { ok: false, error: "rate_limited" };
    }

    // Si otro envío igual entró mientras tanto, la base lo frena con su índice único.
    const created = await deps.suggestions.createIfAbsent({ userId: user.id, ...details });
    return created ? { ok: true } : { ok: false, error: "already_pending" };
  };
}
