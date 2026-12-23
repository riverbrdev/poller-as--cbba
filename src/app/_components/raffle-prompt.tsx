import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";
import { isRaffleOpenNow } from "@/app/_data/raffle-window";
import { getRequirementsState } from "@/components/raffle/requirements-state";
import { RaffleFloatingButton } from "@/components/raffle/raffle-floating-button";

/**
 * Botón flotante del sorteo para la portada. Lee la hora y la sesión en el pedido, así que debe ir dentro de
 * <Suspense fallback={null}>: el resto de la portada sigue prerenderizada. Sin sesión no toca la base.
 *
 * Pendiente (no hecho a propósito): con sesión hace 2 consultas (entrada y progreso) cuando solo hace falta
 * saber si ya participó. Reducirlo exige un caso de uso nuevo que solo mire la entrada.
 */
export async function RafflePrompt() {
  let variant: "join" | "complete" = "join";
  try {
    if (!(await isRaffleOpenNow())) return null;

    const session = await auth();
    if (session?.user.id) {
      const status = await useCases.getMyRaffleStatus(session.user.id);
      if (status.participated) {
        // Ya participó: el botón sigue hasta que confirme los dos pasos, para que no se olvide.
        const { confirmed } = getRequirementsState(status.progress?.hasRating ?? false, status.progress?.hasComment ?? false);
        if (confirmed) return null;
        variant = "complete";
      }
    }
  } catch {
    // El botón es opcional: si la base falla (o el código sale antes que la migración), la portada sigue.
    console.error("RafflePrompt failed");
    return null;
  }
  return <RaffleFloatingButton href="/sorteo" variant={variant} />;
}
