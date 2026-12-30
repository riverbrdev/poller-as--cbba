/** Cookie que reconoce a un invitado en su navegador. Se crea solo después de un voto exitoso. */
export const GUEST_COOKIE = "cd_guest";

export const GUEST_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 31 * 24 * 60 * 60,
  path: "/",
} as const;
