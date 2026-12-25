import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";
import { isRaffleOpenNow } from "@/app/_data/raffle-window";

export type RaffleProgress = { hasRating: boolean; hasComment: boolean };

/**
 * Progreso de quien ya se inscribió en el sorteo abierto, o null si no aplica (cerrado, sin sesión, sin inscripción
 * o falla la base). Lee hora y sesión del pedido: llamarlo solo dentro de <Suspense>. Sin sesión no toca la base.
 */
export async function loadRaffleProgress(): Promise<RaffleProgress | null> {
  // Fuera del try a propósito: en el prerender (build y revalidación del shell) `connection()` queda colgado y Next
  // lo rechaza al terminar. Si lo atrapamos, cada prerender se registra como "RaffleNotice failed" sin serlo.
  if (!(await isRaffleOpenNow())) return null;
  try {
    const session = await auth();
    if (!session?.user.id) return null;
    const status = await useCases.getMyRaffleStatus(session.user.id);
    if (!status.participated) return null;
    return { hasRating: status.progress?.hasRating ?? false, hasComment: status.progress?.hasComment ?? false };
  } catch (error) {
    // El aviso es opcional: con la base caída la página sigue, pero el log dice qué pasó.
    console.error("RaffleNotice failed", error);
    return null;
  }
}
