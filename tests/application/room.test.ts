import { beforeEach, describe, expect, it } from "vitest";
import type { RoomOptionRecord } from "@/application/ports/room-repository";
import { createCloseRoom } from "@/application/room/close-room";
import { createCreateRoom } from "@/application/room/create-room";
import { createGetRoom } from "@/application/room/get-room";
import { createListMyRooms } from "@/application/room/list-my-rooms";
import { createPurgeRooms } from "@/application/room/purge-rooms";
import { createVoteRoom } from "@/application/room/vote-room";
import { createFakeRestaurantRepository, createFakeUserRepository } from "./fakes";
import { createFakeRoomRepository, createFakeRoomSecrets } from "./room-fakes";

const HOUR = 3_600_000;
const SLUGS = ["a", "b", "c"];

const restaurant = (slug: string) => ({
  id: `id-${slug}`,
  slug,
  name: slug.toUpperCase(),
  zone: "Centro",
  address: "Calle 1",
  mapsUrl: null,
  photoUrl: null,
  category: "chicken" as const,
});

const user = (id: string, username: string | null) => ({
  id,
  username,
  googleId: `g-${id}`,
  passwordHash: null,
  name: "Nombre Real",
  email: `${id}@example.com`,
  avatarUrl: null,
});

function setup() {
  let current = new Date("2026-12-30T12:00:00Z");
  const now = () => current;
  const advance = (hours: number) => {
    current = new Date(current.getTime() + hours * HOUR);
  };
  const catalog = new Map<string, RoomOptionRecord>(
    SLUGS.map((slug) => [`id-${slug}`, { ...restaurant(slug), available: true }]),
  );
  const users = createFakeUserRepository([user("u1", "berni"), user("u2", null), user("u3", "otro")]);
  const restaurants = createFakeRestaurantRepository(SLUGS.map(restaurant));
  const rooms = createFakeRoomRepository(catalog, now);
  const secrets = createFakeRoomSecrets();
  return {
    advance,
    catalog,
    rooms,
    create: createCreateRoom({ users, restaurants, rooms, secrets, now }),
    vote: createVoteRoom({ users, rooms, secrets, now }),
    get: createGetRoom({ rooms, secrets, now }),
    close: createCloseRoom({ rooms, now }),
    list: createListMyRooms({ rooms, now }),
    purge: createPurgeRooms({ rooms, now }),
  };
}

let app: ReturnType<typeof setup>;
beforeEach(() => {
  app = setup();
});

async function newRoom(slugs = ["a", "b"]) {
  const result = await app.create({ userId: "u1", slugs });
  if (!result.ok) throw new Error(result.error);
  return result.token;
}

const guest = (token: string, nickname: string | null, selected = ["a"], guestSecret: string | null = null) =>
  app.vote({ token, nickname, selected, userId: null, guestSecret });

describe("crear sala", () => {
  it("exige @usuario", async () => {
    expect(await app.create({ userId: "u2", slugs: ["a", "b"] })).toEqual({ ok: false, error: "username_required" });
  });

  it.each([[["a"]], [["a", "a"]]])("rechaza %j", async (slugs) => {
    expect(await app.create({ userId: "u1", slugs })).toEqual({ ok: false, error: "invalid_options" });
  });

  it("rechaza un local que no está activo", async () => {
    expect(await app.create({ userId: "u1", slugs: ["a", "oculto"] })).toEqual({
      ok: false,
      error: "restaurant_unavailable",
    });
  });

  it("con 3 abiertas muestra las tres; al cerrar una deja crear", async () => {
    const tokens = [await newRoom(), await newRoom(), await newRoom()];
    const blocked = await app.create({ userId: "u1", slugs: ["a", "b"] });
    expect(blocked).toMatchObject({ ok: false, error: "too_many_rooms" });
    expect(blocked.ok === false && blocked.error === "too_many_rooms" && blocked.openRooms).toHaveLength(3);

    await app.close("u1", tokens[0] as string);
    expect((await app.create({ userId: "u1", slugs: ["a", "b"] })).ok).toBe(true);
  });

  it("las vencidas no cuentan", async () => {
    await newRoom();
    await newRoom();
    await newRoom();
    app.advance(25);
    expect((await app.create({ userId: "u1", slugs: ["a", "b"] })).ok).toBe(true);
  });
});

