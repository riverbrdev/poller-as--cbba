import { describe, expect, it, vi } from "vitest";
import { createListPendingSuggestions, PENDING_PAGE_SIZE } from "@/application/suggestion/list-pending-suggestions";
import { createFakeSuggestionRepository, fakeAdminAccess, type FakeSuggestion } from "./fakes";

const suggestion = (overrides: Partial<FakeSuggestion> = {}): FakeSuggestion => ({
  id: "s1",
  userId: "u1",
  suggestedBy: "juan",
  name: "Copacabana",
  zone: "Centro",
  address: "Av. Ayacucho 123",
  mapsUrl: null,
  createdAt: new Date("2026-12-01"),
  status: "pending",
  ...overrides,
});

const setup = (existing: FakeSuggestion[]) => {
  const suggestions = createFakeSuggestionRepository(existing);
  return { suggestions, list: createListPendingSuggestions({ suggestions, getAdminAccess: fakeAdminAccess }) };
};

describe("listPendingSuggestions", () => {
  it("rechaza a quien no es admin sin leer las sugerencias (FR-016)", async () => {
    const { suggestions, list } = setup([suggestion()]);
    const listPending = vi.spyOn(suggestions, "listPending");

    expect(await list("u1")).toEqual({ ok: false, error: "not_admin" });
    expect(listPending).not.toHaveBeenCalled();
  });

  it("lista solo las pendientes, de la más antigua a la más nueva, con el @usuario", async () => {
    const { list } = setup([
      suggestion({ id: "nueva", createdAt: new Date("2026-12-03") }),
      suggestion({ id: "vieja", createdAt: new Date("2026-12-01") }),
      suggestion({ id: "aprobada", status: "approved" }),
    ]);

    const result = await list("admin-1");

    if (!result.ok) throw new Error(result.error);
    expect(result.total).toBe(2);
    expect(result.suggestions.map((item) => item.id)).toEqual(["vieja", "nueva"]);
    expect(result.suggestions[0]).toMatchObject({ suggestedBy: "juan" });
    expect(result.suggestions[0]).not.toHaveProperty("userId");
  });

  it("muestra como máximo una tanda, pero informa el total real", async () => {
    const { list } = setup(
      Array.from({ length: PENDING_PAGE_SIZE + 5 }, (_, index) => suggestion({ id: `s${index}`, name: `Local ${index}` })),
    );

    const result = await list("admin-1");

    if (!result.ok) throw new Error(result.error);
    expect(result.suggestions).toHaveLength(PENDING_PAGE_SIZE);
    expect(result.total).toBe(PENDING_PAGE_SIZE + 5);
  });
});
