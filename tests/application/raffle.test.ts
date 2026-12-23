import { describe, expect, it } from "vitest";
import { createJoinRaffle } from "@/application/raffle/join-raffle";
import { createDrawRaffleWinners } from "@/application/raffle/draw-raffle-winners";
import { createDrawReplacementWinner } from "@/application/raffle/draw-replacement-winner";
import { createMarkRaffleWinnerClaimed } from "@/application/raffle/mark-raffle-winner-claimed";
import { createListRaffleEntries } from "@/application/raffle/list-raffle-entries";
import { createListRaffleWinners } from "@/application/raffle/list-raffle-winners";
import { createGetMyRaffleStatus } from "@/application/raffle/get-my-raffle-status";
import { winnerStatus } from "@/domain/raffle/prize";
import { RAFFLE_CLOSES_AT } from "@/domain/raffle/window";
import { createFakeUserRepository } from "./fakes";
import { adminOk, createFakeRaffleRepository, notAdmin, seedEntries, seededRandomInt } from "./raffle-fakes";

const open = new Date("2026-12-25T12:00:00Z");
const closed = new Date(RAFFLE_CLOSES_AT.getTime());
const HOUR = 3600_000;

function user(overrides: { username?: string | null } = {}) {
  return { id: "u1", username: "ana", googleId: "g", passwordHash: null, name: "Ana", email: "a@x.com", avatarUrl: null, ...overrides };
}
const validInput = { fullName: "Ana Maria Perez", phone: "71234567" };

describe("joinRaffle", () => {
  const setup = (now: Date, users = [user()]) => {
    const raffle = createFakeRaffleRepository();
    return { raffle, join: createJoinRaffle({ users: createFakeUserRepository(users), raffle, now: () => now }) };
  };

  it("registra la participación", async () => {
    const { raffle, join } = setup(open);
    expect(await join("u1", validInput)).toEqual({ ok: true });
    expect(raffle.entries[0]?.phone).toBe("71234567");
  });
  it("cierra exactamente en RAFFLE_CLOSES_AT y sigue abierto un ms antes", async () => {
    expect(await setup(closed).join("u1", validInput)).toEqual({ ok: false, error: "closed" });
    expect((await setup(new Date(closed.getTime() - 1)).join("u1", validInput)).ok).toBe(true);
  });
  it("rechaza usuario inexistente o sin username", async () => {
    expect(await setup(open).join("zz", validInput)).toEqual({ ok: false, error: "user_not_found" });
    expect(await setup(open, [user({ username: null })]).join("u1", validInput)).toEqual({ ok: false, error: "username_required" });
  });
  it("rechaza nombre y celular inválidos sin filtrar el celular", async () => {
    const { join } = setup(open);
    const badName = await join("u1", { fullName: "Ana", phone: "71234567" });
    const badPhone = await join("u1", { fullName: "Ana Maria Perez", phone: "12345" });
    expect(badName).toEqual({ ok: false, error: "invalid_name" });
    expect(badPhone).toEqual({ ok: false, error: "invalid_phone" });
    expect(JSON.stringify([badName, badPhone])).not.toMatch(/\d{5}/);
  });
  it("detecta participación repetida y celular repetido", async () => {
    const { join } = setup(open, [user(), { ...user(), id: "u2", username: "luis", email: "l@x.com", googleId: "g2" }]);
    await join("u1", validInput);
    const again = await join("u1", { ...validInput, phone: "61234567" });
    const taken = await join("u2", validInput);
    expect(again).toEqual({ ok: false, error: "already_participated" });
    expect(taken).toEqual({ ok: false, error: "phone_taken" });
    expect(JSON.stringify([again, taken])).not.toContain("71234567");
  });
});

describe("getMyRaffleStatus", () => {
  it("sin sesión no hay progreso; con sesión sí", async () => {
    const raffle = createFakeRaffleRepository();
    const status = createGetMyRaffleStatus({ raffle, now: () => open });
    expect(await status(null)).toEqual({ open: true, participated: false, progress: null });
    expect(await status("u1")).toEqual({ open: true, participated: false, progress: { hasRating: true, hasComment: false } });
  });
});

