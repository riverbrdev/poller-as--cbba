// Textos visibles de la home (hero, catálogo y metodología).
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { MIN_VOTES_FOR_RANKING, MIN_VOTES_FOR_SCORE } from "@/domain/rating/ranking";
import type { RatingCriterion } from "@/domain/rating/criteria";
import type { FoodCategory } from "@/domain/restaurant/category";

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

/** La regla de la nota y del top, dicha igual en toda la web. */
export const SCORE_RULE = `Con ${MIN_VOTES_FOR_SCORE} calificaciones aparece la nota y con ${MIN_VOTES_FOR_RANKING} entra al top.`;

/** Textos del ranking de una comida. */
export function catalogText(category: FoodCategory) {
  const { food, one, many } = CATEGORY_TEXT[category];
  return {
    eyebrow: "Catálogo",
    title: `Ranking de ${food} en Cochabamba`,
    shortTitle: `Ranking de ${food}`,
    lead: `Busca por nombre, zona o dirección. ${SCORE_RULE}`,
    count: (count: number) => `${count} ${count === 1 ? "local" : "locales"}`,
    searchLabel: `Buscar ${one}, zona o dirección`,
    searchPlaceholder: `Busca tu ${one} o zona…`,
    sortLabel: `Ordenar ${many}`,
    sortTop: "Top del ranking",
    sortName: "Nombre A–Z",
    zonesLabel: "Filtrar por zona",
    allZones: "Todas",
    empty: `Aún no hay ${many} en el catálogo. Vuelve pronto.`,
    noResults: `No encontramos ${many} con esos filtros. Prueba con otro nombre o zona.`,
    clearFilters: "Limpiar filtros",
    noneRanked: SCORE_RULE,
  };
}

/** Portada cuando hay más de una comida. */
export const FOOD_HOME_TEXT = {
  titleStart: "¿Qué comemos hoy en la",
  lead: "Elige una comida y mira quién va primero según la gente de Cochabamba.",
  places: (category: FoodCategory, count: number) => `${count} ${count === 1 ? CATEGORY_TEXT[category].one : CATEGORY_TEXT[category].many}`,
  rouletteTitle: "No sé qué comer",
  rouletteAction: "Gira la ruleta",
  bestTitle: "El mejor de cada comida",
  bestLead: `Según las calificaciones de la gente. ${SCORE_RULE}`,
  first: "Va primero",
  seeRanking: "Ver ranking",
  seeRankingLabel: (category: FoodCategory) => `Ver el ranking de ${CATEGORY_TEXT[category].food}`,
  emptyTitle: (category: FoodCategory) => `Ninguna ${CATEGORY_TEXT[category].one} tiene nota todavía`,
  emptyLead: `La nota aparece con ${MIN_VOTES_FOR_SCORE} calificaciones. Si ya comiste en una, califícala.`,
  emptyAction: (category: FoodCategory) => `Calificar una ${CATEGORY_TEXT[category].one}`,
} as const;

export const HEADER_TEXT = {
  restaurants: "Ranking",
  christmas: "Navidad",
  versus: "Versus",
  versusLabel: "Versus: duelo en vivo",
} as const;

export const FOOTER_TEXT = {
  tagline: "El ranking de la comida de Cochabamba, calificado por la gente.",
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
  /** Versiones cortas para la fila compacta del celular. */
  votesShort: (count: number) => `${count} calif.`,
  votingShort: (votes: number, minimum: number) => `${votes} de ${minimum}`,
  toTop: "Por entrar al top",
  fresh: (votes: number, minimum: number) => `Nuevo · ${votes} de ${minimum}`,
  freshUnit: "calificaciones",
  noVotes: "Sin calificaciones",
  beFirst: "Califícala primero",
  position: (position: number) => `#${position}`,
  /** Frase completa para lectores de pantalla: la fila visual se oculta. */
  ranked: (score: string, label: string, votes: number, position: number) =>
    `Puesto ${position} del ranking. Nota ${score} de 10, ${label}, ${votes} calificaciones.`,
  votingLabel: (score: string, label: string, votes: number, minimum: number) =>
    `Por entrar al top. Nota ${score} de 10, ${label}, ${votes} de ${minimum} calificaciones.`,
  freshLabel: (votes: number, minimum: number) => `Nuevo, todavía sin nota. ${votes} de ${minimum} calificaciones.`,
  unratedLabel: "Sin calificaciones todavía.",
} as const;

export const METHODOLOGY_TEXT = {
  eyebrow: "Cómo se califica",
  title: "Cuatro criterios, una nota del 1 al 10",
  lead: "Cada persona califica una vez por pollería. La nota de su calificación es el promedio de los cuatro criterios.",
  scaleLow: (label: string) => `1 · ${label}`,
  scaleHigh: (label: string) => `10 · ${label}`,
  stepsTitle: "Cómo entra una pollería al top",
  steps: [
    { title: "Elige", description: "Busca la pollería donde comiste." },
    { title: "Califica", description: "Pon una nota del 1 al 10 a cada criterio." },
    { title: "Rankea", description: SCORE_RULE },
  ],
  suggestTitle: "¿Falta tu pollería favorita?",
  suggestLead: "Pronto podrás sugerirla para que se sume al catálogo después de una revisión.",
  suggestAction: "Calificar las que ya están",
} as const;

/** Metodología cuando hay varias comidas: las mismas cuatro notas, dichas en general. */
export const METHODOLOGY_ALL_FOOD = {
  lead: "Cada persona califica una vez por local. La nota de su calificación es el promedio de los cuatro criterios. Las preguntas cambian un poco según la comida.",
  stepsTitle: "Cómo entra un local al top",
  steps: [
    { title: "Elige", description: "Busca el local donde comiste." },
    { title: "Califica", description: "Pon una nota del 1 al 10 a cada criterio." },
    { title: "Rankea", description: SCORE_RULE },
  ],
  suggestTitle: "¿Falta tu local favorito?",
  criteria: [
    { key: "flavor", title: "Sabor", shortTitle: "Sabor", question: "¿Qué tan rico estaba?", lowLabel: "Insípido", highLabel: "Riquísimo" },
    { key: "portion", title: "Porción", shortTitle: "Porción", question: "¿Valió lo que pagaste?", lowLabel: "Muy poco", highLabel: "De sobra" },
    { key: "service", title: "Atención y rapidez", shortTitle: "Atención", question: "¿Cómo te atendieron y cuánto tardó?", lowLabel: "Lento o mal trato", highLabel: "Rápido y amable" },
    { key: "place", title: "Local y limpieza", shortTitle: "Local", question: "Limpieza y comodidad del lugar", lowLabel: "Sucio o incómodo", highLabel: "Impecable" },
  ] satisfies readonly RatingCriterion[],
} as const;
