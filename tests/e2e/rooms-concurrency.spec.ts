import { expect, test } from "@playwright/test";
import { eq, sql } from "drizzle-orm";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { createDrizzleRoomRepository } from "@/infrastructure/db/room-repository";
import { rooms } from "@/infrastructure/db/schema";
import { roomSecrets } from "@/infrastructure/random/room-secrets";
import { assertSafeE2eEnvironment } from "./db-guard";
import { createPasswordUser, deleteE2eUsers, e2eEmail, e2eUsername, randomSuffix } from "./helpers";

// Contra la base de dev y sin navegador: lo que se prueba son los bloqueos (FR-008, FR-011, FR-017).
assertSafeE2eEnvironment();
const db = createDb();
const repo = createDrizzleRoomRepository(db);

async function setup() {
  const suffix = randomSuffix();
  const user = await createPasswordUser({ username: e2eUsername(suffix), email: e2eEmail(suffix) });
  const active = (await createDrizzleRestaurantRepository(db).listActive()).slice(0, 2);
  expect(active).toHaveLength(2);
  return { creatorId: user.id, restaurantIds: active.map((r) => r.id), slugs: active.map((r) => r.slug) };
}

async function newRoom(creatorId: string, restaurantIds: string[]) {
  const token = roomSecrets.newToken();
  expect(await repo.create({ token, creatorId, restaurantIds })).toEqual({ ok: true });
  return token;
}

const votes = (token: string, slugs: string[], count: number, prefix: string) =>
  Array.from({ length: count }, (_, i) =>
    repo.vote({
      token,
      keyHash: roomSecrets.keyHash(token, roomSecrets.newGuestSecret()),
      nickname: `${prefix}${i}`,
      slugs,
    }),
  );

test.afterAll(deleteE2eUsers);

test("25 votos simultáneos dejan 20 personas", async () => {
  const { creatorId, restaurantIds, slugs } = await setup();
  const token = await newRoom(creatorId, restaurantIds);

  const outcomes = await Promise.all(votes(token, slugs, 25, "inv"));

  expect(outcomes.filter((o) => o === "ok")).toHaveLength(20);
  expect(outcomes.filter((o) => o === "full")).toHaveLength(5);
  const room = await repo.findByToken(token);
  expect(room?.participants).toHaveLength(20);
  expect(room?.participants.every((p) => p.selected.length === 2)).toBe(true);
});

test("el mismo apodo a la vez entra una sola vez y cambiar la elección no duplica", async () => {
  const { creatorId, restaurantIds, slugs } = await setup();
  const token = await newRoom(creatorId, restaurantIds);
  const keys = Array.from({ length: 6 }, () => roomSecrets.keyHash(token, roomSecrets.newGuestSecret()));

  const outcomes = await Promise.all(keys.map((keyHash) => repo.vote({ token, keyHash, nickname: "Ana", slugs })));
  expect(outcomes.filter((o) => o === "ok")).toHaveLength(1);
  expect(outcomes.filter((o) => o === "nickname_taken")).toHaveLength(5);

  const winner = keys[outcomes.indexOf("ok")] as string;
  const onlySecond = slugs.slice(1);
  expect(await repo.vote({ token, keyHash: winner, nickname: null, slugs: onlySecond })).toBe("ok");
  const room = await repo.findByToken(token);
  expect(room?.participants).toEqual([{ keyHash: winner, nickname: "Ana", selected: onlySecond }]);

  expect(await repo.vote({ token, keyHash: winner, nickname: null, slugs: ["no-esta-en-la-sala"] })).toBe(
    "option_unavailable",
  );
  expect((await repo.findByToken(token))?.participants[0]?.selected).toEqual(onlySecond);
});

test("tras cerrar no entra ningún voto", async () => {
  const { creatorId, restaurantIds, slugs } = await setup();
  const token = await newRoom(creatorId, restaurantIds);

  const racing = votes(token, slugs, 8, "antes");
  await repo.close(token, creatorId);
  const afterClose = await repo.findByToken(token);
  const late = await Promise.all(votes(token, slugs, 8, "tarde"));
  await Promise.all(racing);

  expect(late.every((o) => o === "closed")).toBe(true);
  const final = await repo.findByToken(token);
  expect(final?.closedAt).not.toBeNull();
  expect(final?.participants).toHaveLength(afterClose?.participants.length ?? -1);
});

test("5 creaciones simultáneas dejan 3 salas abiertas", async () => {
  const { creatorId, restaurantIds } = await setup();

  const results = await Promise.all(
    Array.from({ length: 5 }, () =>
      repo.create({ token: roomSecrets.newToken(), creatorId, restaurantIds }),
    ),
  );

  expect(results.filter((r) => r.ok)).toHaveLength(3);
  expect(results.filter((r) => !r.ok && r.reason === "too_many_rooms")).toHaveLength(2);
  expect(await repo.listByCreator(creatorId)).toHaveLength(3);
});

test("se borran las terminadas hace más de 7 días, no las recientes", async () => {
  const { creatorId, restaurantIds, slugs } = await setup();
  const old = await newRoom(creatorId, restaurantIds);
  const recent = await newRoom(creatorId, restaurantIds);
  await Promise.all(votes(old, slugs, 1, "x"));
  await db.update(rooms).set({ expiresAt: sql`now() - interval '8 days'` }).where(eq(rooms.token, old));
  await db.update(rooms).set({ expiresAt: sql`now() - interval '6 days'` }).where(eq(rooms.token, recent));

  // Corte igual al del caso de uso. Solo afecta salas que ya deberían estar borradas.
  await repo.deleteFinishedBefore(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));

  expect(await repo.findByToken(old)).toBeNull();
  expect(await repo.findByToken(recent)).not.toBeNull();
});
