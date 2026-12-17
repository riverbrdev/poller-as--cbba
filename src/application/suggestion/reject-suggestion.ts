import type { AdminAccess } from "@/application/admin/get-admin-access";
import type { SuggestionRepository } from "@/application/ports/suggestion-repository";

export type RejectSuggestionResult = { ok: true } | { ok: false; error: "not_admin" | "already_reviewed" };

/** Descarta una sugerencia sin publicar nada. Solo para admins, y solo vale la primera decisión (FR-014 a FR-016). */
export function createRejectSuggestion(deps: {
  suggestions: SuggestionRepository;
  getAdminAccess: (userId: string) => Promise<AdminAccess>;
}) {
  return async function rejectSuggestion(input: {
    adminUserId: string;
    suggestionId: string;
  }): Promise<RejectSuggestionResult> {
    const access = await deps.getAdminAccess(input.adminUserId);
    if (!access.ok) {
      return { ok: false, error: "not_admin" };
    }
    const rejected = await deps.suggestions.reject(input.suggestionId, input.adminUserId);
    return rejected ? { ok: true } : { ok: false, error: "already_reviewed" };
  };
}
