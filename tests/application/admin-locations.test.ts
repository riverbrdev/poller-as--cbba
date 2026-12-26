import { describe, expect, it, vi } from "vitest";
import { createListRestaurantLocations } from "@/application/admin/list-restaurant-locations";
import { createResolveLocationInput } from "@/application/admin/resolve-location-input";
import { createSetRestaurantLocation } from "@/application/admin/set-restaurant-location";
import type { GetAdminAccess } from "@/application/raffle/admin-guard";
import { createFakeRestaurantLocationRepository } from "./fakes";

const place = { latitude: -17.3763294, longitude: -66.1495292 };
const other = { latitude: -17.39, longitude: -66.16 };
const target = "https://www.google.com/maps/place/X/@-17.4,-66.2,17z/data=!3d-17.3763294!4d-66.1495292";

const admin: GetAdminAccess = async () => ({ ok: true, admin: { username: "admin" } });
const notAdmin: GetAdminAccess = async () => ({ ok: false, reason: "not_admin" });

function setup(getAdminAccess = admin, resolved: string | null = target) {
  const locations = createFakeRestaurantLocationRepository([{ restaurantId: "a", location: place }]);
  const listAll = vi.spyOn(locations, "listAll");
  const update = vi.spyOn(locations, "update");
  const resolve = vi.fn(async (): Promise<string | null> => resolved);
  const deps = { locations, getAdminAccess, links: { resolve } };
  return {
    listAll,
    update,
    resolve,
    list: createListRestaurantLocations(deps),
    preview: createResolveLocationInput(deps),
    save: createSetRestaurantLocation(deps),
  };
}

describe("ubicaciones del admin", () => {
  it("sin admin no consulta, no abre enlaces ni escribe", async () => {
    const { list, preview, save, listAll, update, resolve } = setup(notAdmin);
    const forbidden = { ok: false, error: "forbidden" };
    expect(await list("u")).toEqual(forbidden);
    expect(await preview("u", "https://maps.app.goo.gl/abc")).toEqual(forbidden);
    expect(await save("u", { restaurantId: "a", location: other })).toEqual(forbidden);
    expect(listAll).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(resolve).not.toHaveBeenCalled();
  });

  it("lista para el admin", async () => {
    const result = await setup().list("u");
    expect(result.ok && result.restaurants).toHaveLength(1);
  });

  it("lee coordenadas sin abrir ningún enlace", async () => {
    const { preview, resolve } = setup();
    expect(await preview("u", "-17.3763294, -66.1495292")).toEqual({ ok: true, location: place });
    expect(resolve).not.toHaveBeenCalled();
  });

  it("resuelve un enlace corto entregando solo el código", async () => {
    const { preview, resolve, update } = setup();
    expect(await preview("u", "https://maps.app.goo.gl/AbC_1-2?g_st=x")).toEqual({ ok: true, location: place });
    expect(resolve).toHaveBeenCalledExactlyOnceWith("AbC_1-2");
    expect(update).not.toHaveBeenCalled();
  });

  it.each([
    ["sin redirección", null],
    ["a otro enlace corto", "https://maps.app.goo.gl/otro"],
    ["a una página sin punto", "https://www.google.com/maps/@-17.39,-66.15,17z"],
    ["a otro sitio", "https://evil.example/?q=-17.39,-66.15"],
  ])("un enlace %s no trae el punto", async (_case, resolved) => {
    const { preview, resolve } = setup(admin, resolved);
    expect(await preview("u", "https://maps.app.goo.gl/abc")).toEqual({ ok: false, error: "link_without_point" });
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it("distingue texto ilegible y enlace que no responde", async () => {
    const { preview, resolve } = setup();
    expect(await preview("u", "hola")).toEqual({ ok: false, error: "unreadable" });
    resolve.mockRejectedValueOnce(new Error("timeout"));
    expect(await preview("u", "https://maps.app.goo.gl/abc")).toEqual({ ok: false, error: "link_unavailable" });
  });

  it.each([
    ["coordenadas", "-16.4897, -68.1193", target],
    ["un enlace largo", "https://www.google.com/maps?q=-16.4897,-68.1193", target],
    ["un enlace corto", "https://maps.app.goo.gl/abc", "https://www.google.com/maps?q=-16.4897,-68.1193"],
  ])("avisa que %s está fuera de Cochabamba", async (_case, text, resolved) => {
    const { preview } = setup(admin, resolved);
    expect(await preview("u", text)).toEqual({ ok: false, error: "outside_area" });
  });

  it("un enlace sin https y sin punto se trata como enlace", async () => {
    const { preview } = setup();
    expect(await preview("u", "google.com/maps/place/X")).toEqual({ ok: false, error: "link_without_point" });
  });

  it("guarda dentro del área y avisa si el local no existe", async () => {
    const { save, update } = setup();
    expect(await save("u", { restaurantId: "a", location: other })).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith("a", other);
    expect(await save("u", { restaurantId: "z", location: other })).toEqual({ ok: false, error: "not_found" });
  });

  it("fuera de área no guarda", async () => {
    const { save, update } = setup();
    const laPaz = { latitude: -16.4897, longitude: -68.1193 };
    expect(await save("u", { restaurantId: "a", location: laPaz })).toEqual({ ok: false, error: "outside_area" });
    expect(update).not.toHaveBeenCalled();
  });
});
