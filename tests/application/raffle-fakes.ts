import type {
  CreateRaffleDrawResult,
  RaffleEntry,
  RaffleRepository,
  RaffleWinner,
  RaffleWinnerWithUsername,
} from "@/application/ports/raffle-repository";
import type { AdminAccess } from "@/application/admin/get-admin-access";

export type FakeRaffle = RaffleRepository & {
  entries: RaffleEntry[];
  winners: RaffleWinner[];
  confirmed: Set<string>;
  createDrawCalls: number;
};

export function createFakeRaffleRepository(): FakeRaffle {
  const fake: FakeRaffle = {
    entries: [],
    winners: [],
    confirmed: new Set(),
    createDrawCalls: 0,
    findEntryByUserId: async (userId) => fake.entries.find((e) => e.userId === userId) ?? null,
    createEntry: async (input) => {
      if (fake.entries.some((e) => e.userId === input.userId)) return { ok: false, conflict: "user" };
      if (fake.entries.some((e) => e.phone === input.phone)) return { ok: false, conflict: "phone" };
      const entry = { id: `e${fake.entries.length + 1}`, createdAt: new Date(), ...input };
      fake.entries.push(entry);
      return { ok: true, entry };
    },
    countEntries: async () => fake.entries.length,
    listEntries: async () => ({
      items: fake.entries.map((e) => ({
        id: e.id,
        username: `user-${e.userId}`,
        fullName: e.fullName,
        phone: e.phone,
        createdAt: e.createdAt,
        confirmed: fake.confirmed.has(e.id),
      })),
      total: fake.entries.length,
    }),
    getRequirementsProgress: async () => ({ hasRating: true, hasComment: false }),
    countConfirmedEntries: async () => fake.confirmed.size,
    listConfirmedEntryIdsNotWinners: async () =>
      [...fake.confirmed].filter((id) => !fake.winners.some((w) => w.entryId === id)),
    listEntriesByIds: async (ids) => fake.entries.filter((e) => ids.includes(e.id)),
    createDraw: async (input): Promise<CreateRaffleDrawResult> => {
      fake.createDrawCalls += 1;
      if (input.kind === "initial" && fake.winners.some((w) => w.replacesWinnerId === null)) {
        return { ok: false, conflict: "initial_exists" };
      }
      const drawId = `d${fake.createDrawCalls}`;
      const created = input.winners.map((w, i) => ({
        id: `w${fake.winners.length + i + 1}`,
        drawId,
        entryId: w.entryId,
        fullName: w.fullName,
        phone: w.phone,
        claimDeadlineAt: w.claimDeadlineAt,
        claimedAt: null,
        claimedBy: null,
        replacesWinnerId: w.replacesWinnerId ?? null,
        createdAt: new Date(),
      }));
      fake.winners.push(...created);
      return {
        ok: true,
        draw: {
          id: drawId,
          kind: input.kind,
          drawnBy: input.drawnBy,
          drawnAt: new Date(),
          requestedCount: input.requestedCount,
          eligibleCount: input.eligibleCount,
          reason: input.reason,
        },
        winners: created,
      };
    },
    listWinners: async (): Promise<RaffleWinnerWithUsername[]> =>
      fake.winners.map((w) => ({ ...w, username: w.entryId ? `user-${w.entryId}` : null })),
    findWinnerById: async (id) => fake.winners.find((w) => w.id === id) ?? null,
    markWinnerClaimed: async (id, adminId, now) => {
      const w = fake.winners.find((x) => x.id === id);
      if (!w) return { ok: false, conflict: "not_found" };
      w.claimedAt = now;
      w.claimedBy = adminId;
      return { ok: true, winner: w };
    },
    listExpiredWinnersWithoutReplacement: async () => [],
  };
  return fake;
}

export function seedEntries(fake: FakeRaffle, count: number, confirmedCount = count): void {
  for (let i = 1; i <= count; i++) {
    const id = `e${i}`;
    fake.entries.push({ id, userId: `u${i}`, fullName: `Persona ${i}`, phone: `7${String(i).padStart(7, "0")}`, createdAt: new Date() });
    if (i <= confirmedCount) fake.confirmed.add(id);
  }
}

export const adminOk = async (): Promise<AdminAccess> => ({ ok: true, admin: { username: "admin" } });
export const notAdmin = async (): Promise<AdminAccess> => ({ ok: false, reason: "not_admin" });

/** Generador determinista (LCG) para tests. */
export function seededRandomInt(seed = 42): (max: number) => number {
  let state = seed;
  return (max) => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state % max;
  };
}
