import { expect, test } from "@playwright/test";
import { createListActiveRestaurants } from "@/application/restaurant/list-active-restaurants";
import { createListCatalogRestaurants } from "@/application/restaurant/list-catalog-restaurants";
import { formatScore } from "@/domain/rating/ranking";
import { duelResult } from "@/domain/versus/duel";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRatingRepository } from "@/infrastructure/db/rating-repository";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { createDrizzleVersusRepository } from "@/infrastructure/db/versus-repository";

// Estas pruebas solo leen: lo esperado sale de la misma base que muestra la home, sin números fijos.
const db = createDb();
const listActive = createListActiveRestaurants({
  restaurants: createDrizzleRestaurantRepository(db),
});
const listCatalog = createListCatalogRestaurants({
  restaurants: createDrizzleRestaurantRepository(db),
  ratings: createDrizzleRatingRepository(db),
});

test.describe("catálogo de locales", () => {
  test("muestra todas las pollerías activas de la base", async ({ page }) => {
    const { restaurants } = await listActive("chicken");
    expect(restaurants.length).toBeGreaterThan(0);

    await page.goto("/ranking");

    await expect(page.locator("#locales article")).toHaveCount(restaurants.length);
    for (const restaurant of restaurants) {
      await expect(page.locator("#locales article h3", { hasText: restaurant.name }).first()).toBeAttached();
    }
  });

  test("cada tarjeta muestra la nota de la pollería junto a sus votos", async ({ page }) => {
    const { restaurants } = await listCatalog();
    await page.goto("/ranking");

    for (const { restaurant, score } of restaurants) {
      const card = page.locator("#locales article", { has: page.locator("h3", { hasText: restaurant.name }) }).first();
      const row = card.getByTestId("restaurant-score");
      if (score.status === "new") {
        await expect(row).toContainText(`Nuevo · ${score.voteCount} de 10`);
        await expect(row).not.toContainText(/\d\.\d/);
      } else if (score.score === null) {
        await expect(row).toContainText("Sin calificaciones");
      } else {
        await expect(row).toContainText(formatScore(score.score));
        await expect(row).toContainText(`${score.voteCount} `);
        if (score.status === "voting") await expect(row).toContainText("Por entrar al top");
      }
    }
  });

  test("cada tarjeta lleva la etiqueta #N de su puesto, y solo las que están en el ranking", async ({ page }) => {
    const { restaurants } = await listCatalog();
    await page.goto("/ranking");

    for (const { restaurant, score } of restaurants) {
      const card = page.locator("#locales article", { has: page.locator("h3", { hasText: restaurant.name }) }).first();
      const badge = card.getByTestId("ranking-position");
      if (score.status === "ranked" && score.position !== null) {
        await expect(badge).toHaveText(`#${score.position}`);
      } else {
        await expect(badge).toHaveCount(0);
      }
    }
  });

  test("abre ordenado por el top del ranking y permite ordenar de la A a la Z", async ({ page }) => {
    const { restaurants } = await listCatalog();
    const titles = page.locator("#locales article h3");
    await page.goto("/ranking");

    await expect(page.getByRole("combobox", { name: "Ordenar pollerías" })).toHaveValue("top");
    await expect(titles).toHaveText(restaurants.map(({ restaurant }) => restaurant.name));

    await page.getByRole("combobox", { name: "Ordenar pollerías" }).selectOption("name");

    const alphabetical = restaurants.map(({ restaurant }) => restaurant.name).sort((a, b) => a.localeCompare(b, "es"));
    await expect(titles).toHaveText(alphabetical);
  });

  test("ofrece un chip por cada zona de la base y filtra por ella", async ({ page }) => {
    const { restaurants, zones } = await listActive("chicken");
    await page.goto("/ranking");

    await expect(page.getByRole("button", { name: `Todas (${restaurants.length})` })).toBeVisible();
    for (const zone of zones) {
      await expect(page.getByRole("button", { name: `${zone.name} (${zone.count})` })).toBeVisible();
    }

    const smallest = [...zones].sort((a, b) => a.count - b.count)[0];
    if (!smallest) throw new Error("La base no tiene zonas");
    await page.getByRole("button", { name: `${smallest.name} (${smallest.count})` }).click();

    await expect(page.locator("#locales article")).toHaveCount(smallest.count);
  });

  test("busca por nombre", async ({ page }) => {
    const { restaurants } = await listActive("chicken");
    const target = restaurants[0];
    if (!target) throw new Error("La base no tiene pollerías");
    await page.goto("/ranking");

    await page.getByRole("searchbox").fill(target.name);

    await expect(page.locator("#locales article h3", { hasText: target.name }).first()).toBeVisible();
  });

  test("sin resultados ofrece limpiar los filtros", async ({ page }) => {
    const { restaurants } = await listActive("chicken");
    await page.goto("/ranking");

    await page.getByRole("searchbox").fill("zzzz-no-existe");
    await expect(page.getByText("No encontramos pollerías con esos filtros")).toBeVisible();
    await expect(page.locator("#locales article")).toHaveCount(0);

    await page.getByRole("button", { name: "Limpiar filtros" }).click();

    await expect(page.locator("#locales article")).toHaveCount(restaurants.length);
  });

  test("a 360px no hay scroll horizontal en la página", async ({ page }) => {
    await page.goto("/ranking");

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("las zonas táctiles principales miden al menos 44px", async ({ page }) => {
    await page.goto("/ranking");

    const heights = await page
      .locator("#locales button, #locales a[href^='http']")
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));

    expect(heights.length).toBeGreaterThan(0);
    for (const height of heights) {
      expect(height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("versus", () => {
  // La franja y los accesos del duelo se quitaron de la portada a propósito (b9a425b); queda su resultado público.
  const versusRepo = createDrizzleVersusRepository(db);

  test("/api/versus devuelve el resultado público del duelo", async ({ request }) => {
    const { percentages, total } = duelResult(await versusRepo.counts());
    const response = await request.get("/api/versus");
    expect(response.ok()).toBe(true);
    const body = await response.json();
    expect(body.percentages).toEqual(percentages);
    expect(body.total).toBe(total);
  });
});
