"use client";

import { Analytics } from "@vercel/analytics/next";
import { hasRoomToken } from "@/app/_lib/analytics";

/** Vercel Web Analytics (solo registra en el deploy de Vercel). Las salas no se envían: su link es su llave. */
export function WebAnalytics() {
  return <Analytics beforeSend={(event) => (hasRoomToken(event.url) ? null : event)} />;
}
