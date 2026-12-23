import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";
import { assertSafeE2eEnvironment } from "./tests/e2e/db-guard";

// Las pruebas usan la misma base y las mismas claves que el desarrollo local (.env.local).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Guarda dura: se verifica antes de levantar el servidor, que usará esta misma base.
assertSafeE2eEnvironment();
const VERIFIED_DATABASE_URL = process.env.DATABASE_URL as string;

const PORT = 3000;

export default defineConfig({
  testDir: "./tests/e2e",
  // Borra los usuarios de prueba al empezar y al terminar.
  globalSetup: "./tests/e2e/global-setup.ts",
  // Todas las pruebas comparten la base: se ejecutan en serie para no pisarse.
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    {
      // Mobile-first (CLAUDE.md): se prueba primero a 360px.
      name: "mobile-360",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 360, height: 800 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `pnpm dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Nunca se reutiliza un servidor ya abierto: podría estar conectado a otra base.
    // Si el puerto 3000 está ocupado, Playwright falla en vez de engancharse.
    reuseExistingServer: false,
    env: { DATABASE_URL: VERIFIED_DATABASE_URL },
    timeout: 120_000,
  },
});
