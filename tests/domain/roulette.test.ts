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

describe("spinRoulette con varias comidas", () => {
  const list = (category: RouletteEntry["category"], total: number) =>
    Array.from({ length: total }, (_, index) => entry(`${category}-${index}`, { category }));
  const sequence = (...values: number[]) => () => values.shift()!;

  /** Recorre parejas de azar repartidas por igual y cuenta cuántas veces sale cada local. */
  function distribution(candidates: RouletteEntry[], previous?: string) {
    const steps = 60;
    const counts = new Map<string, number>();
    for (let first = 0; first < steps; first++) {
      for (let second = 0; second < steps; second++) {
        const winner = spinRoulette(candidates, sequence((first + 0.5) / steps, (second + 0.5) / steps), previous)!;
        counts.set(winner.slug, (counts.get(winner.slug) ?? 0) + 1 / steps ** 2);
      }
    }
    return counts;
  }
  const share = (counts: Map<string, number>, category: string) =>
    [...counts].filter(([slug]) => slug.startsWith(category)).reduce((sum, [, value]) => sum + value, 0);

  const all = [...list("chicken", 20), ...list("burger", 6), ...list("pizza", 5)];

  it("cada comida sale un tercio aunque tenga menos locales", () => {
    const counts = distribution(all);

    for (const category of ["chicken", "burger", "pizza"]) expect(share(counts, category)).toBeCloseTo(1 / 3);
  });

  it("dentro de una comida todos sus locales tienen la misma probabilidad", () => {
    const counts = distribution(all);

    expect(counts.size).toBe(all.length);
    expect(counts.get("chicken-0")).toBeCloseTo(1 / 3 / 20);
    expect(counts.get("chicken-19")).toBeCloseTo(1 / 3 / 20);
    expect(counts.get("pizza-4")).toBeCloseTo(1 / 3 / 5);
  });

  it("una comida sin candidatos no entra: las demás se reparten por igual", () => {
    const counts = distribution([...list("chicken", 20), ...list("pizza", 2)]);

    expect(share(counts, "chicken")).toBeCloseTo(1 / 2);
    expect(share(counts, "pizza")).toBeCloseTo(1 / 2);
  });

  it("también reparte por comida los candidatos de Algo seguro", () => {
    const rated = [...list("chicken", 8), ...list("burger", 1)];
    const counts = distribution(rouletteCandidates(rated, "any", "safe"));

    expect(share(counts, "burger")).toBeCloseTo(1 / 2);
  });

  it("no repite el anterior, ni cuando era el único de su comida", () => {
    const candidates = [...list("chicken", 3), ...list("burger", 1), ...list("pizza", 2)];
    const counts = distribution(candidates, "burger-0");

    expect(counts.has("burger-0")).toBe(false);
    expect(share(counts, "chicken")).toBeCloseTo(1 / 2);
    expect(share(counts, "pizza")).toBeCloseTo(1 / 2);
  });
});
