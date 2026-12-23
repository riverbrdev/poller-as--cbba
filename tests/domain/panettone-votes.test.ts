import { describe, expect, it } from "vitest";
import { PANETTONE_SLUGS, isPanettoneSlug } from "@/domain/panettone/choices";
import { emptyPanettoneCounts, normalizePanettoneCounts, panettoneResult } from "@/domain/panettone/votes";

describe("Panetones: slugs válidos", () => {
  it("acepta solo los cinco panetones de la votación", () => {
    expect(PANETTONE_SLUGS).toHaveLength(5);
    for (const slug of PANETTONE_SLUGS) {
      expect(isPanettoneSlug(slug)).toBe(true);
    }
    expect(isPanettoneSlug("otro")).toBe(false);
    expect(isPanettoneSlug("")).toBe(false);
    expect(isPanettoneSlug(null)).toBe(false);
    expect(isPanettoneSlug(1)).toBe(false);
  });
});

describe("Panetones: resultado por upvotes", () => {
  it("sin votos no inventa líder ni porcentajes", () => {
    expect(panettoneResult(emptyPanettoneCounts())).toEqual({
      total: 0,
      counts: emptyPanettoneCounts(),
      percentages: emptyPanettoneCounts(),
      leader: null,
      leadersCount: 0,
    });
  });

  it("gana quien tiene más votos y los porcentajes suman 100", () => {
    const result = panettoneResult({
      donofrio: 5,
      arcor: 3,
      pil: 2,
      hipermaxi: 0,
      "la-suprema": 0,
    });
    expect(result.total).toBe(10);
    expect(result.leader).toBe("donofrio");
    expect(result.leadersCount).toBe(1);
    expect(result.percentages).toEqual({ donofrio: 50, arcor: 30, pil: 20, hipermaxi: 0, "la-suprema": 0 });
  });

  it("reconoce el empate en la cima", () => {
    const result = panettoneResult({ ...emptyPanettoneCounts(), donofrio: 4, arcor: 4 });
    expect(result.leader).toBeNull();
    expect(result.leadersCount).toBe(2);
    expect(result.total).toBe(8);
  });

  it("normaliza conteos incompletos o inválidos a cero", () => {
    const counts = normalizePanettoneCounts({
      donofrio: 2,
      arcor: -1,
      pil: 1.5,
      hipermaxi: Number.NaN,
      desconocido: 50,
    });
    expect(counts).toEqual({ ...emptyPanettoneCounts(), donofrio: 2 });
  });

  it("reparte los restos para que los porcentajes siempre sumen 100", () => {
    const result = panettoneResult({ ...emptyPanettoneCounts(), donofrio: 1, arcor: 1, pil: 1 });
    expect(result.total).toBe(3);
    expect(result.leader).toBeNull();
    expect(result.leadersCount).toBe(3);
    expect(Object.values(result.percentages).reduce((sum, value) => sum + value, 0)).toBe(100);
    expect(result.percentages.donofrio + result.percentages.arcor + result.percentages.pil).toBe(100);
  });
});
