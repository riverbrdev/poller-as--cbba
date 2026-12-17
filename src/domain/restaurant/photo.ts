/** Formatos de foto que se aceptan (spec 005, FR-023). */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const MB = 1024 * 1024;

/** Peso máximo del archivo que elige el admin. */
export const MAX_ORIGINAL_PHOTO_BYTES = 10 * MB;

/** Peso máximo de lo que llega al servidor, ya achicado en el navegador. */
export const MAX_UPLOADED_PHOTO_BYTES = 4 * MB;

type PhotoFile = { type: string; size: number };

const isPhotoUpTo = (maxBytes: number) => (file: PhotoFile) =>
  PHOTO_TYPES.some((type) => type === file.type) && file.size > 0 && file.size <= maxBytes;

/** Filtro rápido por tipo y peso. Que sea de verdad una imagen lo comprueba el servidor al decodificarla. */
export const isAcceptedPhoto = isPhotoUpTo(MAX_ORIGINAL_PHOTO_BYTES);

export const isUploadablePhoto = isPhotoUpTo(MAX_UPLOADED_PHOTO_BYTES);
