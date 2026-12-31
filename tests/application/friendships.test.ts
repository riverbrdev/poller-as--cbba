import { describe, expect, it, vi } from "vitest";
import { createFriendshipUseCases } from "@/application/friendship/friendships";
import type { FriendshipRepository, FriendshipState } from "@/application/ports/friendship-repository";
import type { UserRecord, UserRepository } from "@/application/ports/user-repository";

function setup() {
  const user = (id: string, username: string | null): UserRecord => ({ id, username, googleId: id, passwordHash: null, name: "Private name", email: `${id}@example.com`, avatarUrl: null, role: "user" });
  const records = [user("a", "alice"), user("b", "bob"), user("c", "carol"), user("d", null)];
  const users = {
    findById: vi.fn(async (id: string) => records.find((u) => u.id === id) ?? null),
    findByUsername: vi.fn(async (name: string) => records.find((u) => u.username?.toLowerCase() === name) ?? null),
  } as unknown as UserRepository;
  const pairs = new Map<string, { requester: string; recipient: string; accepted: boolean }>();
  const key = (a: string, b: string) => [a, b].sort().join(":");
  const state = (a: string, b: string): FriendshipState => {
    const p = pairs.get(key(a, b));
    return !p ? "none" : p.accepted ? "friend" : p.requester === a ? "outgoing" : "incoming";
  };
  const friendships: FriendshipRepository = {
    getState: vi.fn(async (a, b) => state(a, b)),
    countIncoming: vi.fn(async (a) => [...pairs.values()].filter((p) => p.recipient === a && !p.accepted).length),
    list: vi.fn(async ({ viewerId, list, query, offset, limit }) => {
      const people = records.filter((u) => u.id !== viewerId && u.username && (list === "search" ? u.username.toLowerCase().startsWith(query) : list === "friends" ? state(viewerId, u.id) === "friend" : ["incoming", "outgoing"].includes(state(viewerId, u.id))))
        .map((u) => ({ username: u.username!, state: state(viewerId, u.id) }));
      return { people: people.slice(offset, offset + limit), hasMore: people.length > offset + limit };
    }),
    mutate: vi.fn(async (a, b, operation) => {
      const k = key(a, b); const p = pairs.get(k);
      if (operation === "send" && !p) { pairs.set(k, { requester: a, recipient: b, accepted: false }); return true; }
      if (!p) return false;
      if (operation === "accept" && !p.accepted && p.recipient === a) { p.accepted = true; return true; }
      if ((operation === "reject" && !p.accepted && p.recipient === a) || (operation === "cancel" && !p.accepted && p.requester === a) || (operation === "remove" && p.accepted)) { pairs.delete(k); return true; }
      return false;
    }),
  };
  return { cases: createFriendshipUseCases({ users, friendships }), users, friendships };
}

describe("amistades", () => {
  it("exige usuario y username, rechaza destinatario inválido y solicitud propia", async () => {
    const { cases, friendships } = setup();
    expect(await cases.mutateFriendship("missing", "bob", "send")).toEqual({ ok: false, error: "user_not_found" });
    expect(await cases.mutateFriendship("d", "bob", "send")).toEqual({ ok: false, error: "username_required" });
    expect(await cases.mutateFriendship("a", "@bob", "send")).toEqual({ ok: false, error: "target_not_found" });
    expect(await cases.mutateFriendship("a", "nobody", "send")).toEqual({ ok: false, error: "target_not_found" });
    expect(await cases.mutateFriendship("a", "ALICE", "send")).toEqual({ ok: false, error: "self" });
    expect(friendships.mutate).not.toHaveBeenCalled();
    expect(await cases.getFriendshipState("d", "bob")).toBeNull();
    expect(await cases.getFriendshipState("a", "alice")).toBeNull();
    expect(await cases.countIncomingFriendships("missing")).toBeNull();
  });

  it("respeta dirección, solicitudes repetidas y cruzadas, aceptación y eliminación", async () => {
    const { cases } = setup();
    expect(await cases.mutateFriendship("a", "BOB", "send")).toEqual({ ok: true });
    expect(await cases.getFriendshipState("a", "bob")).toBe("outgoing");
    expect(await cases.getFriendshipState("b", "alice")).toBe("incoming");
    expect(await cases.countIncomingFriendships("b")).toBe(1);
    for (const [actor, target, op] of [["a", "bob", "send"], ["b", "alice", "send"], ["a", "bob", "accept"], ["a", "bob", "reject"], ["b", "alice", "cancel"], ["a", "bob", "remove"]] as const) {
      expect(await cases.mutateFriendship(actor, target, op)).toEqual({ ok: false, error: "invalid_transition" });
    }
    expect(await cases.mutateFriendship("b", "alice", "accept")).toEqual({ ok: true });
    expect(await cases.getFriendshipState("a", "bob")).toBe("friend");
    expect(await cases.mutateFriendship("a", "bob", "cancel")).toEqual({ ok: false, error: "invalid_transition" });
    expect(await cases.mutateFriendship("a", "bob", "remove")).toEqual({ ok: true });
    expect(await cases.getFriendshipState("b", "alice")).toBe("none");
  });

  it("permite cancelar solo al emisor y rechazar solo al receptor", async () => {
    const { cases } = setup();
    await cases.mutateFriendship("a", "bob", "send");
    expect(await cases.mutateFriendship("a", "bob", "cancel")).toEqual({ ok: true });
    await cases.mutateFriendship("a", "bob", "send");
    expect(await cases.mutateFriendship("b", "alice", "reject")).toEqual({ ok: true });
    expect(await cases.countIncomingFriendships("b")).toBe(0);
  });

  it("limita listados al actor, normaliza búsqueda literal y valida paginación", async () => {
    const { cases, friendships } = setup();
    await cases.mutateFriendship("a", "bob", "send");
    expect(await cases.listFriendshipPeople("a", "requests", "ignored", 0)).toEqual({ people: [{ username: "bob", state: "outgoing" }], hasMore: false });
    expect(await cases.listFriendshipPeople("c", "requests", "", 0)).toEqual({ people: [], hasMore: false });
    await cases.listFriendshipPeople("a", "search", "  @BO_  ", 20);
    expect(friendships.list).toHaveBeenLastCalledWith({ viewerId: "a", list: "search", query: "bo_", offset: 20, limit: 20 });
    expect(await cases.listFriendshipPeople("a", "search", "bo%", 0)).toEqual({ people: [], hasMore: false });
    expect(await cases.listFriendshipPeople("a", "friends", "", -1)).toBeNull();
    expect(await cases.listFriendshipPeople("a", "friends", "", Number.MAX_SAFE_INTEGER + 1)).toBeNull();
    expect(await cases.listFriendshipPeople("d", "friends", "", 0)).toBeNull();
  });

  it("propaga errores del repositorio para que no parezcan resultados vacíos", async () => {
    const { cases, friendships } = setup();
    vi.mocked(friendships.list).mockRejectedValueOnce(new Error("unavailable"));
    await expect(cases.listFriendshipPeople("a", "friends", "", 0)).rejects.toThrow("unavailable");
  });
});
