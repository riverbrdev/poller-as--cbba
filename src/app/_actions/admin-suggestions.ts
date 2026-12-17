"use server";

import { revalidatePath, updateTag } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { RESTAURANTS_CACHE_TAG } from "@/app/_data/restaurants";
import { fieldErrorsFrom, restaurantDetailsSchema } from "@/app/_lib/suggestion-schemas";
import { isUploadablePhoto } from "@/domain/restaurant/photo";
import type { ReviewState } from "@/components/admin/review-state";
import { splitError } from "@/components/suggestion/form-state";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";

// Una acción se puede llamar sin pasar por la página: cada caso de uso vuelve a comprobar que sea admin.

const suggestionIdSchema = z.object({ suggestionId: z.uuid() });
const approvalSchema = restaurantDetailsSchema.extend({
  ...suggestionIdSchema.shape,
  photo: z.instanceof(File).refine(isUploadablePhoto).optional(),
});

const UNEXPECTED: ReviewState = { status: "error", fieldErrors: {}, error: "unexpected" };

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user.id) {
    redirect("/login?callbackUrl=%2Fadmin");
  }
  return session.user.id;
}

/** Un fallo de la base no debe perder lo que el admin corrigió: se registra y se puede reintentar. */
async function orNull<T>(work: Promise<T>): Promise<T | null> {
  try {
    return await work;
  } catch (error) {
    console.error("No se pudo revisar la sugerencia", error);
    return null;
  }
}

/** Publica la pollería con los datos del formulario. */
export async function approveSuggestionAction(formData: FormData): Promise<ReviewState> {
  const adminUserId = await requireUserId();
  const parsed = approvalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const { issues } = parsed.error;
    const fieldErrors = fieldErrorsFrom(issues);
    const photoError = issues.some((issue) => issue.path[0] === "photo") ? "invalid_photo" : null;
    return Object.keys(fieldErrors).length > 0 || photoError
      ? { status: "error", fieldErrors, error: photoError }
      : UNEXPECTED;
  }

  const { photo: file, ...details } = parsed.data;
  const photo = file && new Uint8Array(await file.arrayBuffer());
  const result = await orNull(useCases.approveSuggestion({ ...details, adminUserId, photo }));
  if (!result) {
    return UNEXPECTED;
  }
  if (result.ok) {
    // La pollería nueva se ve enseguida en el catálogo, sin esperar a que venza la caché (FR-017).
    updateTag(RESTAURANTS_CACHE_TAG);
    revalidatePath("/admin");
    return { status: "settled", outcome: "approved" };
  }
  if (result.error === "not_admin") {
    notFound();
  }
  if (result.error === "already_reviewed") {
    revalidatePath("/admin");
    return { status: "settled", outcome: "already_reviewed" };
  }
  return { status: "error", ...splitError(result.error) };
}

/** Descarta la sugerencia sin publicar nada. */
export async function rejectSuggestionAction(formData: FormData): Promise<ReviewState> {
  const adminUserId = await requireUserId();
  const parsed = suggestionIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return UNEXPECTED;
  }

  const result = await orNull(
    useCases.rejectSuggestion({ adminUserId, suggestionId: parsed.data.suggestionId }),
  );
  if (!result) {
    return UNEXPECTED;
  }
  if (!result.ok && result.error === "not_admin") {
    notFound();
  }
  revalidatePath("/admin");
  return { status: "settled", outcome: result.ok ? "rejected" : "already_reviewed" };
}
