import { expect, test } from "@playwright/test";
import { ADMIN_LOCATION_TEXT } from "@/components/admin/location-messages";
import { createGoogleUser, getOrCreateGoogleAdmin, signInAsGoogleUser, useOwnClientIp } from "./helpers";

// Spec 004, US5: la carga de ubicaciones es solo para administradores. No guarda ningún punto.
const PATH = "/admin/ubicaciones";

test.beforeEach(async ({ context }) => {
  await useOwnClientIp(context);
});

test("visitante: /admin/ubicaciones pide iniciar sesión y no muestra nada", async ({ page }) => {
  await page.goto(PATH);

  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin%2Fubicaciones$/);
  await expect(page.getByText(ADMIN_LOCATION_TEXT.help)).toHaveCount(0);
});

test("usuario normal: /admin/ubicaciones responde igual que una página que no existe", async ({ page }) => {
  const user = await createGoogleUser();
  await signInAsGoogleUser(page.context(), user);

  const missing = await page.goto("/no-existe-e2e");
  const missingTitle = await page.title();
  const missingHeading = await page.getByRole("heading", { level: 1 }).first().textContent();

  const response = await page.goto(PATH);

  expect(missing?.status()).toBe(404);
  expect(response?.status()).toBe(404);
  expect(await page.title()).toBe(missingTitle);
  await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(missingHeading ?? "");
  await expect(page.getByText(ADMIN_LOCATION_TEXT.help)).toHaveCount(0);
});

test("admin: abre la pantalla de ubicaciones", async ({ page }) => {
  const admin = await getOrCreateGoogleAdmin();
  await signInAsGoogleUser(page.context(), admin);

  const response = await page.goto(PATH);

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Ubicaciones · Administración · ComiDeli");
  await expect(page.getByRole("heading", { name: ADMIN_LOCATION_TEXT.title, level: 1 })).toBeVisible();
});
