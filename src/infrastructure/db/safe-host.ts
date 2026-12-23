/**
 * Comprobación común de "¿esta DATABASE_URL apunta al host esperado?". Función pura (sin base ni red).
 * Nunca devuelve ni imprime la URL, el usuario ni la contraseña; solo el host cuando existe.
 */
export type DbHostCheck =
  | { ok: true }
  | { ok: false; reason: "missing_url" | "missing_expected" | "invalid_url" }
  | { ok: false; reason: "mismatch"; actualHost: string };

export function checkDbHost(databaseUrl: string | undefined, expectedHost: string | undefined): DbHostCheck {
  const expected = expectedHost?.trim();
  if (!databaseUrl || databaseUrl.trim() === "") return { ok: false, reason: "missing_url" };
  if (!expected) return { ok: false, reason: "missing_expected" };

  let actualHost: string;
  try {
    actualHost = new URL(databaseUrl.trim()).hostname;
  } catch {
    return { ok: false, reason: "invalid_url" };
  }
  if (actualHost.toLowerCase() !== expected.toLowerCase()) {
    return { ok: false, reason: "mismatch", actualHost };
  }
  return { ok: true };
}
