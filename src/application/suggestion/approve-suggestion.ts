import {
  validateRestaurantDetails,
  type RestaurantDetailsError,
  type RestaurantDetailsInput,
} from "@/domain/restaurant/details";
import { slugCandidates } from "@/domain/restaurant/slug";
import type { AdminAccess } from "@/application/admin/get-admin-access";
import type { PhotoStore, SavePhotoError } from "@/application/ports/photo-store";
import type { SuggestionRepository } from "@/application/ports/suggestion-repository";

export type ApproveSuggestionInput = RestaurantDetailsInput & {
  adminUserId: string;
  suggestionId: string;
  /** Opcional: sin foto, la pollería se publica con la imagen genérica (FR-021). */
  photo?: Uint8Array;
};

export type ApproveSuggestionError =
  | RestaurantDetailsError
  | SavePhotoError
  | "not_admin"
  | "already_reviewed"
  | "slug_unavailable";

export type ApproveSuggestionResult = { ok: true; slug: string } | { ok: false; error: ApproveSuggestionError };

/**
 * Publica una pollería sugerida, con los datos que el admin haya corregido (SPEC §4, regla 3).
 * Lo que envió la persona no se modifica: las correcciones van solo a la pollería (FR-012).
 */
export function createApproveSuggestion(deps: {
  suggestions: SuggestionRepository;
  photos: PhotoStore;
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

    // La foto va antes que la base: en el peor caso queda un archivo suelto, nunca una pollería con la foto rota (R13).
    let photoUrl: string | null = null;
    if (input.photo) {
      const saved = await deps.photos.save(input.photo);
      if (!saved.ok) {
        return saved;
      }
      photoUrl = saved.url;
    }
    const discard = async (error: ApproveSuggestionError): Promise<ApproveSuggestionResult> => {
      if (photoUrl) {
        await deps.photos.remove(photoUrl);
      }
      return { ok: false, error };
    };

    // La base decide si un slug está libre: consultarlo antes dejaría un hueco entre la consulta y el alta.
    // Si approve() lanza un error, la foto no se borra: la base pudo haber publicado igual.
    for (const slug of slugCandidates(details.name, details.zone)) {
      const outcome = await deps.suggestions.approve({
        suggestionId: input.suggestionId,
        reviewerId: input.adminUserId,
        restaurant: { ...details, slug, photoUrl },
      });
      if (outcome === "approved") {
        return { ok: true, slug };
      }
      if (outcome === "already_reviewed") {
        return discard("already_reviewed");
      }
    }
    return discard("slug_unavailable");
  };
}
