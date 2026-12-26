import { beforeEach, describe, expect, it, vi } from "vitest";
import { joinRaffleAction } from "@/app/_actions/raffle";
import { RAFFLE_ERROR_TEXT } from "@/components/raffle/messages";

const { refresh, joinRaffle } = vi.hoisted(() => ({ refresh: vi.fn(), joinRaffle: vi.fn() }));

vi.mock("next/cache", () => ({ refresh }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(), unstable_rethrow: vi.fn() }));
vi.mock("@/composition/auth", () => ({ auth: async () => ({ user: { id: "user-1" } }) }));
vi.mock("@/composition/container", () => ({
  rateLimiters: { raffle: { limit: async () => ({ success: true }) } },
  useCases: { joinRaffle },
}));

function submit() {
  const form = new FormData();
  form.set("fullName", "Ana Pérez");
  form.set("phone", "71234567");
  return joinRaffleAction({}, form);
}

// La pantalla tras inscribirse sale del servidor (puede que ya cumpliera los pasos): la acción debe refrescarla.
describe("joinRaffleAction: estado real tras inscribirse", () => {
  beforeEach(() => vi.clearAllMocks());

  it("refresca la página al registrar la participación", async () => {
    joinRaffle.mockResolvedValue({ ok: true });
    expect(await submit()).toEqual({ joined: true });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("también refresca si ya estaba inscrita", async () => {
    joinRaffle.mockResolvedValue({ ok: false, error: "already_participated" });
    await submit();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("no refresca ante un error, para no perder lo escrito", async () => {
    joinRaffle.mockResolvedValue({ ok: false, error: "phone_taken" });
    expect((await submit()).fieldErrors?.phone).toBe(RAFFLE_ERROR_TEXT.phoneTaken);
    expect(refresh).not.toHaveBeenCalled();
  });
});
