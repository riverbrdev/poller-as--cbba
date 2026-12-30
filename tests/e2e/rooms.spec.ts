import { expect, test, type Browser, type Page } from "@playwright/test";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { createDrizzleRoomRepository } from "@/infrastructure/db/room-repository";
import { roomSecrets } from "@/infrastructure/random/room-secrets";
import { createPasswordUser, e2eEmail, e2eUsername, randomSuffix, signInAsGoogleUser, useOwnClientIp as setOwnClientIp } from "./helpers";

const db = createDb();
const repo = createDrizzleRoomRepository(db);
const restaurants = createDrizzleRestaurantRepository(db);

async function signedInUser(page: Page) {
  const suffix = randomSuffix();
  const username = e2eUsername(suffix);
  const user = await createPasswordUser({ username, email: e2eEmail(suffix) });
  await signInAsGoogleUser(page.context(), { ...user, username });
  return { id: user.id, username };
}

async function guestPage(browser: Browser, path: string) {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
  await setOwnClientIp(context);
  const page = await context.newPage();
  await page.goto(path);
  return page;
}

/** Sala creada directo en la base, con dos locales. */
async function seededRoom(creatorId: string) {
  const picked = (await restaurants.listActive()).slice(0, 2);
  const token = roomSecrets.newToken();
  expect(await repo.create({ token, creatorId, restaurantIds: picked.map((r) => r.id) })).toEqual({ ok: true });
  return { token, picked };
}

const check = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true }).check();

async function close(page: Page) {
  await page.getByRole("button", { name: "Cerrar sala" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cerrar sala" }).click();
  await expect(page.getByText("Sala cerrada")).toBeVisible({ timeout: 15_000 });
}

test.beforeEach(async ({ context }) => {
  await setOwnClientIp(context);
});

test("sin sesión, Salas explica y lleva a ingresar", async ({ page }) => {
  await page.goto("/sala");
  await expect(page.getByRole("link", { name: "Ingresar para crear una sala" })).toHaveAttribute("href", "/login?callbackUrl=%2Fsala");
  await page.goto("/sala/nueva");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fsala%2Fnueva/);
});

test("crear, votar sin sesión, cambiar voto, apodo repetido y cerrar", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const user = await signedInUser(page);
  await page.goto("/sala/nueva");
  await page.getByRole("button", { name: "Crear sala" }).click();
  await expect(page.getByText("Elige de 2 a 6 lugares.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Elegir 3 al azar" }).click();
  await expect(page.getByText("3 de 6 elegidos")).toBeVisible();
  await page.getByRole("button", { name: "Crear sala" }).click();
  await expect(page).toHaveURL(/\/sala\/[\w-]{22}$/, { timeout: 30_000 });
  const path = new URL(page.url()).pathname;
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "¿Dónde comemos hoy? Vota aquí");

  const guest = await guestPage(browser, path);
  const options = guest.getByRole("checkbox");
  await expect(options).toHaveCount(3);
  await options.first().check();
  await guest.getByRole("button", { name: "Enviar voto" }).click();
  await expect(guest.getByText("Escribe tu apodo para votar.")).toBeVisible();
  await guest.getByLabel("Tu apodo").fill("Ana");
  await guest.getByRole("button", { name: "Enviar voto" }).click();
  await expect(guest.getByText("Voto guardado.", { exact: false })).toBeVisible({ timeout: 30_000 });
  await expect(guest.getByText("Votó 1 persona")).toBeVisible();

  await guest.reload();
  await expect(options.first()).toBeChecked();
  await options.first().uncheck();
  await options.nth(1).check();
  await guest.getByRole("button", { name: "Cambiar voto" }).click();
  await expect(guest.getByText("Voto guardado.", { exact: false })).toBeVisible({ timeout: 15_000 });
  await expect(guest.getByText("Votó 1 persona")).toBeVisible();
  await expect(guest.getByText("1 voto", { exact: true })).toHaveCount(1);

  const other = await guestPage(browser, path);
  await other.getByRole("checkbox").first().check();
  await other.getByLabel("Tu apodo").fill("Ana");
  await other.getByRole("button", { name: "Enviar voto" }).click();
  await expect(other.getByText("Ese apodo ya está en la sala. Escribe otro.")).toBeVisible({ timeout: 15_000 });
  await expect(other.getByLabel("Tu apodo")).toHaveValue("Ana");
  await expect(other.getByRole("checkbox").first()).toBeChecked();

  // El sondeo trae el voto del invitado sin recargar.
  await expect(page.getByText("Votó 1 persona")).toBeVisible({ timeout: 20_000 });
  await close(page);
  await expect(page.getByRole("heading", { name: "Ganó" })).toBeVisible();
  await expect(guest.getByRole("heading", { name: "Ganó" })).toBeVisible({ timeout: 20_000 });
  await page.goto("/sala");
  await expect(page.getByRole("heading", { name: "Cerradas" })).toBeVisible();
  await page.goto("/mi-perfil");
  await expect(page.getByRole("region", { name: "Salas" }).getByRole("link", { name: /Cerrada/ })).toHaveAttribute("href", path);
  expect(user.username).toBeTruthy();
});

test("empate y sala sin votos", async ({ page }) => {
  const { id } = await signedInUser(page);
  const tie = await seededRoom(id);
  await page.goto(`/sala/${tie.token}`);
  for (const r of tie.picked) await check(page, r.name);
  await page.getByRole("button", { name: "Enviar voto" }).click();
  await expect(page.getByText("Voto guardado.", { exact: false })).toBeVisible({ timeout: 30_000 });
  await close(page);
  await expect(page.getByRole("heading", { name: "Empate" })).toBeVisible();

  const empty = await seededRoom(id);
  await page.goto(`/sala/${empty.token}`);
  await close(page);
  await expect(page.getByRole("heading", { name: "No hubo ganador" })).toBeVisible();
});

test("con 3 salas abiertas se puede cerrar una sin perder la elección", async ({ page }) => {
  const { id } = await signedInUser(page);
  for (let i = 0; i < 3; i += 1) await seededRoom(id);
  await page.goto("/sala/nueva");
  await page.getByRole("button", { name: "Elegir 3 al azar" }).click();
  await page.getByRole("button", { name: "Crear sala" }).click();
  const dialog = page.getByRole("dialog", { name: "Ya tienes 3 salas abiertas" });
  await dialog.getByRole("button", { name: /^Cerrar la sala de/ }).first().click();
  await expect(page.getByText("Sala cerrada. Ya puedes crear la nueva.")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("3 de 6 elegidos")).toBeVisible();
});

test("un link que no existe lo dice", async ({ page }) => {
  await page.goto(`/sala/${roomSecrets.newToken()}`);
  await expect(page.getByRole("heading", { name: "Esta sala no existe" })).toBeVisible();
});
