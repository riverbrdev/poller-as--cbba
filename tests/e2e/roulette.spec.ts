import { expect, test, type Page } from "@playwright/test";
import { createListRouletteRestaurants } from "@/application/restaurant/list-roulette-restaurants";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { rankingHref, restaurantHref } from "@/components/navigation/routes";
import { WHEEL_MAX_SEGMENTS } from "@/components/roulette/roulette-wheel";
import { wheelSegments } from "@/components/roulette/wheel-segments";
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

/** Elige una opción; se reintenta porque un toque antes de hidratar se pierde. */
async function choose(page: Page, label: string) {
  const option = page.getByRole("radio", { name: label, exact: true });
  await expect(async () => {
    await page.locator("label").filter({ has: option }).click();
    await expect(option).toBeChecked({ timeout: 500 });
  }).toPass();
}

const spinButton = (page: Page) => page.getByRole("button", { name: /^(Girar|Girar otra vez|Girando…)$/ });
const wheelButton = (page: Page) => page.getByRole("button", { name: "Girar la ruleta" });

const result = (page: Page) => page.locator("main article");

/** Toca Girar y devuelve el enlace del local que salió. */
async function spin(page: Page) {
  await spinButton(page).click();
  await expect(result(page)).toBeVisible({ timeout: 10_000 });
  return result(page).getByRole("link", { name: "Ver este local" }).getAttribute("href");
}

for (const category of FOOD_CATEGORIES) {
  const { name, food } = CATEGORY_TEXT[category];

  test(`Arriesgarme con el filtro ${name} solo saca ${food} y no repite seguido`, async ({ page }) => {
    const allowed = (await entries()).filter((item) => item.category === category);
    const hrefs = allowed.map(restaurantHref);
    await openRoulette(page);
    await choose(page, name);

    let previous: string | null = null;
    for (let turn = 0; turn < 6; turn += 1) {
      const href: string | null = await spin(page);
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
    await choose(page, name);
    await expectSafe(page, category);
  });
}

test("Algo seguro sin filtro respeta los favoritos", async ({ page }) => {
  await openRoulette(page);
  await choose(page, "Cualquiera");
  await expectSafe(page, "any");
});

/** Si hay candidatos, sale uno de ellos; si no, se avisa y se ofrece ir a calificar. */
async function expectSafe(page: Page, filter: FoodCategory | "any") {
  const candidates = rouletteCandidates(await entries(), filter, "safe");
  test.info().annotations.push({ type: "candidatos", description: `${filter}: ${candidates.length}` });
  await choose(page, "Algo seguro");
  if (candidates.length > 0) {
    const hrefs = candidates.map(restaurantHref);
    for (let turn = 0; turn < 4; turn += 1) expect(hrefs).toContain(await spin(page));
    return;
  }
  await expect(spinButton(page)).toBeDisabled();
  await expect(wheelButton(page)).toBeDisabled();
  // El mismo texto va también en el aviso para lectores de pantalla (role="status"): se mira el párrafo a la vista.
  await expect(page.locator("main p:not([role=status])", { hasText: "Todavía no hay favoritos" })).toBeVisible();
  await expect(result(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Calificar uno que ya probé" })).toHaveAttribute(
    "href",
    rankingHref(filter === "any" ? "chicken" : filter),
  );
}

test("con animación, todo se bloquea mientras gira y luego sale el resultado", async ({ page }) => {
  await openRoulette(page, "no-preference");
  await choose(page, "Cualquiera");

  await spinButton(page).click();
  await expect(spinButton(page)).toBeDisabled();
  await expect(wheelButton(page)).toBeDisabled();
  for (const label of ["Cualquiera", "Arriesgarme", "Algo seguro"]) {
    await expect(page.getByRole("radio", { name: label, exact: true })).toBeDisabled();
  }
  await expect(result(page)).toHaveCount(0);

  await expect(result(page)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("button", { name: "Girar otra vez", exact: true })).toBeEnabled();
  await expect(page.getByRole("radio", { name: "Cualquiera", exact: true })).toBeEnabled();
});

test("a 360x740 la rueda y Girar se ven sin hacer scroll", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openRoulette(page);
  const girar = page.getByRole("button", { name: "Girar", exact: true });

  await expect(wheelButton(page)).toBeInViewport({ ratio: 1 });
  await expect(girar).toBeInViewport({ ratio: 1 });
  // La barra de pestañas fija no lo tapa.
  const box = await girar.boundingBox();
  if (!box) throw new Error("Sin caja");
  const covered = await girar.evaluate(
    (button, [x, y]) => !button.contains(document.elementFromPoint(x!, y!)),
    [box.x + box.width / 2, box.y + box.height - 4],
  );
  expect(covered).toBe(false);
});

test("la rueda se gira al tocarla y con el teclado", async ({ page }) => {
  await openRoulette(page);
  await choose(page, "Cualquiera");

  await wheelButton(page).click();
  await expect(result(page)).toBeVisible();
  const first = await result(page).getByRole("link", { name: "Ver este local" }).getAttribute("href");

  await wheelButton(page).press("Enter");
  await expect(result(page).getByRole("link", { name: "Ver este local" })).not.toHaveAttribute("href", first!);
});

test("con Cualquiera la rueda mezcla las comidas, antes y después de girar", async ({ page }) => {
  const all = await entries();
  const expected = wheelSegments(all, WHEEL_MAX_SEGMENTS);
  const count = (list: { category: FoodCategory }[], category: FoodCategory) =>
    list.filter((item) => item.category === category).length;
  await openRoulette(page);

  for (let turn = 0; turn < 2; turn += 1) {
    for (const category of FOOD_CATEGORIES) {
      await expect(wheelButton(page).locator(`[data-slice="${category}"]`)).toHaveCount(count(expected, category));
    }
    if (turn === 0) await spin(page);
  }
});

test("los botones de la ruleta miden al menos 44px", async ({ page }) => {
  await openRoulette(page);
  await spin(page);

  const targets = page.locator("main").locator("a, button, label").filter({ visible: true });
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
    await spin(page);
    widest = Math.max(widest, await page.evaluate(() => document.documentElement.scrollWidth));
  }
  expect(widest).toBeLessThanOrEqual(360);
});
