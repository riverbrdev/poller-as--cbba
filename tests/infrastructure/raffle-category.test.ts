import { drizzle } from "drizzle-orm/pg-proxy";
import { describe, expect, it } from "vitest";
import type { RaffleRepository } from "@/application/ports/raffle-repository";
import type { Db } from "@/infrastructure/db/client";
import { createDrizzleRaffleRepository } from "@/infrastructure/db/raffle-repository";

const since = new Date("2026-12-01T00:00:00Z");

type Query = { sql: string; params: unknown[] };

/** Ejecuta un método contra un driver falso y devuelve las consultas que habría mandado a la base. */
async function queriesOf(run: (raffle: RaffleRepository) => Promise<unknown>): Promise<Query[]> {
  const queries: Query[] = [];
  const db = drizzle(async (sql, params) => {
    queries.push({ sql, params });
    return { rows: [] };
  });
  await run(createDrizzleRaffleRepository(db as unknown as Db));
  return queries;
}

describe("sorteo: solo cuentan calificaciones de locales de pollo", () => {
  it.each<[string, (raffle: RaffleRepository) => Promise<unknown>, number]>([
    ["progreso de requisitos", (raffle) => raffle.getRequirementsProgress("u1", since), 2],
    ["candidatos (sorteo y reemplazo)", (raffle) => raffle.listConfirmedEntryIdsNotWinners(since), 1],
    ["total de confirmadas (admin)", (raffle) => raffle.countConfirmedEntries(since), 1],
    [
      "columna confirmada del listado (admin)",
      (raffle) => raffle.listEntries({ page: 1, pageSize: 10, since }),
      1,
    ],
  ])("%s", async (_name, run, expected) => {
    const queries = await queriesOf(run);
    let filtered = 0;

    for (const { sql, params } of queries) {
      const ratingLookups = sql.match(/from ratings r\b/g)?.length ?? 0;
      const chickenFilters = [
        ...sql.matchAll(/from ratings r inner join restaurants rs on rs\.id = r\.restaurant_id where rs\.category = \$(\d+)/g),
      ];
      expect(chickenFilters).toHaveLength(ratingLookups);
      for (const [, position] of chickenFilters) expect(params[Number(position) - 1]).toBe("chicken");
      filtered += chickenFilters.length;
    }

    expect(filtered).toBe(expected);
  });
});
