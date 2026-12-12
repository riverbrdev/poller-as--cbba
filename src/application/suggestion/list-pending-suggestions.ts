import type { AdminAccess } from "@/application/admin/get-admin-access";
import type { PendingSuggestionRecord, SuggestionRepository } from "@/application/ports/suggestion-repository";

/** Cuántas sugerencias se muestran a la vez. Al revisarlas van entrando las siguientes. */
export const PENDING_PAGE_SIZE = 50;

export type ListPendingSuggestionsResult =
  | { ok: true; total: number; suggestions: PendingSuggestionRecord[] }
  | { ok: false; error: "not_admin" };

/** Sugerencias que esperan revisión, de la más antigua a la más nueva. Solo para admins (FR-011, FR-016). */
export function createListPendingSuggestions(deps: {
  suggestions: SuggestionRepository;
  getAdminAccess: (userId: string) => Promise<AdminAccess>;
}) {
  return async function listPendingSuggestions(adminUserId: string): Promise<ListPendingSuggestionsResult> {
    const access = await deps.getAdminAccess(adminUserId);
    if (!access.ok) {
      return { ok: false, error: "not_admin" };
    }
    const pending = await deps.suggestions.listPending();
    return { ok: true, total: pending.length, suggestions: pending.slice(0, PENDING_PAGE_SIZE) };
  };
}
