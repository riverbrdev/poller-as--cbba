import { beforeEach, describe, expect, it, vi } from "vitest";
import { previewLocationAction, saveLocationAction } from "@/app/admin/ubicaciones/actions";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  updateTag: vi.fn(),
  getAdminAccess: vi.fn(),
  resolveLocationInput: vi.fn(),
  setRestaurantLocation: vi.fn(),
}));

vi.mock("next/cache", () => ({ updateTag: mocks.updateTag, cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/composition/auth", () => ({ auth: mocks.auth }));
vi.mock("@/composition/container", () => ({
  useCases: {
    getAdminAccess: mocks.getAdminAccess,
    resolveLocationInput: mocks.resolveLocationInput,
    setRestaurantLocation: mocks.setRestaurantLocation,
  },
}));

const input = { restaurantId: "3f2b8c1e-9d4a-4e7b-8a61-2c5d7e9f0a1b", latitude: -17.39, longitude: -66.15 };
const forbidden = { ok: false, error: "No tienes permiso para hacer esto." };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "u" } });
  mocks.getAdminAccess.mockResolvedValue({ ok: true, admin: { username: "admin" } });
});

describe("acciones de ubicaciones", () => {
  it.each([
    ["sin sesión", () => mocks.auth.mockResolvedValue(null)],
    ["sin ser admin", () => mocks.getAdminAccess.mockResolvedValue({ ok: false, reason: "not_admin" })],
  ])("%s no consulta ni escribe", async (_case, arrange) => {
    arrange();
    expect(await previewLocationAction({ text: "-17.39, -66.15" })).toEqual(forbidden);
    expect(await saveLocationAction(input)).toEqual(forbidden);
    expect(mocks.resolveLocationInput).not.toHaveBeenCalled();
    expect(mocks.setRestaurantLocation).not.toHaveBeenCalled();
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });

  it("guarda e invalida la caché del mapa", async () => {
    mocks.setRestaurantLocation.mockResolvedValue({ ok: true });
    expect(await saveLocationAction(input)).toEqual({ ok: true });
    expect(mocks.updateTag).toHaveBeenCalledExactlyOnceWith("restaurant-locations");
  });

  it("fuera de área no invalida la caché", async () => {
    mocks.setRestaurantLocation.mockResolvedValue({ ok: false, error: "outside_area" });
    expect(await saveLocationAction(input)).toMatchObject({ ok: false });
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });

  it("rechaza entrada inválida antes del caso de uso", async () => {
    expect(await saveLocationAction({ ...input, latitude: Number.NaN })).toMatchObject({ ok: false });
    expect(await saveLocationAction({ ...input, restaurantId: "x" })).toMatchObject({ ok: false });
    expect(await previewLocationAction(null as never)).toMatchObject({ ok: false });
    expect(mocks.setRestaurantLocation).not.toHaveBeenCalled();
    expect(mocks.resolveLocationInput).not.toHaveBeenCalled();
  });

  it("devuelve el texto pedido para un enlace sin punto", async () => {
    mocks.resolveLocationInput.mockResolvedValue({ ok: false, error: "link_without_point" });
    expect(await previewLocationAction({ text: "https://maps.app.goo.gl/abc" })).toEqual({
      ok: false,
      error: "Ese enlace no trae el punto exacto. En Google Maps, copia las coordenadas y pégalas aquí.",
    });
  });
});
