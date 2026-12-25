import { expect, test, type Browser } from "@playwright/test";
import { createListCatalogRestaurants } from "@/application/restaurant/list-catalog-restaurants";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRatingRepository } from "@/infrastructure/db/rating-repository";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { createPasswordUser, e2eEmail, e2eUsername, randomSuffix, signInAsGoogleUser, useOwnClientIp as assignOwnClientIp } from "./helpers";

// La nota aparece con 3 calificaciones. Vota desde el formulario (así se refresca la caché);
// los usuarios e2e- y sus votos se borran al terminar la corrida (global-setup.ts).
const db = createDb();
const listCatalog = createListCatalogRestaurants({
  restaurants: createDrizzleRestaurantRepository(db),
  ratings: createDrizzleRatingRepository(db),
});

async function rateOnce(browser: Browser, slug: string) {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });
  await assignOwnClientIp(context);
  const page = await context.newPage();
  const suffix = randomSuffix();
  await signInAsGoogleUser(context, await createPasswordUser({ username: e2eUsername(suffix), email: e2eEmail(suffix) }));
  await page.goto(`/calificar/${slug}`);
  for (const criterion of ["Sabor y crocancia", "Cantidad y porción", "Atención y rapidez", "Local"]) {
    await page.locator("label", { has: page.getByRole("radio", { name: `${criterion}, 9`, exact: true }) }).click();
  }
  await page.getByRole("button", { name: "Enviar mi calificación" }).click();
  await expect(page.getByText("¡Gracias! Tu calificación quedó guardada")).toBeVisible({ timeout: 15_000 });
  await context.close();
}

test("con 1 y 2 calificaciones no se ve la nota en ningún lado; con 3 aparece", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const restaurant = (await listCatalog()).restaurants.findLast((entry) => entry.score.voteCount === 0)?.restaurant;
  test.skip(!restaurant, "No queda ninguna pollería sin calificaciones");
  const { slug, name } = restaurant!;

  const card = page.locator("#locales article", { has: page.locator("h3", { hasText: name }) }).first();
  const description = page.locator('meta[property="og:description"]');
  const meter = page.getByRole("meter", { name: "Sabor y crocancia" }).filter({ visible: true });

  for (const count of [1, 2]) {
    await rateOnce(browser, slug);

    await page.goto("/ranking");
    await expect(card.getByTestId("restaurant-score")).toContainText(`Nuevo · ${count} de 10`);
    await expect(card.getByTestId("restaurant-score")).not.toContainText(/\d\.\d|Excelente|bueno/i);

    await page.goto(`/polleria/${slug}`);
    await expect(page.getByText(`Nuevo · ${count} de 10`).filter({ visible: true })).toBeVisible();
    await expect(page.getByText("Todavía no tiene nota").filter({ visible: true })).toBeVisible();
    await expect(meter).toHaveAttribute("aria-valuenow", "0");
    await expect(meter).toHaveAttribute("aria-valuetext", "Todavía sin nota");
    await expect(description).not.toHaveAttribute("content", /nota/);
  }

  await rateOnce(browser, slug);

  await page.goto("/ranking");
  await expect(card.getByTestId("restaurant-score")).toContainText("Por entrar al top");
  await expect(card.getByTestId("restaurant-score")).toContainText(/\d\.\d/);
  await page.goto(`/polleria/${slug}`);
  await expect(page.getByText("Por entrar al top · 3 de 10").filter({ visible: true })).toBeVisible();
  await expect(meter).toHaveAttribute("aria-valuenow", "9");
  await expect(description).toHaveAttribute("content", /nota \d\.\d\/10/);
});
