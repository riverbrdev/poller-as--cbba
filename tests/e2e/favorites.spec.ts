import { expect, test, type Page } from "@playwright/test";
import { createListActiveRestaurants } from "@/application/restaurant/list-active-restaurants";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { createPasswordUser, e2eEmail, e2eUsername, randomSuffix, signInAsGoogleUser, useOwnClientIp } from "./helpers";

const listActive = createListActiveRestaurants({ restaurants: createDrizzleRestaurantRepository(createDb()) });

async function firstRestaurant(category: "chicken" | "burger" = "chicken") {
  const { restaurants } = await listActive(category);
  const restaurant = restaurants[0];
  if (!restaurant) throw new Error(`La base no tiene locales de ${category}`);
  return restaurant;
}

async function signedInUser(page: Page) {
  const suffix = randomSuffix();
  const user = await createPasswordUser({ username: e2eUsername(suffix), email: e2eEmail(suffix) });
  await signInAsGoogleUser(page.context(), user);
  return { ...user, username: e2eUsername(suffix) };
}

const heart = (page: Page) => page.getByRole("button", { name: "Guardar en favoritos" }).filter({ visible: true });
const favorites = (page: Page) => page.getByRole("region", { name: /^Favoritos/ }).filter({ visible: true });

async function save(page: Page, path: string) {
  await page.goto(path);
  await heart(page).click();
  // En desarrollo, la primera acción compila la ruta: se da más margen.
  await expect(page.getByText("Guardado en tus favoritos")).toBeVisible({ timeout: 15_000 });
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
}

test.beforeEach(async ({ context }) => {
  await useOwnClientIp(context);
});

test("sin sesión, el corazón lleva a ingresar y vuelve a la ficha", async ({ page }) => {
  const restaurant = await firstRestaurant();
  await page.goto(`/polleria/${restaurant.slug}`);
  await expect(page.getByRole("link", { name: "Guardar en favoritos" })).toHaveAttribute(
    "href",
    `/login?callbackUrl=${encodeURIComponent(`/polleria/${restaurant.slug}`)}`,
  );
});

test("guardar, recargar, verlo en Mi perfil y quitarlo (también una hamburguesería)", async ({ page }) => {
  const restaurant = await firstRestaurant("burger");
  await signedInUser(page);
  await save(page, `/local/${restaurant.slug}`);
  await page.reload();
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");

  await page.goto("/mi-perfil");
  await expect(favorites(page).getByRole("link", { name: restaurant.name, exact: true })).toBeVisible();
  await expect(favorites(page).getByText("Por probar")).toBeVisible();
  await expect(favorites(page).getByRole("link", { name: `Calificar ${restaurant.name}` })).toHaveAttribute("href", `/calificar/${restaurant.slug}`);

  await favorites(page).getByRole("button", { name: `Quitar ${restaurant.name} de favoritos` }).click();
  await expect(favorites(page).getByText("Todavía no guardaste ningún local")).toBeVisible({ timeout: 15_000 });
  await expect(favorites(page).getByText(`Quitaste ${restaurant.name} de tus favoritos.`)).toBeVisible();
  await page.reload();
  await expect(favorites(page).getByText("Todavía no guardaste ningún local")).toBeVisible();

  await page.goto(`/local/${restaurant.slug}`);
  await expect(heart(page)).toHaveAttribute("aria-pressed", "false");
});

test("perfil público: lista visible, luego privada, sin datos personales", async ({ page, browser }) => {
  const restaurant = await firstRestaurant();
  const user = await signedInUser(page);
  await save(page, `/polleria/${restaurant.slug}`);

  const visitorContext = await browser.newContext({ viewport: { width: 360, height: 800 } });
  const visitor = await visitorContext.newPage();

  await page.goto("/mi-perfil");
  const visibility = page.getByRole("switch", { name: "Mi lista es pública" });
  if ((await visibility.getAttribute("aria-checked")) === "false") await visibility.click();
  await expect(visibility).toHaveAttribute("aria-checked", "true");
  await expect(visibility).toBeEnabled({ timeout: 15_000 });
  await expect(page.getByRole("link", { name: "Ver mi perfil público" })).toHaveAttribute("href", `/u/${user.username}`);

  await visitor.goto(`/u/${user.username}`);
  await expect(visitor.getByRole("heading", { level: 1, name: `@${user.username}` })).toBeVisible();
  await expect(visitor.getByText("Principiante", { exact: true })).toBeVisible();
  await expect(visitor.getByRole("link", { name: restaurant.name, exact: true })).toBeVisible();
  await expect(visitor.getByRole("main")).not.toContainText(user.email);
  await expect(visitor.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  await expect(visitor.locator('meta[property="og:title"]')).toHaveAttribute("content", `@${user.username} en ComiDeli`);
  expect(await visitor.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await visibility.click();
  await expect(visibility).toHaveAttribute("aria-checked", "false");
  await expect(visibility).toBeEnabled({ timeout: 15_000 });
  await visitor.reload();
  await expect(visitor.getByRole("heading", { name: "Esta lista es privada" })).toBeVisible();
  await expect(visitor.getByRole("link", { name: restaurant.name, exact: true })).toHaveCount(0);

  await visitorContext.close();
});

test("un @usuario que no existe muestra no encontrado", async ({ page }) => {
  await page.goto("/u/nadie_con_este_no");
  await expect(page.getByRole("heading", { name: "No encontramos a esta persona" })).toBeVisible();
});

test("desde una reseña, el @usuario lleva a su perfil público", async ({ page }) => {
  const restaurant = await firstRestaurant();
  const user = await signedInUser(page);
  await page.goto(`/calificar/${restaurant.slug}`);
  for (const criterion of ["Sabor y crocancia", "Cantidad y porción", "Atención y rapidez", "Local"]) {
    await page.locator("label", { has: page.getByRole("radio", { name: `${criterion}, 9`, exact: true }) }).click();
  }
  await page.getByRole("button", { name: "Enviar mi calificación" }).click();
  await expect(page.getByText("¡Gracias! Tu calificación quedó guardada")).toBeVisible({ timeout: 15_000 });

  await page.goto(`/polleria/${restaurant.slug}`);
  const link = page.getByRole("link", { name: `Ver el perfil de @${user.username}` }).filter({ visible: true });
  expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await link.click();
  await expect(page).toHaveURL(`/u/${user.username}`);
  await expect(page.getByRole("heading", { level: 1, name: `@${user.username}` })).toBeVisible();
});