describe("votar", () => {
  it("cuenta al invitado y devuelve el secreto para su cookie", async () => {
    const token = await newRoom();
    const result = await guest(token, "Ana", ["a", "b"]);
    expect(result).toMatchObject({ ok: true, viewer: { isCreator: false, nickname: "Ana", selected: ["a", "b"] } });
    expect(result.ok && result.guestSecret).toBeTruthy();
    expect(result.ok && result.snapshot.participantCount).toBe(1);
  });

  it("cambiar la elección no cuenta dos veces y conserva el apodo", async () => {
    const token = await newRoom();
    const first = await guest(token, "Ana");
    const secret = first.ok ? first.guestSecret : null;
    const second = await guest(token, null, ["b"], secret);
    expect(second).toMatchObject({ ok: true, viewer: { nickname: "Ana", selected: ["b"] } });
    expect(second.ok && second.snapshot.participantCount).toBe(1);
    expect(second.ok && second.snapshot.options.map((o) => o.voters)).toEqual([[], ["Ana"]]);
  });

  it("valida el apodo y que no se repita", async () => {
    const token = await newRoom();
    expect(await guest(token, null)).toEqual({ ok: false, error: "nickname_required" });
    expect(await guest(token, "@berni")).toEqual({ ok: false, error: "nickname_invalid" });
    await guest(token, "Ana");
    expect(await guest(token, "ANA")).toEqual({ ok: false, error: "nickname_taken" });
  });

  it("quien creó la sala vota con su @usuario, sin secreto de invitado", async () => {
    const token = await newRoom();
    const result = await app.vote({ token, nickname: "Otro", selected: ["a"], userId: "u1", guestSecret: null });
    expect(result).toMatchObject({ ok: true, guestSecret: null, viewer: { isCreator: true, nickname: "@berni" } });
  });

  it("otra cuenta vota como invitada, con apodo", async () => {
    const token = await newRoom();
    const result = await app.vote({ token, nickname: null, selected: ["a"], userId: "u3", guestSecret: null });
    expect(result).toEqual({ ok: false, error: "nickname_required" });
  });

  it("rechaza locales ajenos, ocultos o una selección vacía", async () => {
    const token = await newRoom();
    expect(await guest(token, "Ana", ["c"])).toEqual({ ok: false, error: "option_unavailable" });
    expect(await guest(token, "Ana", [])).toEqual({ ok: false, error: "option_unavailable" });
    (app.catalog.get("id-a") as RoomOptionRecord).available = false;
    expect(await guest(token, "Ana", ["a"])).toEqual({ ok: false, error: "option_unavailable" });
  });

  it("admite como máximo 20 personas", async () => {
    const token = await newRoom();
    for (let i = 0; i < 20; i++) expect((await guest(token, `p${i}x`)).ok).toBe(true);
    expect(await guest(token, "tarde")).toEqual({ ok: false, error: "full" });
  });

  it("cerrada o vencida no admite votos", async () => {
    const closed = await newRoom();
    await app.close("u1", closed);
    expect(await guest(closed, "Ana")).toEqual({ ok: false, error: "closed" });

    const expired = await newRoom();
    app.advance(24);
    expect(await guest(expired, "Ana")).toEqual({ ok: false, error: "closed" });
  });

  it("un link que no existe no se encuentra", async () => {
    expect(await guest("no-existe", "Ana")).toEqual({ ok: false, error: "not_found" });
    expect(await guest("x".repeat(22), "Ana")).toEqual({ ok: false, error: "not_found" });
  });
});

describe("ver, cerrar y borrar", () => {
  it("el resultado no lleva ids ni marcas internas", async () => {
    const token = await newRoom();
    await guest(token, "Ana");
    const view = await app.get(token, { userId: null, guestSecret: null });
    const json = JSON.stringify(view);
    expect(json).not.toMatch(/id-a|u1|keyHash|creatorId|example\.com|Nombre Real/);
    expect(view?.viewer).toEqual({ isCreator: false, nickname: null, selected: [] });
  });

  it("solo quien la creó la cierra, y recién ahí hay ganador", async () => {
    const token = await newRoom();
    const voted = await guest(token, "Ana");
    expect(voted.ok && voted.snapshot.winners).toEqual([]);
    expect(await app.close("u3", token)).toEqual({ ok: false, error: "not_found" });
    expect(await app.close("u1", token)).toMatchObject({ ok: true, snapshot: { status: "closed", winners: ["a"] } });
    expect((await app.close("u1", token)).ok).toBe(true);
  });

  it("pasados 7 días deja de existir y se borra", async () => {
    const token = await newRoom();
    app.advance(24 + 7 * 24 + 1);
    expect(await app.get(token, { userId: "u1", guestSecret: null })).toBeNull();
    expect(await app.list("u1")).toEqual([]);
    await app.purge();
    expect(app.rooms.rooms.size).toBe(0);
  });
});
