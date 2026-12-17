import { MAPS_URL_MAX_LENGTH, NAME_MAX_LENGTH, NAME_MIN_LENGTH, ADDRESS_MAX_LENGTH, ADDRESS_MIN_LENGTH } from "@/domain/restaurant/details";
import type { RestaurantField } from "./form-state";

/** Textos visibles de "Sugerir una pollería" (spec 005). */
export const SUGGESTION_TEXT = {
  title: "Sugerir una pollería",
  lead: "¿Falta tu favorita? Cuéntanos cuál es. La revisamos antes de publicarla.",
  cityOnly: "Por ahora solo aceptamos pollerías de la ciudad de Cochabamba.",
  backToRanking: "Ir al ranking",
  submit: "Enviar sugerencia",
  submitting: "Enviando…",
  sentTitle: "¡Gracias! Recibimos tu sugerencia",
  sentLead: "Un administrador la va a revisar. Si la aprueba, aparecerá en el ranking para que todos la califiquen.",
  viewRanking: "Ver ranking",
  suggestAnother: "Sugerir otra",
} as const;

export const FIELD_TEXT: Record<RestaurantField, { label: string; hint?: string; placeholder?: string; error: string }> = {
  name: {
    label: "Nombre",
    placeholder: "Ej. Pollos Copacabana",
    error: `Escribe el nombre de la pollería, de ${NAME_MIN_LENGTH} a ${NAME_MAX_LENGTH} caracteres.`,
  },
  zone: { label: "Zona", placeholder: "Elige una zona", error: "Elige una zona de la lista." },
  address: {
    label: "Dirección o referencia",
    placeholder: "Ej. Av. América esq. Pando, frente al parque",
    error: `Escribe la dirección o una referencia, de ${ADDRESS_MIN_LENGTH} a ${ADDRESS_MAX_LENGTH} caracteres.`,
  },
  mapsUrl: {
    label: "Enlace de Google Maps",
    hint: "En Google Maps, abre la pollería, toca Compartir y copia el enlace.",
    placeholder: "https://maps.app.goo.gl/…",
    error: `Pega un enlace de Google Maps que empiece con https:// (hasta ${MAPS_URL_MAX_LENGTH} caracteres) o deja el campo vacío.`,
  },
};

export const OPTIONAL_LABEL = "(opcional)";

const SUGGESTION_MESSAGES: Record<string, string> = {
  username_required: "Elige tu nombre de usuario antes de sugerir.",
  user_not_found: "No encontramos tu cuenta. Vuelve a ingresar.",
  already_pending: "Ya sugeriste esta pollería y está en revisión.",
  rate_limited: "Puedes enviar hasta 3 sugerencias cada 24 horas. Vuelve a intentarlo más tarde.",
};

const DEFAULT_SUGGESTION_MESSAGE = "No pudimos enviar tu sugerencia. Inténtalo de nuevo.";

export function suggestionMessage(code: string): string {
  return SUGGESTION_MESSAGES[code] ?? DEFAULT_SUGGESTION_MESSAGE;
}
