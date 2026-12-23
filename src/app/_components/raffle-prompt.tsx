import { isRaffleOpenNow } from "@/app/_data/raffle-window";
import { RaffleFloatingButton } from "@/components/raffle/raffle-floating-button";

/**
 * Botón flotante del sorteo para la portada. Solo depende de la fecha: sale hasta que cierra el sorteo.
 * Lee la hora en el pedido (connection()), así que debe ir dentro de <Suspense fallback={null}>.
 */
export async function RafflePrompt() {
  if (!(await isRaffleOpenNow())) return null;
  return <RaffleFloatingButton />;
}
