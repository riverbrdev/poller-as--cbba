import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";

export type AdminActor = { id: string; username: string };

/**
 * Autorización en el servidor en cada pedido (spec 003, FR-007). El proxy solo redirige.
 * `cache` la comparte entre generateMetadata y la página: una sola consulta por pedido.
 * Solo para páginas: usa redirect() y notFound(), que no deben usarse dentro de una acción.
 */
export const requireAdmin = cache(async (callbackPath: string): Promise<AdminActor> => {
  await connection();
  const callback = encodeURIComponent(callbackPath);
  const session = await auth();
  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${callback}`);
  }

  const access = await useCases.getAdminAccess(session.user.id);
  if (access.ok) {
    return { id: session.user.id, username: access.admin.username };
  }
  if (access.reason === "needs_username") {
    redirect(`/onboarding/username?callbackUrl=${callback}`);
  }
  // Para quien no es admin, la misma respuesta que una página que no existe.
  notFound();
});
