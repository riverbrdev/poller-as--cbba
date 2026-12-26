import { expect, test, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { createListActiveRestaurants } from "@/application/restaurant/list-active-restaurants";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { rankingHref, restaurantHref } from "@/components/navigation/routes";
import { criteriaFor } from "@/domain/rating/criteria";
import { FOOD_CATEGORIES, type FoodCategory } from "@/domain/restaurant/category";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { ratings } from "@/infrastructure/db/schema";
import { createPasswordUser, e2eEmail, e2eUsername, randomSuffix, signInAsGoogleUser, useOwnClientIp } from "./helpers";

// Spec 006: hamburguesas y pizzas junto a las pollerías.
// Los usuarios e2e- y sus votos se borran solos al terminar la corrida (global-setup.ts).
const db = createDb();
const listActive = createListActiveRestaurants({ restaurants: createDrizzleRestaurantRepository(db) });
const OTHER_FOODS = ["burger", "pizza"] as const;

async function firstOf(category: FoodCategory) {
  const restaurant = (await listActive(category)).restaurants[0];
  if (!restaurant) throw new Error(`La base no tiene ${CATEGORY_TEXT[category].many}`);
  return restaurant;
}

test.beforeEach(async ({ context }) => {
  await useOwnClientIp(context);
});

test.describe("tres rankings separados", () => {
  for (const category of FOOD_CATEGORIES) {
    test(`el ranking de ${CATEGORY_TEXT[category].food} muestra solo sus locales`, async ({ page }) => {
      const { restaurants } = await listActive(category);
      expect(restaurants.length).toBeGreaterThan(0);
      await page.goto(rankingHref(category));

      const catalog = page.locator("#locales").filter({ visible: true });
      await expect(catalog.locator("article h3")).toHaveCount(restaurants.length);
      const names = await catalog.locator("article h3").allTextContents();
      expect([...names].sort()).toEqual(restaurants.map((item) => item.name).sort());

      const selector = page.getByRole("navigation", { name: "Elegir comida" });
      await expect(selector.getByRole("link")).toHaveCount(FOOD_CATEGORIES.length);
      await expect(selector.getByRole("link", { name: CATEGORY_TEXT[category].name })).toHaveAttribute(
        "aria-current",
        "page",
      );
      // Cada tarjeta enlaza a la ficha canónica de su comida.
      for (const restaurant of restaurants) {
        await expect(catalog.locator(`a[href="${restaurantHref(restaurant)}"]`).first()).toBeAttached();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    });
  }

  test("cada acceso de la portada lleva a su comida", async ({ page }) => {
    for (const category of FOOD_CATEGORIES) {
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Elegir comida" })
        .getByRole("link", { name: CATEGORY_TEXT[category].name })
        .click();
      await expect(page).toHaveURL(rankingHref(category));
    }
  });
});

test.describe("ficha /local y redirecciones", () => {
  for (const category of OTHER_FOODS) {
    test(`la ficha de una ${CATEGORY_TEXT[category].one} vive en /local con sus criterios`, async ({ page }) => {
      const restaurant = await firstOf(category);
      await page.goto(`/local/${restaurant.slug}`);

      await expect(page.getByRole("heading", { level: 1, name: restaurant.name })).toBeVisible();
      for (const criterion of criteriaFor(category)) {
        await expect(page.getByRole("meter", { name: criterion.title })).toBeAttached();
      }
      await expect(page.getByRole("link", { name: "Volver al ranking" })).toHaveAttribute("href", rankingHref(category));
      await expect(
        page.getByRole("link", { name: `Calificar esta ${CATEGORY_TEXT[category].one}` }).first(),
      ).toHaveAttribute("href", `/calificar/${restaurant.slug}`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/local/${restaurant.slug}$`));
    });

    test(`/polleria de una ${CATEGORY_TEXT[category].one} redirige a /local sin perder el filtro`, async ({ page }) => {
      const restaurant = await firstOf(category);
      await page.goto(`/polleria/${restaurant.slug}?resenas=con-comentario`);

      await expect(page).toHaveURL(`/local/${restaurant.slug}?resenas=con-comentario`);
      await expect(page.getByRole("heading", { level: 1, name: restaurant.name })).toBeVisible();
    });
  }

  test("una pollería conserva /polleria y /local la redirige allí", async ({ page }) => {
    const restaurant = await firstOf("chicken");
    await page.goto(`/local/${restaurant.slug}`);
    await expect(page).toHaveURL(`/polleria/${restaurant.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: restaurant.name })).toBeVisible();
  });

  test("un local inexistente en /local muestra no encontrado", async ({ page }) => {
    await page.goto("/local/no-existe-este-local");
    await expect(page.getByRole("heading", { name: "No encontramos este local" })).toBeVisible();
  });
});

async function signedInUser(page: Page) {
  const suffix = randomSuffix();
  const user = await createPasswordUser({ username: e2eUsername(suffix), email: e2eEmail(suffix) });
  await signInAsGoogleUser(page.context(), user);
  return user;
}

test.describe("calificar otras comidas", () => {
  for (const category of OTHER_FOODS) {
    test(`califica una ${CATEGORY_TEXT[category].one} con sus propios criterios`, async ({ page }) => {
      const restaurant = await firstOf(category);
      const user = await signedInUser(page);
      await page.goto(`/calificar/${restaurant.slug}`);

      const criteria = criteriaFor(category);
      const scores = [9, 7, 8, 6];
      for (const [index, criterion] of criteria.entries()) {
        await expect(page.getByText(criterion.question).filter({ visible: true })).toBeVisible();
        await page
          .locator("label", { has: page.getByRole("radio", { name: `${criterion.title}, ${scores[index]}`, exact: true }) })
          .click();
      }
      // Ningún texto propio del pollo en el formulario de otra comida.
      await expect(page.getByRole("radio", { name: /^Sabor y crocancia/ })).toHaveCount(0);
      const comment = `Comida e2e ${randomSuffix()}`;
      await page.getByLabel("Comentario").fill(comment);
      await page.getByRole("button", { name: "Enviar mi calificación" }).click();
      await expect(page.getByRole("heading", { name: "¡Gracias! Tu calificación quedó guardada" })).toBeVisible({
        timeout: 15_000,
      });

      const saved = await db.select().from(ratings).where(eq(ratings.userId, user.id));
      expect(saved).toHaveLength(1);
      expect(saved[0]).toMatchObject({
        restaurantId: restaurant.id,
        flavorScore: 9,
        portionScore: 7,
        serviceScore: 8,
        placeScore: 6,
        comment,
      });

      await page.getByRole("link", { name: "Ver tu reseña" }).click();
      await expect(page).toHaveURL(`/local/${restaurant.slug}#mi-resena`);
      await expect(
        page.getByRole("region", { name: "Reseñas de la comunidad" }).filter({ visible: true }),
      ).toContainText(comment);

      await page.goto(`/calificar/${restaurant.slug}`);
      await expect(
        page.getByRole("heading", { name: `Ya calificaste esta ${CATEGORY_TEXT[category].one}` }),
      ).toBeVisible();
    });
  }
});
