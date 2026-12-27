import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/app/admin/_lib/require-admin";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { AdminWelcome } from "@/components/admin/admin-welcome";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { ParticipateLink } from "@/components/home/site-header";

// Ruta bloqueante a propósito: la autorización corre ANTES de que empiece el streaming, así
// notFound() devuelve un 404 real y redirect() un 307 real (FR-013). Dentro de un <Suspense>
// la respuesta ya habría salido con 200. Ver node_modules/next/dist/docs/01-app/02-guides/streaming.md.
export const instant = false;

const ADMIN_PATH = "/admin";
const TOOLS = [
  { href: "/admin/sorteo", label: "Sorteo" },
  { href: "/admin/ubicaciones", label: "Ubicaciones" },
];

/**
 * El metadata también pasa por la autorización: si quien mira no es admin, notFound() corta acá y
 * Next.js usa el título de la página 404, así la pestaña tampoco revela que el área existe (FR-013).
 */
export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin(ADMIN_PATH);
  // Área privada: no se indexa (además del X-Robots-Tag de next.config.ts). FR-010.
  return { title: "Administración · ComiDeli", robots: { index: false, follow: false } };
}

export default async function AdminPage() {
  const admin = await requireAdmin(ADMIN_PATH);

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 md:py-10">
        <AdminWelcome username={admin.username} />
        <nav aria-label="Herramientas de administración" className="mt-4 flex flex-wrap gap-2">
          {TOOLS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center rounded-full border border-brand/20 bg-white px-5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-soft"
            >
              {label}
            </Link>
          ))}
        </nav>
      </main>
      <AppTabBar />
    </div>
  );
}
