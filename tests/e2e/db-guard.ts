import { checkDbHost } from "../../src/infrastructure/db/safe-host.ts";

/**
 * Guarda dura de los e2e: se niegan a tocar una base que no sea la esperada.
 * Función pura (sin base ni red) para poder probarla con Vitest.
 * Los mensajes nunca incluyen la URL completa, el usuario ni la contraseña.
 */
export function assertSafeE2eDatabase(databaseUrl: string | undefined, expectedHost: string | undefined): void {
  const check = checkDbHost(databaseUrl, expectedHost);
  if (check.ok) return;
  switch (check.reason) {
    case "missing_url":
      throw new Error("Guarda e2e: falta DATABASE_URL. Los e2e no corren sin una base definida en .env.local.");
    case "missing_expected":
      throw new Error(
        "Guarda e2e: falta E2E_EXPECTED_DB_HOST. Define en .env.local el host de la rama dev de Neon (nunca el de producción).",
      );
    case "invalid_url":
      throw new Error("Guarda e2e: DATABASE_URL no es una URL válida, no se puede verificar su host.");
    case "mismatch":
      throw new Error(
        `Guarda e2e: el host de DATABASE_URL ("${check.actualHost}") no coincide con E2E_EXPECTED_DB_HOST. ` +
          "Los e2e se niegan a correr contra una base que no sea la rama dev de Neon.",
      );
  }
}

/** Verifica el entorno actual (process.env). Llamar antes de cualquier consulta. */
export function assertSafeE2eEnvironment(): void {
  assertSafeE2eDatabase(process.env.DATABASE_URL, process.env.E2E_EXPECTED_DB_HOST);
}
