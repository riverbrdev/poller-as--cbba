import { expect, test, type Page } from "@playwright/test";
import { createListRouletteRestaurants } from "@/application/restaurant/list-roulette-restaurants";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { rankingHref, restaurantHref } from "@/components/navigation/routes";
import { scoreToNumber } from "@/domain/rating/ranking";
import { FOOD_CATEGORIES, type FoodCategory } from "@/domain/restaurant/category";
import { rouletteCandidates } from "@/domain/restaurant/roulette";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRatingRepository } from "@/infrastructure/db/rating-repository";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";

// Spec 006: ruleta "No sé qué comer". Solo lee; quién puede salir se calcula con la misma base.
const db = createDb();
const listRoulette = createListRouletteRestaurants({
  restaurants: createDrizzleRestaurantRepository(db),
  ratings: createDrizzleRatingRepository(db),
});

async function entries() {
  return (await listRoulette()).map(({ restaurant, score }) => ({
    slug: restaurant.slug,
    name: restaurant.name,
    category: restaurant.category,
    score: score.score ? scoreToNumber(score.score) : null,
    ratingCount: score.voteCount,
  }));
}

async function openRoulette(page: Page, reducedMotion: "reduce" | "no-preference" = "reduce") {
  await page.emulateMedia({ reducedMotion });
  await page.goto("/ruleta");
  await expect(page.getByRole("heading", { name: "No sé qué comer", level: 1 })).toBeVisible();
}

/** Elige el filtro; se reintenta porque un toque antes de hidratar se pierde. */
async function chooseFilter(page: Page, label: string) {
  const button = page.getByRole("button", { name: label, exact: true });
  await expect(async () => {
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
}

const result = (page: Page) => page.locator("main article");

/** Toca un modo y devuelve el enlace del local que salió. */
async function spin(page: Page, mode: "Arriesgarme" | "Algo seguro") {
  await page.getByRole("button", { name: mode }).click();
  await expect(result(page)).toBeVisible({ timeout: 10_000 });
  return result(page).getByRole("link", { name: "Ver este local" }).getAttribute("href");
}

for (const category of FOOD_CATEGORIES) {
  const { name, food } = CATEGORY_TEXT[category];

  test(`Arriesgarme con el filtro ${name} solo saca ${food} y no repite seguido`, async ({ page }) => {
    const allowed = (await entries()).filter((item) => item.category === category);
    const hrefs = allowed.map(restaurantHref);
    await openRoulette(page);
    await chooseFilter(page, name);

    let previous: string | null = null;
    for (let turn = 0; turn < 6; turn += 1) {
      const href: string | null = await spin(page, "Arriesgarme");
      expect(hrefs).toContain(href);
      if (allowed.length > 1) expect(href).not.toBe(previous);
      previous = href;
    }
    await expect(result(page)).toContainText(name);
    await result(page).getByRole("link", { name: "Ver este local" }).click();
    await expect(page).toHaveURL(previous!);
  });

  test(`Algo seguro con el filtro ${name} respeta los favoritos`, async ({ page }) => {
    await openRoulette(page);
    await chooseFilter(page, name);
    await expectSafe(page, category);
  });
}

test("Algo seguro sin filtro respeta los favoritos", async ({ page }) => {
  await openRoulette(page);
  await chooseFilter(page, "Cualquiera");
  await expectSafe(page, "any");
});

/** Si hay candidatos, sale uno de ellos; si no, se avisa y se ofrece ir a calificar. */
async function expectSafe(page: Page, filter: FoodCategory | "any") {
  const candidates = rouletteCandidates(await entries(), filter, "safe");
  test.info().annotations.push({ type: "candidatos", description: `${filter}: ${candidates.length}` });
  if (candidates.length > 0) {
    const hrefs = candidates.map(restaurantHref);
    for (let turn = 0; turn < 4; turn += 1) expect(hrefs).toContain(await spin(page, "Algo seguro"));
    return;
  }
  await page.getByRole("button", { name: "Algo seguro" }).click();
  // El mismo texto va también en el aviso para lectores de pantalla (role="status"): se mira el párrafo a la vista.
  await expect(page.locator("main p:not([role=status])", { hasText: "Todavía no hay favoritos" })).toBeVisible();
  await expect(result(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Calificar uno que ya probé" })).toHaveAttribute(
    "href",
    rankingHref(filter === "any" ? "chicken" : filter),
  );
}

test("con animación, los botones se bloquean mientras gira y luego sale el resultado", async ({ page }) => {
  await openRoulette(page, "no-preference");
  await chooseFilter(page, "Cualquiera");

  await page.getByRole("button", { name: "Arriesgarme" }).click();
  await expect(page.getByRole("button", { name: "Arriesgarme" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Algo seguro" })).toBeDisabled();
  await expect(result(page)).toHaveCount(0);

  await expect(result(page)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("button", { name: "Arriesgarme" })).toBeEnabled();
});

test("los botones de la ruleta miden al menos 44px", async ({ page }) => {
  await openRoulette(page);
  await spin(page, "Arriesgarme");

  const targets = page.locator("main").locator("a, button").filter({ visible: true });
  expect(await targets.count()).toBeGreaterThan(0);
  for (let index = 0; index < (await targets.count()); index += 1) {
    expect((await targets.nth(index).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
});

test("a 360px la página no se ensancha al girar la rueda", async ({ page }) => {
  await openRoulette(page);
  let widest = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(widest).toBeLessThanOrEqual(360);

  // La rueda queda en un ángulo distinto en cada giro: se mira el peor de varios.
  for (let turn = 0; turn < 5; turn += 1) {
    await spin(page, "Arriesgarme");
    widest = Math.max(widest, await page.evaluate(() => document.documentElement.scrollWidth));
  }
  expect(widest).toBeLessThanOrEqual(360);
});
