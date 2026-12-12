import { describe, expect, it } from "vitest";
import { createApproveSuggestion } from "@/application/suggestion/approve-suggestion";
import { slugCandidates } from "@/domain/restaurant/slug";
import { createFakeSuggestionRepository, fakeAdminAccess, type FakeSuggestion } from "./fakes";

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

const setup = (takenSlugs: string[] = []) => {
  const suggestions = createFakeSuggestionRepository([original], takenSlugs);
  return { suggestions, approve: createApproveSuggestion({ suggestions, getAdminAccess: fakeAdminAccess }) };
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
});
