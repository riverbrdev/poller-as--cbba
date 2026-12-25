"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { auth } from "@/composition/auth";
import { rateLimiters, useCases } from "@/composition/container";
import { raffleFormSchema } from "@/app/_lib/raffle-schemas";
import { raffleResultToFormState } from "@/app/_lib/raffle-result";
import { RAFFLE_ERROR_TEXT } from "@/components/raffle/messages";
import type { RaffleFormState } from "@/components/raffle/form-state";

const LOGIN_TO_JOIN = `/login?callbackUrl=${encodeURIComponent("/sorteo")}`;
const USERNAME_TO_JOIN = `/onboarding/username?callbackUrl=${encodeURIComponent("/sorteo")}`;

/** Registra la participación. La sesión, la validación y el límite de intentos se resuelven aquí, en el servidor. */
export async function joinRaffleAction(_state: RaffleFormState, formData: FormData): Promise<RaffleFormState> {
  const session = await auth();
  if (!session?.user.id) {
    redirect(LOGIN_TO_JOIN);
  }

  const parsed = raffleFormSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) {
    // Campo ausente o demasiado largo: se trata como dato inválido, sin repetir lo escrito.
    const fieldErrors: NonNullable<RaffleFormState["fieldErrors"]> = {};
    for (const issue of parsed.error.issues) {
      if (issue.path[0] === "fullName") fieldErrors.fullName = RAFFLE_ERROR_TEXT.invalidName;
      if (issue.path[0] === "phone") fieldErrors.phone = RAFFLE_ERROR_TEXT.invalidPhone;
    }
    return { fieldErrors };
  }

  try {
    const limit = await rateLimiters.raffle.limit(`user:${session.user.id}`);
    if (!limit.success) return { error: RAFFLE_ERROR_TEXT.rateLimited };

    const result = await useCases.joinRaffle(session.user.id, parsed.data);
    if (!result.ok && result.error === "username_required") {
      redirect(USERNAME_TO_JOIN);
    }
    // Ya está inscrita: la página se vuelve a pintar con lo que diga el servidor (puede que ya cumpla los pasos).
    if (result.ok || result.error === "already_participated") refresh();
    return raffleResultToFormState(result);
  } catch (error) {
    unstable_rethrow(error);
    // Sin detalles del error: podría arrastrar datos personales.
    console.error("joinRaffleAction failed");
    return { error: RAFFLE_ERROR_TEXT.generic };
  }
}
