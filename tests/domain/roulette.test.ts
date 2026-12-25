import { describe, expect, it } from "vitest";
import { rouletteCandidates, spinRoulette, type RouletteEntry } from "@/domain/restaurant/roulette";

const entry = (slug: string, extra: Partial<RouletteEntry> = {}): RouletteEntry => ({
  slug,
  category: "chicken",
  score: 7,
  ratingCount: 5,
  ...extra,
});
const slugs = (entries: RouletteEntry[]) => entries.map((item) => item.slug);

describe("rouletteCandidates", () => {
  const entries = [
    entry("pollo"),
    entry("nuevo", { score: null, ratingCount: 0 }),
    entry("burger", { category: "burger", score: 9 }),
    entry("pizza", { category: "pizza", score: 8, ratingCount: 2 }),
  ];

  it("any: todos los del filtro, con o sin calificaciones", () => {
    expect(slugs(rouletteCandidates(entries, "any", "any"))).toEqual(["pollo", "nuevo", "burger", "pizza"]);
    expect(slugs(rouletteCandidates(entries, "chicken", "any"))).toEqual(["pollo", "nuevo"]);
  });

  it("safe: exige 3 calificaciones", () => {
    expect(slugs(rouletteCandidates(entries, "any", "safe"))).toEqual(["burger", "pollo"]);
    expect(rouletteCandidates(entries, "pizza", "safe")).toEqual([]);
    expect(slugs(rouletteCandidates([entry("justo", { ratingCount: 3 })], "any", "safe"))).toEqual(["justo"]);
  });

  it("safe: solo los 10 de mejor nota, también mezclando comidas", () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      entry(`local-${i}`, { score: i, category: i % 2 === 0 ? "burger" : "pizza" }),
    );
    const top = rouletteCandidates(many, "any", "safe");

    expect(top).toHaveLength(10);
    expect(slugs(top)).not.toContain("local-0");
    expect(slugs(top)).not.toContain("local-1");
  });

  it("safe: en empate gana quien tiene más calificaciones", () => {
    const tied = Array.from({ length: 10 }, (_, i) => entry(`a-${i}`, { score: 8, ratingCount: 4 }));
    const top = slugs(rouletteCandidates([...tied, entry("z-mas-votos", { score: 8, ratingCount: 9 })], "any", "safe"));

    expect(top[0]).toBe("z-mas-votos");
    expect(top).not.toContain("a-9");
  });

  it("no modifica la lista original", () => {
    const original = slugs(entries);
    rouletteCandidates(entries, "any", "safe");
    expect(slugs(entries)).toEqual(original);
  });
});

describe("spinRoulette", () => {
  const list = [entry("a"), entry("b"), entry("c")];

  it.each([
    [0, "a"],
    [0.5, "b"],
    [0.999999, "c"],
    [1, "c"],
  ])("con azar %s sale %s", (value, expected) => {
    expect(spinRoulette(list, () => value)?.slug).toBe(expected);
  });

  it("sin candidatos devuelve null", () => {
    expect(spinRoulette([], () => 0)).toBeNull();
  });

  it("no repite el anterior si hay otro", () => {
    expect(spinRoulette(list, () => 0, "a")?.slug).toBe("b");
    expect(spinRoulette(list, () => 0.999, "c")?.slug).toBe("b");
  });

  it("con un solo candidato lo repite", () => {
    expect(spinRoulette([entry("a")], () => 0.7, "a")?.slug).toBe("a");
  });
});
