import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import type { FoodCategory } from "@/domain/restaurant/category";

// Textos visibles de los errores de la calificación, en español. Los códigos vienen del caso de uso y de la acción.
const RATING_MESSAGES: Record<string, string> = {
  invalid_scores: "Elige una nota del 1 al 10 en los cuatro criterios.",
  comment_too_long: "El comentario puede tener hasta 280 caracteres.",
  restaurant_not_found: "Este local ya no está disponible.",
  username_required: "Elige tu nombre de usuario antes de calificar.",
  user_not_found: "No encontramos tu cuenta. Vuelve a ingresar.",
  already_rated: "Ya calificaste este local.",
  rate_limited: "Enviaste muchas calificaciones seguidas. Espera un rato y vuelve a intentar.",
};

export const DEFAULT_RATING_MESSAGE = "No pudimos guardar tu calificación. Inténtalo de nuevo.";

export function ratingMessage(code: string): string {
  return RATING_MESSAGES[code] ?? DEFAULT_RATING_MESSAGE;
}

export const COMMENT_PLACEHOLDER: Record<FoodCategory, string> = {
  chicken: "Ej. Pide con llajua doble, las papas son caseras…",
  burger: "Ej. La doble queso vale la pena, las papas llegan calientes…",
  pizza: "Ej. La masa es delgada, la mediana alcanza para dos…",
};

export const alreadyRatedTitle = (category: FoodCategory) => `Ya calificaste esta ${CATEGORY_TEXT[category].one}`;
