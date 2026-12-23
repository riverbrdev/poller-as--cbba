import type { RaffleEntryListItem, RaffleRepository } from "@/application/ports/raffle-repository";
import { RAFFLE_STARTS_AT } from "@/domain/raffle/window";
import type { GetAdminAccess } from "./admin-guard";

export const RAFFLE_ENTRIES_PAGE_SIZE = 50;
const MAX_QUERY_LENGTH = 100;

export type ListRaffleEntriesResult =
  | { ok: false; error: "forbidden" }
  | {
      ok: true;
      total: number;
      /** Participaciones confirmadas desde el inicio del sorteo (hayan ganado o no). */
      confirmed: number;
      page: number;
      pageSize: number;
      entries: RaffleEntryListItem[];
    };

export function createListRaffleEntries(deps: { raffle: RaffleRepository; getAdminAccess: GetAdminAccess }) {
  return async function listRaffleEntries(
    actorId: string,
    input: { query?: string; page?: number },
  ): Promise<ListRaffleEntriesResult> {
    const access = await deps.getAdminAccess(actorId);
    if (!access.ok) return { ok: false, error: "forbidden" };

    const page = Number.isInteger(input.page) && (input.page as number) >= 1 ? (input.page as number) : 1;
    const query = (input.query ?? "").trim().slice(0, MAX_QUERY_LENGTH);

    const [list, confirmed] = await Promise.all([
      deps.raffle.listEntries({
        query: query === "" ? undefined : query,
        page,
        pageSize: RAFFLE_ENTRIES_PAGE_SIZE,
        since: RAFFLE_STARTS_AT,
      }),
      deps.raffle.countConfirmedEntries(RAFFLE_STARTS_AT),
    ]);
    return {
      ok: true,
      total: list.total,
      confirmed,
      page,
      pageSize: RAFFLE_ENTRIES_PAGE_SIZE,
      entries: list.items,
    };
  };
}
