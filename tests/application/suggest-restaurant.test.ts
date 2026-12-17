import { describe, expect, it } from "vitest";
import { createSuggestRestaurant } from "@/application/suggestion/suggest-restaurant";
import {
  createFakeSuggestionQuota,
  createFakeSuggestionRepository,
  createFakeUserRepository,
  type FakeSuggestion,
} from "./fakes";

const account = (overrides: { id?: string; username?: string | null } = {}) => ({
  id: "u1",
  username: "juan",
  googleId: null,
  passwordHash: "hash",
  name: "Juan",
  email: "juan@example.com",
  avatarUrl: null,
  ...overrides,
});

const input = { userId: "u1", name: "Pollos Copacabana", zone: "Centro", address: "Av. Ayacucho 123", mapsUrl: "" };

const suggestion = (overrides: Partial<FakeSuggestion> = {}): FakeSuggestion => ({
  id: "s1",
  userId: "u1",
  suggestedBy: "juan",
  name: "Pollos Copacabana",
  zone: "Centro",
  address: "Av. Ayacucho 123",
  mapsUrl: null,
  createdAt: new Date("2026-12-01"),
  status: "pending",
  ...overrides,
});

function setup(options: { user?: ReturnType<typeof account>; existing?: FakeSuggestion[]; limit?: number } = {}) {
  const suggestions = createFakeSuggestionRepository(options.existing);
  const quota = createFakeSuggestionQuota(options.limit);
  const users = createFakeUserRepository([options.user ?? account()]);
  return { suggestions, quota, suggestRestaurant: createSuggestRestaurant({ users, suggestions, quota }) };
}

describe("suggestRestaurant", () => {
  it("guarda la sugerencia como pendiente, con los datos normalizados", async () => {
    const { suggestRestaurant, suggestions, quota } = setup();

    expect(await suggestRestaurant({ ...input, name: "  Pollos   Copacabana " })).toEqual({ ok: true });
    expect(suggestions.all()).toMatchObject([
      { userId: "u1", name: "Pollos Copacabana", zone: "Centro", mapsUrl: null, status: "pending" },
    ]);
    expect(quota.used()).toBe(1);
  });

  it.each([
    [{ name: "" }, "invalid_name"],
    [{ zone: "Quillacollo" }, "invalid_zone"],
    [{ address: "" }, "invalid_address"],
    [{ mapsUrl: "https://malo.com" }, "invalid_maps_url"],
  ])("rechaza %o con %s sin gastar un envío", async (overrides, error) => {
    const { suggestRestaurant, suggestions, quota } = setup();

    expect(await suggestRestaurant({ ...input, ...overrides })).toEqual({ ok: false, error });
    expect(suggestions.all()).toEqual([]);
    expect(quota.used()).toBe(0);
  });

  it("exige una cuenta que exista y que tenga @usuario", async () => {
    expect(await setup().suggestRestaurant({ ...input, userId: "nadie" })).toEqual({ ok: false, error: "user_not_found" });
    expect(await setup({ user: account({ username: null }) }).suggestRestaurant(input)).toEqual({
      ok: false,
      error: "username_required",
    });
  });

  it("avisa si la persona ya la sugirió y sigue pendiente, aunque la escriba distinto, sin gastar un envío", async () => {
    const { suggestRestaurant, quota } = setup({ existing: [suggestion()] });

    expect(await suggestRestaurant({ ...input, name: "COPACÁBANA" })).toEqual({ ok: false, error: "already_pending" });
    expect(quota.used()).toBe(0);
  });

  it("acepta el mismo nombre en otra zona, de otra persona o después de un rechazo", async () => {
    const otherZone = setup({ existing: [suggestion({ zone: "Sur" })] });
    const otherPerson = setup({ existing: [suggestion({ userId: "u2" })] });
    const afterRejection = setup({ existing: [suggestion({ status: "rejected" })] });

    expect(await otherZone.suggestRestaurant(input)).toEqual({ ok: true });
    expect(await otherPerson.suggestRestaurant(input)).toEqual({ ok: true });
    expect(await afterRejection.suggestRestaurant(input)).toEqual({ ok: true });
  });

  it("dos envíos simultáneos dejan una sola sugerencia", async () => {
    const { suggestRestaurant, suggestions } = setup();

    const results = await Promise.all([suggestRestaurant(input), suggestRestaurant(input)]);

    expect(results).toContainEqual({ ok: true });
    expect(results).toContainEqual({ ok: false, error: "already_pending" });
    expect(suggestions.all()).toHaveLength(1);
  });

  it("rechaza el envío que pasa el límite", async () => {
    const { suggestRestaurant, suggestions } = setup({ limit: 1 });
    await suggestRestaurant(input);

    expect(await suggestRestaurant({ ...input, name: "Otra distinta" })).toEqual({ ok: false, error: "rate_limited" });
    expect(suggestions.all()).toHaveLength(1);
  });
});
