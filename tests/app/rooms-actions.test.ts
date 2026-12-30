import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRoomAction, voteRoomAction } from "@/app/_actions/rooms";
import { GET } from "@/app/api/salas/[token]/route";

const TOKEN = "AbC_-0123456789abcdefg";

const mocks = vi.hoisted(() => ({
  createRoom: vi.fn(),
  voteRoom: vi.fn(),
  getRoom: vi.fn(),
  setCookie: vi.fn(),
  allowed: { value: true },
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn(), connection: async () => {} }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, set: mocks.setCookie }),
}));
vi.mock("@/composition/auth", () => ({ auth: async () => ({ user: { id: "user-1" } }) }));
vi.mock("@/composition/container", () => {
  const limiter = { limit: async () => ({ success: mocks.allowed.value }) };
  return {
    clientIpFromHeaders: () => "ip",
    rateLimiters: { roomCreate: limiter, roomVote: limiter },
    useCases: { createRoom: mocks.createRoom, voteRoom: mocks.voteRoom, getRoom: mocks.getRoom, purgeRooms: vi.fn() },
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.allowed.value = true;
});

describe("voteRoomAction", () => {
  const input = { token: TOKEN, nickname: "Ana", selected: ["lolo"] };

  it("tras un voto exitoso crea la cookie y no devuelve el secreto", async () => {
    mocks.voteRoom.mockResolvedValue({ ok: true, snapshot: {}, viewer: {}, guestSecret: "secreto" });
    const result = await voteRoomAction(input);
    expect(result).toEqual({ ok: true, snapshot: {}, viewer: {} });
    expect(mocks.setCookie).toHaveBeenCalledWith(
      "cd_guest",
      "secreto",
      expect.objectContaining({ httpOnly: true, sameSite: "lax", maxAge: 31 * 24 * 60 * 60 }),
    );
  });

  it("si el voto falla no crea ninguna cookie", async () => {
    mocks.voteRoom.mockResolvedValue({ ok: false, error: "closed" });
    expect(await voteRoomAction(input)).toEqual({ ok: false, error: "closed" });
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });

  it("valida la entrada y el límite antes del caso de uso", async () => {
    expect(await voteRoomAction({ ...input, token: "x" })).toEqual({ ok: false, error: "invalid_input" });
    expect(await voteRoomAction({ ...input, selected: [] })).toEqual({ ok: false, error: "invalid_input" });
    mocks.allowed.value = false;
    expect(await voteRoomAction(input)).toEqual({ ok: false, error: "rate_limited" });
    expect(mocks.voteRoom).not.toHaveBeenCalled();
  });
});

describe("createRoomAction", () => {
  it("usa el id de la sesión, nunca uno del cliente", async () => {
    mocks.createRoom.mockResolvedValue({ ok: true, token: TOKEN });
    const forged = { slugs: ["a", "b"], userId: "otro" };
    expect(await createRoomAction(forged)).toEqual({ ok: true, token: TOKEN });
    expect(mocks.createRoom).toHaveBeenCalledWith({ userId: "user-1", slugs: ["a", "b"] });
  });
});

describe("GET /api/salas/[token]", () => {
  const get = (token: string) => GET(new Request("http://localhost"), { params: Promise.resolve({ token }) });

  it("con un token mal formado responde 404 sin consultar la base", async () => {
    const response = await get("corto");
    expect(response.status).toBe(404);
    expect(mocks.getRoom).not.toHaveBeenCalled();
  });

  it("devuelve solo el estado público, sin caché ni cookies", async () => {
    mocks.getRoom.mockResolvedValue({ snapshot: { status: "open" }, viewer: { isCreator: false } });
    const response = await get(TOKEN);
    expect(await response.json()).toEqual({ status: "open" });
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("Set-Cookie")).toBeNull();
    expect(mocks.setCookie).not.toHaveBeenCalled();
    expect(mocks.getRoom).toHaveBeenCalledWith(TOKEN, { userId: null, guestSecret: null });
  });
});
