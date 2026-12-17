import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { approveSuggestionAction, rejectSuggestionAction } from "@/app/_actions/admin-suggestions";
import { HeaderAccount } from "@/app/_components/header-account";
import { requireAdmin } from "@/app/admin/_lib/require-admin";
import { AdminWelcome } from "@/components/admin/admin-welcome";
import { SuggestionList } from "@/components/admin/suggestion-list";
import { ParticipateLink, SiteHeader } from "@/components/home/site-header";
import { useCases } from "@/composition/container";

// Ruta bloqueante a propósito: la autorización corre ANTES de que empiece el streaming, así
// notFound() devuelve un 404 real y redirect() un 307 real (FR-013). Dentro de un <Suspense>
// la respuesta ya habría salido con 200. Ver node_modules/next/dist/docs/01-app/02-guides/streaming.md.
export const instant = false;

const ADMIN_PATH = "/admin";

// El texto de la fecha se arma en el servidor: así no cambia según el idioma o la zona horaria del navegador.
const SENT_AT = new Intl.DateTimeFormat("es-BO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/La_Paz" });

/**
 * El metadata también pasa por la autorización: si quien mira no es admin, notFound() corta acá y
 * Next.js usa el título de la página 404, así la pestaña tampoco revela que el área existe (FR-013).
 */
export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin(ADMIN_PATH);
  // Área privada: no se indexa (además del X-Robots-Tag de next.config.ts). FR-010.
  return { title: "Administración · ComiDeli", robots: { index: false, follow: false } };
}

// Sin la barra de pestañas: al soltar un campo reaparecería sobre "Aprobar" y "Rechazar" y taparía el toque.
export default async function AdminPage() {
  const admin = await requireAdmin(ADMIN_PATH);
  const pending = await useCases.listPendingSuggestions(admin.userId);
  if (!pending.ok) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 md:py-10">
        <AdminWelcome username={admin.username} />
        <SuggestionList
          total={pending.total}
          suggestions={pending.suggestions.map(({ createdAt, ...suggestion }) => ({
            ...suggestion,
            sentAt: SENT_AT.format(createdAt),
          }))}
          approve={approveSuggestionAction}
          reject={rejectSuggestionAction}
        />
      </main>
    </div>
  );
}