describe("drawRaffleWinners", () => {
  const setup = (total: number, confirmed: number, now = closed, admin = adminOk) => {
    const raffle = createFakeRaffleRepository();
    seedEntries(raffle, total, confirmed);
    const draw = createDrawRaffleWinners({ raffle, getAdminAccess: admin, now: () => now, randomInt: seededRandomInt() });
    return { raffle, draw };
  };

  it("250 confirmadas => exactamente 100 distintos con plazo de 48 h", async () => {
    const { draw } = setup(250, 250);
    const result = await draw("admin");
    if (!result.ok) throw new Error("debía sortear");
    expect(result.winners).toHaveLength(100);
    expect(new Set(result.winners.map((w) => w.entryId)).size).toBe(100);
    expect(result.draw.eligibleCount).toBe(250);
    expect(result.winners[0]?.claimDeadlineAt.getTime()).toBe(closed.getTime() + 48 * HOUR);
  });
  it("con menos de 100 confirmadas ganan todas, y las no confirmadas no ganan", async () => {
    const { draw } = setup(80, 30);
    const result = await draw("admin");
    if (!result.ok) throw new Error("debía sortear");
    expect(result.winners).toHaveLength(30);
    expect(result.winners.every((w) => Number(w.entryId?.slice(1)) <= 30)).toBe(true);
  });
  it("no sortea con el sorteo abierto", async () => {
    const { draw, raffle } = setup(10, 10, open);
    expect(await draw("admin")).toEqual({ ok: false, error: "not_closed" });
    expect(raffle.createDrawCalls).toBe(0);
  });
  it("no sortea dos veces", async () => {
    const { draw } = setup(10, 10);
    await draw("admin");
    expect(await draw("admin")).toEqual({ ok: false, error: "already_drawn" });
  });
  it("sin confirmadas", async () => {
    expect(await setup(5, 0).draw("admin")).toEqual({ ok: false, error: "no_confirmed" });
  });
  it("forbidden para quien no es admin (incluido un admin que salió de la lista)", async () => {
    const { draw, raffle } = setup(10, 10, closed, notAdmin);
    expect(await draw("x")).toEqual({ ok: false, error: "forbidden" });
    expect(raffle.createDrawCalls).toBe(0);
  });
});

describe("drawReplacementWinner", () => {
  async function drawn(total = 5, confirmed = 5) {
    const raffle = createFakeRaffleRepository();
    seedEntries(raffle, total, confirmed);
    const rand = seededRandomInt();
    await createDrawRaffleWinners({ raffle, getAdminAccess: adminOk, now: () => closed, randomInt: rand })("admin");
    const later = new Date(closed.getTime() + 48 * HOUR);
    const replace = (now = later, admin = adminOk) =>
      createDrawReplacementWinner({ raffle, getAdminAccess: admin, now: () => now, randomInt: rand });
    return { raffle, replace };
  }
  const reason = "No reclamó a tiempo";

  it("exige admin y razón válida", async () => {
    const { replace } = await drawn();
    expect(await replace(undefined, notAdmin)("x", { winnerId: "w1", reason })).toEqual({ ok: false, error: "forbidden" });
    expect(await replace()("admin", { winnerId: "w1", reason: "no" })).toEqual({ ok: false, error: "invalid_reason" });
    expect(await replace()("admin", { winnerId: "nope", reason })).toEqual({ ok: false, error: "winner_not_found" });
  });
  it("not_expired dentro de plazo o si ya fue reclamado", async () => {
    const { replace, raffle } = await drawn();
    const justBefore = new Date(closed.getTime() + 48 * HOUR - 1);
    expect(await replace(justBefore)("admin", { winnerId: "w1", reason })).toEqual({ ok: false, error: "not_expired" });
    raffle.winners[0]!.claimedAt = closed;
    expect(await replace()("admin", { winnerId: "w1", reason })).toEqual({ ok: false, error: "not_expired" });
  });
  it("no_candidates si todas las confirmadas ya ganaron", async () => {
    const { replace } = await drawn(5, 5);
    // 5 ganadores = todas las confirmadas: no quedan candidatos.
    expect(await replace()("admin", { winnerId: "w1", reason })).toEqual({ ok: false, error: "no_candidates" });
  });
  it("con candidatos disponibles excluye ganadores previos y marca already_replaced", async () => {
    const raffle = createFakeRaffleRepository();
    seedEntries(raffle, 10, 5);
    const rand = seededRandomInt();
    await createDrawRaffleWinners({ raffle, getAdminAccess: adminOk, now: () => closed, randomInt: rand })("admin");
    raffle.confirmed.add("e6");
    raffle.confirmed.add("e7");
    const later = new Date(closed.getTime() + 48 * HOUR);
    const replace = createDrawReplacementWinner({ raffle, getAdminAccess: adminOk, now: () => later, randomInt: rand });
    const first = await replace("admin", { winnerId: "w1", reason });
    if (!first.ok) throw new Error("debía reemplazar");
    expect(["e6", "e7"]).toContain(first.winner.entryId);
    expect(first.winner.replacesWinnerId).toBe("w1");
    expect(first.winner.claimDeadlineAt.getTime()).toBe(later.getTime() + 48 * HOUR);
    expect(await replace("admin", { winnerId: "w1", reason })).toEqual({ ok: false, error: "already_replaced" });
  });
});

