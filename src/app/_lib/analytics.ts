/** Evita datos de desarrollo/previews y rechaza IDs que no sean de GA4. */
export function getAnalyticsId(
  measurementId: string | undefined,
  nodeEnv: string | undefined,
  vercelEnv: string | undefined,
): string | null {
  const id = measurementId?.trim();
  if (nodeEnv !== "production" || (vercelEnv && vercelEnv !== "production")) return null;
  return id && /^G-[A-Z0-9]+$/.test(id) ? id : null;
}

/** El link de una sala es su única llave: no debe llegar a la analítica. "/sala/nueva" no lleva token. */
export const ROOM_URL_PATTERN = /\/sala\/(?!nueva(?![A-Za-z0-9_-]))[A-Za-z0-9_-]+/;

/** true si la dirección trae el token de una sala, también codificado (?callbackUrl=%2Fsala%2F…). */
export function hasRoomToken(url: string): boolean {
  return ROOM_URL_PATTERN.test(url.replace(/%2f/gi, "/"));
}
