import { connection } from "next/server";
import { isRaffleOpen } from "@/domain/raffle/window";

/**
 * Si el sorteo sigue abierto en este pedido. `connection()` saca la lectura de la hora del prerender,
 * así que debe llamarse desde un componente dentro de <Suspense> o desde una página ya dinámica.
 */
export async function isRaffleOpenNow(): Promise<boolean> {
  await connection();
  return isRaffleOpen(new Date());
}