describe("markRaffleWinnerClaimed y winnerStatus", () => {
  it("reclama dentro de plazo; falla vencido, repetido o inexistente", async () => {
    const raffle = createFakeRaffleRepository();
    seedEntries(raffle, 3, 3);
    await createDrawRaffleWinners({ raffle, getAdminAccess: adminOk, now: () => closed, randomInt: seededRandomInt() })("admin");
    const at = (ms: number) => createMarkRaffleWinnerClaimed({ raffle, getAdminAccess: adminOk, now: () => new Date(closed.getTime() + ms) });
    expect(await at(0)("admin", "zz")).toEqual({ ok: false, error: "not_found" });
    expect(await at(48 * HOUR)("admin", "w1")).toEqual({ ok: false, error: "expired" });
    expect((await at(48 * HOUR - 1)("admin", "w1")).ok).toBe(true);
    expect(await at(1)("admin", "w1")).toEqual({ ok: false, error: "already_claimed" });
    const denied = createMarkRaffleWinnerClaimed({ raffle, getAdminAccess: notAdmin, now: () => closed });
    expect(await denied("x", "w2")).toEqual({ ok: false, error: "forbidden" });
  });
  it("winnerStatus en los bordes de las 48 h", () => {
    const deadline = new Date(closed.getTime() + 48 * HOUR);
    const w = { claimedAt: null, claimDeadlineAt: deadline };
    expect(winnerStatus(w, new Date(deadline.getTime() - 1))).toBe("pending");
    expect(winnerStatus(w, deadline)).toBe("expired");
    expect(winnerStatus({ ...w, claimedAt: closed }, new Date(deadline.getTime() + HOUR))).toBe("claimed");
  });
});

describe("listas de admin", () => {
  it("listRaffleEntries y listRaffleWinners rechazan a quien no es admin", async () => {
    const raffle = createFakeRaffleRepository();
    expect(await createListRaffleEntries({ raffle, getAdminAccess: notAdmin })("x", { page: 1 })).toEqual({ ok: false, error: "forbidden" });
    expect(await createListRaffleWinners({ raffle, getAdminAccess: notAdmin, now: () => closed })("x")).toEqual({ ok: false, error: "forbidden" });
  });
  it("listRaffleEntries pagina y cuenta confirmadas; listRaffleWinners deriva estado", async () => {
    const raffle = createFakeRaffleRepository();
    seedEntries(raffle, 4, 3);
    const entries = await createListRaffleEntries({ raffle, getAdminAccess: adminOk })("a", { page: -3, query: " x " });
    expect(entries).toMatchObject({ ok: true, total: 4, confirmed: 3, page: 1, pageSize: 50 });
    await createDrawRaffleWinners({ raffle, getAdminAccess: adminOk, now: () => closed, randomInt: seededRandomInt() })("a");
    const later = new Date(closed.getTime() + 48 * HOUR);
    const winners = await createListRaffleWinners({ raffle, getAdminAccess: adminOk, now: () => later })("a");
    if (!winners.ok) throw new Error("x");
    expect(winners.winners.every((w) => w.status === "expired" && !w.hasReplacement)).toBe(true);
  });
});
