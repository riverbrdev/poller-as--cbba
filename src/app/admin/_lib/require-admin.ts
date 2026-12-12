import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "@/composition/auth";
import { useCases } from "@/composition/container";

/**
 * Autorización en el servidor en cada pedido (spec 003, FR-007). El proxy solo redirige.
 * `cache` la comparte entre generateMetadata y la página: una sola consulta por pedido.
 * `callbackPath`: a dónde volver después de ingresar.
 */
export const requireAdmin = cache(async (callbackPath: string): Promise<{ userId: string; username: string }> => {
  await connection();
  const callbackUrl = encodeURIComponent(callbackPath);
  const session = await auth();
  if (!session?.user.id) {
    redirect(`/login?callbackUrl=${callbackUrl}`);
  }

  const access = await useCases.getAdminAccess(session.user.id);
  if (access.ok) {
    return { userId: session.user.id, username: access.admin.username };
  }
  if (access.reason === "needs_username") {
    redirect(`/onboarding/username?callbackUrl=${callbackUrl}`);
  }
  // Para quien no es admin, la misma respuesta que una página que no existe.
  notFound();
});
