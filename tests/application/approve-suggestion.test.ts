import { describe, expect, it } from "vitest";
import { createApproveSuggestion } from "@/application/suggestion/approve-suggestion";
import { slugCandidates } from "@/domain/restaurant/slug";
import type { SavePhotoError } from "@/application/ports/photo-store";
import { createFakePhotoStore, createFakeSuggestionRepository, fakeAdminAccess, type FakeSuggestion } from "./fakes";

const original: FakeSuggestion = {
  id: "s1",
  userId: "u1",
  suggestedBy: "juan",
  name: "copacavana",
  zone: "Norte",
  address: "por el centro",
  mapsUrl: null,
  createdAt: new Date("2026-12-01"),
  status: "pending",
};

const input = {
  adminUserId: "admin-1",
  suggestionId: "s1",
  name: " Pollos  Copacabana ",
  zone: "Centro",
  address: "Av. Ayacucho 123",
  mapsUrl: "https://maps.app.goo.gl/abc",
};

const photo = new Uint8Array([1]);

const setup = (takenSlugs: string[] = [], photoError?: SavePhotoError) => {
  const suggestions = createFakeSuggestionRepository([original], takenSlugs);
  const photos = createFakePhotoStore(photoError);
  const approve = createApproveSuggestion({ suggestions, photos, getAdminAccess: fakeAdminAccess });
  return { suggestions, photos, approve };
};

describe("approveSuggestion", () => {
  it("rechaza a quien no es admin sin cambiar nada (FR-016)", async () => {
    const { suggestions, approve } = setup();

    expect(await approve({ ...input, adminUserId: "u1" })).toEqual({ ok: false, error: "not_admin" });
    expect(suggestions.published()).toEqual([]);
    expect(suggestions.all()).toEqual([original]);
  });

  it("publica los datos corregidos, conserva lo que se envió y registra quién decidió (FR-012, FR-015)", async () => {
    const { suggestions, approve } = setup();

    expect(await approve(input)).toEqual({ ok: true, slug: "pollos-copacabana" });
    expect(suggestions.published()).toEqual([
      {
        name: "Pollos Copacabana",
        zone: "Centro",
        address: "Av. Ayacucho 123",
        mapsUrl: "https://maps.app.goo.gl/abc",
        slug: "pollos-copacabana",
        photoUrl: null,
      },
    ]);
    expect(suggestions.all()).toEqual([{ ...original, status: "approved", reviewedBy: "admin-1" }]);
  });

  it.each([
    [{ name: "" }, "invalid_name"],
    [{ zone: "Sacaba" }, "invalid_zone"],
    [{ address: "" }, "invalid_address"],
    [{ mapsUrl: "https://malo.com" }, "invalid_maps_url"],
  ])("con %o responde %s y la sugerencia sigue pendiente", async (overrides, error) => {
    const { suggestions, approve } = setup();

    expect(await approve({ ...input, ...overrides })).toEqual({ ok: false, error });
    expect(suggestions.all()).toEqual([original]);
  });

  it("solo vale la primera decisión, y un id que no existe responde igual", async () => {
    const { suggestions, approve } = setup();

    const results = await Promise.all([approve(input), approve(input)]);

    expect(results).toContainEqual({ ok: true, slug: "pollos-copacabana" });
    expect(results).toContainEqual({ ok: false, error: "already_reviewed" });
    expect(suggestions.published()).toHaveLength(1);
    expect(await approve({ ...input, suggestionId: "otra" })).toEqual({ ok: false, error: "already_reviewed" });
  });

  it("si la dirección web está ocupada, prueba la siguiente", async () => {
    const { approve } = setup(["pollos-copacabana"]);

    expect(await approve(input)).toEqual({ ok: true, slug: "pollos-copacabana-centro" });
  });

  it("si todas están ocupadas, avisa y la sugerencia sigue pendiente", async () => {
    const { suggestions, approve } = setup(slugCandidates("Pollos Copacabana", "Centro"));

    expect(await approve(input)).toEqual({ ok: false, error: "slug_unavailable" });
    expect(suggestions.all()).toEqual([original]);
  });

  it("publica con la foto que eligió el admin (FR-021)", async () => {
    const { suggestions, photos, approve } = setup();

    expect(await approve({ ...input, photo })).toMatchObject({ ok: true });
    expect(photos.stored()).toHaveLength(1);
    expect(suggestions.published()[0]?.photoUrl).toBe(photos.stored()[0]);
  });

  it.each(["invalid_photo", "photo_upload_failed"] as const)("con %s no publica y sigue pendiente", async (error) => {
    const { suggestions, approve } = setup([], error);

    expect(await approve({ ...input, photo })).toEqual({ ok: false, error });
    expect(suggestions.published()).toEqual([]);
    expect(suggestions.all()).toEqual([original]);
  });

  it("no sube la foto si no es admin o si los datos no valen", async () => {
    const { photos, approve } = setup();

    await approve({ ...input, photo, adminUserId: "u1" });
    await approve({ ...input, photo, name: "" });
    expect(photos.saved()).toBe(0);
  });

  it("borra la foto subida si al final no se publicó", async () => {
    const reviewed = setup();
    expect(await reviewed.approve({ ...input, photo, suggestionId: "otra" })).toEqual({ ok: false, error: "already_reviewed" });
    const full = setup(slugCandidates("Pollos Copacabana", "Centro"));
    expect(await full.approve({ ...input, photo })).toEqual({ ok: false, error: "slug_unavailable" });

    for (const { photos } of [reviewed, full]) {
      expect(photos.saved()).toBe(1);
      expect(photos.stored()).toEqual([]);
    }
  });

  it("conserva la foto si la base falla sin respuesta: la pollería pudo quedar publicada", async () => {
    const { suggestions, photos, approve } = setup();
    suggestions.approve = async () => {
      throw new Error("sin conexión");
    };

    await expect(approve({ ...input, photo })).rejects.toThrow("sin conexión");
    expect(photos.stored()).toHaveLength(1);
  });
});
