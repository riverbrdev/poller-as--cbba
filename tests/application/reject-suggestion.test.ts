import { describe, expect, it } from "vitest";
import { createRejectSuggestion } from "@/application/suggestion/reject-suggestion";
import { createFakeSuggestionRepository, fakeAdminAccess, type FakeSuggestion } from "./fakes";

const original: FakeSuggestion = {
  id: "s1",
  userId: "u1",
  suggestedBy: "juan",
  name: "Copacabana",
  zone: "Centro",
  address: "Av. Ayacucho 123",
  mapsUrl: null,
  createdAt: new Date("2026-12-01"),
  status: "pending",
};

const setup = () => {
  const suggestions = createFakeSuggestionRepository([original]);
  return { suggestions, reject: createRejectSuggestion({ suggestions, getAdminAccess: fakeAdminAccess }) };
};

describe("rejectSuggestion", () => {
  it("rechaza a quien no es admin sin cambiar nada (FR-016)", async () => {
    const { suggestions, reject } = setup();

    expect(await reject({ adminUserId: "u1", suggestionId: "s1" })).toEqual({ ok: false, error: "not_admin" });
    expect(suggestions.all()).toEqual([original]);
  });

  it("marca la sugerencia como rechazada, sin publicar nada, una sola vez", async () => {
    const { suggestions, reject } = setup();

    expect(await reject({ adminUserId: "admin-1", suggestionId: "s1" })).toEqual({ ok: true });
    expect(suggestions.all()).toEqual([{ ...original, status: "rejected", reviewedBy: "admin-1" }]);
    expect(suggestions.published()).toEqual([]);
    expect(await reject({ adminUserId: "admin-1", suggestionId: "s1" })).toEqual({ ok: false, error: "already_reviewed" });
  });
});
