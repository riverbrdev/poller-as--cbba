/** Evita consultar la nueva tabla antes de aplicar la migración en cada entorno. */
export function friendshipsEnabled(): boolean {
  return process.env.FRIENDSHIPS_ENABLED === "true";
}
