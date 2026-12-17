import type { ReviewOutcome } from "./review-state";

/** Textos visibles del área de administración (specs 003 y 005). */
export const ADMIN_TEXT = {
  title: "Panel de administración",
  breadcrumb: "ComiDeli / Administración",
  badge: "Solo admins",
  greeting: (username: string) => `Hola, @${username}`,
  backToRanking: "Ir al ranking",
} as const;

export const REVIEW_TEXT = {
  title: "Sugerencias pendientes",
  empty: "No hay sugerencias pendientes.",
  showingOldest: (shown: number, total: number) => `Mostramos las ${shown} más antiguas de ${total}.`,
  sentBy: (username: string, sentAt: string) => `La sugirió @${username} · ${sentAt}`,
  searchInMaps: "Buscar en Google Maps",
  openReceivedLink: "Abrir el enlace recibido",
  newTab: "(se abre en otra pestaña)",
  approve: "Aprobar y publicar",
  approving: "Publicando…",
  reject: "Rechazar",
  rejectQuestion: (name: string) => `¿Rechazar «${name}»? No se publicará y no se puede deshacer.`,
  confirmReject: "Sí, rechazar",
  rejecting: "Rechazando…",
  cancel: "Cancelar",
} as const;

export const PHOTO_TEXT = {
  label: "Foto",
  optional: "(opcional)",
  choose: "Elegir foto",
  change: "Cambiar",
  remove: "Quitar",
  preparing: "Preparando…",
  previewAlt: "Vista previa de la foto elegida",
  invalid: "Usa una foto JPG, PNG o WebP de hasta 10 MB.",
} as const;

const OUTCOME_TEXT: Record<ReviewOutcome, (name: string) => string> = {
  approved: (name) => `«${name}» ya está publicada.`,
  rejected: (name) => `Rechazaste «${name}».`,
  already_reviewed: (name) => `«${name}» ya fue revisada por otro administrador.`,
};

export const outcomeMessage = (outcome: ReviewOutcome, name: string) => OUTCOME_TEXT[outcome](name);

const REVIEW_ERRORS: Record<string, string> = {
  invalid_photo: PHOTO_TEXT.invalid,
  photo_upload_failed: "No pudimos subir la foto. Inténtalo de nuevo o quítala para publicar sin foto.",
  slug_unavailable: "Ya hay muchas pollerías con ese nombre en esa zona. Agrega algo que la distinga, como la calle.",
};

export function reviewErrorMessage(code: string): string {
  return REVIEW_ERRORS[code] ?? "No pudimos guardar tu decisión. Inténtalo de nuevo.";
}
