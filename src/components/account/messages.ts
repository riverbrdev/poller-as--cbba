import type { GastronomicRankId } from "@/domain/user/gastronomic-rank";

// Textos visibles del menú de usuario y de la pantalla "Mi perfil".
export const ACCOUNT_TEXT = {
  menuLabel: "Menú de tu cuenta",
  myProfile: "Mi perfil",
  adminPanel: "Panel de administración",
  signOut: "Cerrar sesión",
  signingOut: "Cerrando sesión…",
  participate: "Ingresar",
  backToRanking: "Volver al ranking",
  emailLabel: "Correo",
  signInMethodLabel: "Forma de ingreso",
  myReviews: "Mis reseñas",
  noReviews: "Todavía no has calificado ningún local.",
} as const;

export const SIGN_IN_METHOD_TEXT = {
  google: "Google",
  password: "Correo y contraseña",
} as const;
export const RANK_NAMES: Record<GastronomicRankId, string> = {
  beginner: "Principiante",
  explorer: "Explorador ComiDeli",
  foodie: "Foodie experto",
  critic: "Crítico gastronómico",
  legend: "Leyenda ComiDeli",
};

export const REVIEW_BADGE_NAMES = {
  ...RANK_NAMES,
  admin: "Administrador",
  influencer: "Influencer",
} as const;
