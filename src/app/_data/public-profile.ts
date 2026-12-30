import { connection } from "next/server";
import { cache } from "react";
import { useCases } from "@/composition/container";

/**
 * Sin caché entre pedidos: al pasar la lista a privada se oculta al instante.
 * `cache` solo evita repetir la consulta entre los metadatos y la página.
 */
export const getPublicProfile = cache(async (username: string) => {
  await connection();
  return useCases.getPublicProfile(username);
});
