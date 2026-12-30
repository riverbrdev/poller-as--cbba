// Textos visibles de favoritos y del perfil público.
export const FAVORITE_TEXT = {
  button: "Guardar en favoritos",
  added: "Guardado en tus favoritos",
  removed: "Quitado de tus favoritos",
  title: "Favoritos",
  yourScore: "Tu nota",
  toTry: "Por probar",
  rate: "Calificar",
  rateLabel: (name: string) => `Calificar ${name}`,
  removeLabel: (name: string) => `Quitar ${name} de favoritos`,
  removedName: (name: string) => `Quitaste ${name} de tus favoritos.`,
  emptyTitle: "Todavía no guardaste ningún local",
  emptyLead: "Toca el corazón en la ficha de un local y lo verás aquí.",
  emptyAction: "Ver el ranking",
  visibility: "Mi lista es pública",
  visibilityOn: "Cualquiera puede verla en tu perfil.",
  visibilityOff: "Solo tú puedes verla.",
  viewProfile: "Ver mi perfil público",
  share: "Compartir",
  shareTitle: (username: string) => `Perfil de @${username} en ComiDeli`,
  copied: "Enlace copiado",
  copyFailed: "No se pudo copiar. Abre tu perfil público y copia la dirección del navegador.",
} as const;

export const PUBLIC_PROFILE_TEXT = {
  badges: "Insignias",
  ratings: (count: number) => (count === 1 ? "calificación" : "calificaciones"),
  favoritesTitle: "Sus favoritos",
  privateTitle: "Esta lista es privada",
  privateLead: "Puedes descubrir dónde comer en el ranking.",
  emptyTitle: "Todavía no guardó ningún local",
  emptyLead: "Mientras tanto, mira el ranking.",
  ranking: "Ver el ranking",
  notFoundTitle: "No encontramos a esta persona",
  notFoundLead: "Revisa que el @usuario esté bien escrito.",
  profileLink: (username: string) => `Ver el perfil de @${username}`,
} as const;

const ERRORS: Record<string, string> = {
  rate_limited: "Hiciste muchos cambios seguidos. Espera un rato e inténtalo de nuevo.",
  restaurant_not_found: "Este local ya no está disponible.",
  user_not_found: "No encontramos tu cuenta. Cierra sesión y vuelve a ingresar.",
};

export const favoriteErrorMessage = (code: string) =>
  ERRORS[code] ?? "No se guardó el cambio. Revisa tu conexión e inténtalo de nuevo.";
