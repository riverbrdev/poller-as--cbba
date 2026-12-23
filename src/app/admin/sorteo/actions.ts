"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";
import {
  claimOutcome,
  drawOutcome,
  FORBIDDEN_ERROR,
  GENERIC_ERROR,
  INVALID_INPUT_ERROR,
  REASON_ERROR,
  replacementOutcome,
  type RaffleActionOutcome,
} from "@/app/admin/_lib/raffle-messages";
import { claimSchema, replacementSchema } from "@/app/admin/_lib/raffle-schemas";

type RaffleActionState = RaffleActionOutcome;

/**
 * Autorización del pedido, en el servidor y en cada acción. No usa redirect() ni notFound():
 * devuelve el id del admin o null. El caso de uso vuelve a verificar el rol.
 */
async function currentAdminId(): Promise<string | null> {
  const session = await auth();
  const userId = session?.user.id;
  if (!userId) return null;
  const access = await useCases.getAdminAccess(userId);
  return access.ok ? userId : null;
}

/** Ejecuta la acción con admin verificado; cualquier excepción se vuelve un mensaje genérico. */
async function runAsAdmin(
  operation: string,
  run: (adminId: string) => Promise<RaffleActionOutcome>,
): Promise<RaffleActionState> {
  try {
    const adminId = await currentAdminId();
    if (!adminId) return { error: FORBIDDEN_ERROR };
    const outcome = await run(adminId);
    if (outcome.message) revalidatePath("/admin/sorteo");
    return outcome;
  } catch {
    // Constante fija: el error original puede traer nombre o celular de participantes.
    console.error("raffle admin action failed", operation);
    return { error: GENERIC_ERROR };
  }
}

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function drawRaffleAction(): Promise<RaffleActionState> {
  return runAsAdmin("draw", async (adminId) => drawOutcome(await useCases.drawRaffleWinners(adminId)));
}

export async function replacementAction(_prev: RaffleActionState, formData: FormData): Promise<RaffleActionState> {
  // Primero la autorización; solo un admin ve los errores de validación.
  return runAsAdmin("replacement", async (adminId) => {
    const parsed = replacementSchema.safeParse({ winnerId: text(formData, "winnerId"), reason: text(formData, "reason") });
    if (!parsed.success) {
      const reasonInvalid = parsed.error.issues.some((issue) => issue.path[0] === "reason");
      return { error: reasonInvalid ? REASON_ERROR : INVALID_INPUT_ERROR };
    }
    return replacementOutcome(await useCases.drawReplacementWinner(adminId, parsed.data));
  });
}

export async function claimAction(_prev: RaffleActionState, formData: FormData): Promise<RaffleActionState> {
  return runAsAdmin("claim", async (adminId) => {
    const parsed = claimSchema.safeParse({ winnerId: text(formData, "winnerId") });
    if (!parsed.success) return { error: INVALID_INPUT_ERROR };
    return claimOutcome(await useCases.markRaffleWinnerClaimed(adminId, parsed.data.winnerId));
  });
}
