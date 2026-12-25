// Textos visibles del perfil de pollería (detalle y reseñas).
import { SCORE_TEXT } from "@/components/home/messages";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { MIN_VOTES_FOR_SCORE } from "@/domain/rating/ranking";
import type { FoodCategory } from "@/domain/restaurant/category";

export const DETAIL_TEXT = {
  backToRanking: "Volver al ranking",
  position: (position: number) => `#${position} en Cochabamba`,
  voting: (votes: number, minimum: number) => `${SCORE_TEXT.toTop} · ${SCORE_TEXT.votingShort(votes, minimum)}`,
  fresh: SCORE_TEXT.fresh,
  unrated: "Sin calificaciones todavía",
  votes: (count: number) => (count === 1 ? "1 calificación" : `${count} calificaciones`),
  outOf: "/ 10",
  noScore: "Todavía no tiene nota",
  noScoreHelp: `Su nota aparece con ${MIN_VOTES_FOR_SCORE} calificaciones.`,
  freshScoreHelp: (votes: number) => {
    const missing = MIN_VOTES_FOR_SCORE - votes;
    return `Su nota aparece con ${MIN_VOTES_FOR_SCORE} calificaciones: ${missing === 1 ? "falta 1" : `faltan ${missing}`}.`;
  },
  noCriterionScore: "Todavía sin nota",
  bayesHelp: "La nota general pondera la cantidad de calificaciones para que el ranking sea justo.",
  criteriaTitle: "Así la calificaron",
  map: "Ver en el mapa",
  mapLabel: (name: string) => `Ver ${name} en el mapa (se abre en otra pestaña)`,
  photoAlt: (name: string) => `Logo de ${name}`,
  noPhoto: (name: string) => `${name} sin foto`,
  scoreLabel: "Nota general",
  notFoundTitle: "No encontramos esta pollería",
  localNotFoundTitle: "No encontramos este local",
  notFoundLead: "Puede que ya no esté disponible.",
} as const;

export const REVIEW_TEXT = {
  title: "Reseñas de la comunidad",
  lead: "Opiniones de quienes ya comieron ahí.",
  filtersLabel: "Filtrar reseñas",
  all: (count: number) => `Todas (${count})`,
  featured: "Comentarios destacados",
  withComment: (count: number) => `Con comentarios (${count})`,
  loadMore: (remaining: number) => `Cargar más opiniones (${remaining} ${remaining === 1 ? "restante" : "restantes"})`,
  mine: "Tu reseña",
  avatarAlt: (username: string) => `Foto de @${username}`,
  overallLabel: (overall: string) => `Nota de esta calificación: ${overall} de 10`,
  emptyTitle: "Todavía nadie la calificó",
  emptyLead: "Sé la primera persona en contar qué tal estuvo.",
  emptyAction: (category: FoodCategory) => `Calificar esta ${CATEGORY_TEXT[category].one}`,
  emptyFilter: "No hay reseñas con este filtro todavía.",
  seeMine: "Ver tu reseña",
} as const;

export const HELPFUL_TEXT = {
  label: (count: number) => `Útil (${count})`,
  ownReview: "No puedes marcar tu propia reseña",
} as const;

const HELPFUL_ERRORS: Record<string, string> = {
  rate_limited: "Marcaste muchas reseñas seguidas. Espera un rato e inténtalo de nuevo.",
  own_review: "No puedes marcar tu propia reseña.",
  username_required: "Elige tu @usuario para poder marcar reseñas.",
  review_not_found: "Esta reseña ya no está disponible.",
};

/** Texto visible para cada código de error de "Útil". */
export function helpfulErrorMessage(code: string): string {
  return HELPFUL_ERRORS[code] ?? "No pudimos guardar tu marca. Inténtalo de nuevo.";
}

export const SHARE_TEXT = {
  rate: (category: FoodCategory) => `Calificar esta ${CATEGORY_TEXT[category].one}`,
  share: "Compartir",
  title: (name: string) => `${name} en ComiDeli`,
  copied: "Enlace copiado",
  failed: "No se pudo copiar el enlace",
} as const;
