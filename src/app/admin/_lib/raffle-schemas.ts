import { z } from "zod";
import { isValidDrawReason } from "@/domain/raffle/draw";

/** Entrada del reemplazo: el premio vencido y la razón (5 a 200 caracteres tras recortar). */
export const replacementSchema = z.object({
  winnerId: z.uuid(),
  reason: z.string().trim().refine(isValidDrawReason),
});

export const claimSchema = z.object({ winnerId: z.uuid() });

const MAX_QUERY_LENGTH = 100;
const MAX_PAGE = 100_000;

/** Normaliza `q` y `page` de la URL: nunca falla, cae a valores seguros. */
export function parseRaffleSearchParams(raw: { q?: string | string[]; page?: string | string[] }): {
  query: string;
  page: number;
} {
  const q = typeof raw.q === "string" ? raw.q.trim().slice(0, MAX_QUERY_LENGTH) : "";
  const pageText = typeof raw.page === "string" ? raw.page.trim() : "";
  const page = /^\d{1,6}$/.test(pageText) ? Number(pageText) : 1;
  return { query: q, page: Math.min(Math.max(page, 1), MAX_PAGE) };
}
