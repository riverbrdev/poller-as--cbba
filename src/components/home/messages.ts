// Textos visibles de la home (hero, catálogo y metodología).

export const HERO_TEXT = {
  eyebrow: "Cochabamba · Ranking 2026",
  titleStart: "¿Dónde se come el mejor pollo broaster en la",
  titleHighlight: "llajta",
  titleEnd: "?",
  lead: "Descubre las mejores pollerías de Cochabamba con ComiDeli. Compara opiniones y califica sabor, porción, atención y local en un ranking hecho por la comunidad.",
  primaryAction: "Ver el ranking",
  secondaryAction: "Cómo se califica",
  restaurants: (count: number) => (count === 1 ? "pollería" : "pollerías"),
  zones: (count: number) => (count === 1 ? "zona" : "zonas"),
  criteria: "criterios",
  rateLogo: (name: string) => `Calificar ${name}`,
  favoriteTitle: "¿Tu favorita?",
  favoriteAction: "Califícala",
} as const;

export const TOP_TEXT = {
  eyebrow: "Ranking",
  title: "Las tres mejor calificadas",
  lead: "Así va la tabla según las calificaciones de la gente.",
  seeAll: "Ver el ranking completo",
} as const;

export const CATALOG_TEXT = {
  eyebrow: "Catálogo",
  title: "Ranking de pollos en Cochabamba",
  shortTitle: "Ranking de pollos",
  lead: "Busca por nombre, zona o dirección. Cada pollería entra al ranking cuando junta 10 calificaciones.",
  count: (count: number) => `${count} ${count === 1 ? "local" : "locales"}`,
  searchLabel: "Buscar pollería, zona o dirección",
  searchPlaceholder: "Busca tu pollería o zona…",
  sortLabel: "Ordenar pollerías",
  sortTop: "Top del ranking",
  sortName: "Nombre A–Z",
  zonesLabel: "Filtrar por zona",
  allZones: "Todas",
  empty: "Aún no hay pollerías en el catálogo. Vuelve pronto.",
  noResults: "No encontramos pollerías con esos filtros. Prueba con otro nombre o zona.",
  clearFilters: "Limpiar filtros",
} as const;

export const HEADER_TEXT = {
  restaurants: "Ranking",
  christmas: "Navidad",
  versus: "Versus",
  versusLabel: "Versus: duelo en vivo",
} as const;

export const FOOTER_TEXT = {
  tagline: "El ranking del pollo broaster de Cochabamba, calificado por la gente.",
  copyright: "© 2026 ComiDeli",
} as const;

export const VERSUS_TEXT = {
  eyebrow: "Duelo de Cochabamba",
  title: (left: string, right: string) => `${left} vs. ${right}`,
  lead: "Dos pollerías, una rivalidad. Un voto por persona, y quien tiene más votos va ganando.",
  leading: "Va ganando",
  status: (leader: string | null, total: number) =>
    total === 0 ? "El primer voto puede ser tuyo" : leader ? `${leader} va ganando` : "El duelo está empatado",
  votes: (count: number) => (count === 1 ? "1 voto" : `${count} votos`),
  totalVotes: (count: number) => (count === 1 ? "1 voto en el duelo" : `${count} votos en el duelo`),
  action: "Votar en el duelo",
  votedAction: (name: string) => `Tu voto está con ${name} · Ver el duelo`,
  seeRestaurant: (name: string) => `Ver ${name}`,
  tileLabel: (left: string, right: string) => `Versus: ${left} contra ${right}`,
  tileTitle: "El duelo",
  tileAction: "Votar",
} as const;

export const CARD_TEXT = {
  photoAlt: (name: string) => `Logo de ${name}`,
  noPhoto: (name: string) => `${name} sin foto`,
  rate: "Calificar",
  rateLabel: (name: string) => `Calificar ${name}`,
  map: "Mapa",
  mapLabel: (name: string) => `Ver ubicación de ${name} en el mapa`,
} as const;

export const SCORE_TEXT = {
  votes: (count: number) => (count === 1 ? "1 calificación" : `${count} calificaciones`),
  voting: (votes: number, minimum: number) => `${votes} de ${minimum} calificaciones`,
  /** Versiones cortas para la fila compacta del celular. */
  votesShort: (count: number) => `${count} calif.`,
  votingShort: (votes: number, minimum: number) => `${votes} de ${minimum}`,
  noVotes: "Sin calificaciones",
  beFirst: "Califícala primero",
  position: (position: number) => `#${position}`,
  /** Frase completa para lectores de pantalla: la fila visual se oculta. */
  ranked: (score: string, label: string, votes: number, position: number) =>
    `Puesto ${position} del ranking. Nota ${score} de 10, ${label}, ${votes} calificaciones.`,
  votingLabel: (score: string, label: string, votes: number, minimum: number) =>
    `Todavía fuera del ranking. Nota ${score} de 10, ${label}, ${votes} de ${minimum} calificaciones.`,
  unratedLabel: "Sin calificaciones todavía.",
} as const;

export const METHODOLOGY_TEXT = {
  eyebrow: "Cómo se califica",
  title: "Cuatro criterios, una nota del 1 al 10",
  lead: "Cada persona califica una vez por pollería. La nota de su calificación es el promedio de los cuatro criterios.",
  scaleLow: (label: string) => `1 · ${label}`,
  scaleHigh: (label: string) => `10 · ${label}`,
  stepsTitle: "Cómo entra una pollería al ranking",
  steps: [
    { title: "Elige", description: "Busca la pollería donde comiste." },
    { title: "Califica", description: "Pon una nota del 1 al 10 a cada criterio." },
    { title: "Rankea", description: "Con 10 calificaciones, la pollería entra al ranking." },
  ],
  suggestTitle: "¿Falta tu pollería favorita?",
  suggestLead: "Pronto podrás sugerirla para que se sume al catálogo después de una revisión.",
  suggestAction: "Calificar las que ya están",
} as const;
