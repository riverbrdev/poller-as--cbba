"use server";

import { redirect } from "next/navigation";
import { fieldErrorsFrom, restaurantDetailsSchema } from "@/app/_lib/suggestion-schemas";
import { splitError, type SuggestionFormState } from "@/components/suggestion/form-state";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";

/** Envía una pollería a revisión (specs/005, contracts/routes-and-ui.md). El id de la persona sale de la sesión. */
export async function suggestRestaurantAction(
  _state: SuggestionFormState,
  formData: FormData,
): Promise<SuggestionFormState> {
  const session = await auth();
  if (!session?.user.id) {
    redirect("/login?callbackUrl=%2Fsugerir");
  }

  const parsed = restaurantDetailsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error.issues), error: null };
  }

  try {
    const result = await useCases.suggestRestaurant({ userId: session.user.id, ...parsed.data });
    return result.ok ? { status: "sent" } : { status: "error", ...splitError(result.error) };
  } catch (error) {
    // Base o Upstash caídos: la persona conserva lo escrito y puede reintentar.
    console.error("No se pudo guardar la sugerencia", error);
    return { status: "error", fieldErrors: {}, error: "unexpected" };
  }
}
