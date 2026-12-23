import { PANETTONE_SLUGS, type PanettoneSlug } from "./choices";

/** Conteo de upvotes por panetón, con todos los slugs presentes. */
export type PanettoneCounts = Record<PanettoneSlug, number>;

export type PanettoneVotingResult = {
  /** Suma de todos los upvotes. */
  total: number;
  counts: PanettoneCounts;
  /** Porcentaje entero por panetón; suma exactamente 100 cuando hay votos, si no todos son 0. */
  percentages: PanettoneCounts;
  /** Quién tiene más votos; null si no hay votos o hay empate en la cima. */
  leader: PanettoneSlug | null;
  /** Cantidad de panetones empatados en la cima (0 si no hay votos, 1 si hay líder único). */
  leadersCount: number;
};

/** Conteo vacío: ningún panetón tiene votos todavía. */
export function emptyPanettoneCounts(): PanettoneCounts {
  const counts = {} as PanettoneCounts;
  for (const slug of PANETTONE_SLUGS) {
    counts[slug] = 0;
  }
  return counts;
}

/**
 * Completos los slugs faltantes a 0 y descarta conteos inválidos (negativos, NaN, fracciones).
 * Los conteos vienen de agregaciones de la base de datos: se normalizan en el dominio.
 */
export function normalizePanettoneCounts(
  partial: Partial<Record<string, number>>,
): PanettoneCounts {
  const counts = emptyPanettoneCounts();
  for (const slug of PANETTONE_SLUGS) {
    const value = partial[slug];
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
      counts[slug] = value;
    }
  }
  return counts;
}

/**
 * Resultado de la votación por upvotes: gana quien tenga más votos.
 * Los porcentajes usan el método del resto mayor para que siempre sumen 100 (con votos),
 * sin favorecer a los últimos panetones de la lista.
 */
export function panettoneResult(counts: PanettoneCounts): PanettoneVotingResult {
  const normalized = normalizePanettoneCounts(counts);
  const total = PANETTONE_SLUGS.reduce((sum, slug) => sum + normalized[slug], 0);
  const max = Math.max(...PANETTONE_SLUGS.map((slug) => normalized[slug]));
  const leaders = total === 0 ? [] : PANETTONE_SLUGS.filter((slug) => normalized[slug] === max);

  const percentages = emptyPanettoneCounts();
  if (total > 0) {
    const remainders: { slug: PanettoneSlug; fraction: number }[] = [];
    let assigned = 0;
    for (const slug of PANETTONE_SLUGS) {
      const exact = (normalized[slug] * 100) / total;
      percentages[slug] = Math.floor(exact);
      assigned += percentages[slug];
      remainders.push({ slug, fraction: exact - percentages[slug] });
    }
    // Reparte los puntos que quedaron a los mayores restos; empates se resuelven por orden fijo.
    remainders
      .sort((a, b) => b.fraction - a.fraction || PANETTONE_SLUGS.indexOf(a.slug) - PANETTONE_SLUGS.indexOf(b.slug))
      .slice(0, 100 - assigned)
      .forEach(({ slug }) => {
        percentages[slug] += 1;
      });
  }

  return {
    total,
    counts: normalized,
    percentages,
    leader: leaders.length === 1 ? leaders[0] ?? null : null,
    leadersCount: leaders.length,
  };
}
