import { expect, test } from "@playwright/test";

// Solo lee páginas públicas: no crea usuarios ni votos.
const TAB_BAR = { name: "Secciones de ComiDeli" };

test.describe("barra de pestañas en celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("muestra Inicio, Ranking, Salas, Mapa e Ingresar, y marca la página actual", async ({ page }) => {
    await page.goto("/ranking");
    const bar = page.getByRole("navigation", TAB_BAR);

    await expect(bar).toBeVisible();
    await expect(bar.getByRole("link", { name: "Ranking" })).toHaveAttribute("aria-current", "page");
    await expect(bar.getByRole("link", { name: "Inicio" })).not.toHaveAttribute("aria-current", "page");
    await expect(bar.getByRole("link", { name: "Inicio" })).toHaveAttribute("href", "/");
    await expect(bar.getByRole("link", { name: "Mapa" })).toHaveAttribute("href", "/mapa");
    await expect(bar.getByRole("link", { name: "Salas" })).toHaveAttribute("href", "/sala");
    await expect(bar.getByRole("link", { name: "Ingresar" })).toHaveAttribute("href", "/login");
  });

  test("cada pestaña mide al menos 44px", async ({ page }) => {
    await page.goto("/");
    const bar = page.getByRole("navigation", TAB_BAR);
    // Navidad solo aparece en temporada: se cuenta si está, para no depender de la fecha.
    const seasonalTabs = await bar.getByRole("link", { name: "Navidad" }).count();
    const heights = await bar
      .locator("a, button")
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));

    expect(heights.length).toBe(5 + seasonalTabs);
    for (const height of heights) {
      expect(height).toBeGreaterThanOrEqual(44);
    }
  });

  test("se esconde mientras se escribe en el buscador", async ({ page }) => {
    await page.goto("/ranking");
    const search = page.getByRole("searchbox", { name: "Buscar pollería, zona o dirección" });

    // La barra escucha el foco recién al hidratar: si el foco llega antes, se vuelve a enfocar.
    await expect(async () => {
      await search.blur();
      await search.focus();
      await expect(page.getByRole("navigation", TAB_BAR)).toBeHidden({ timeout: 500 });
    }).toPass();
  });

  test("no aparece en la pantalla de calificar", async ({ page }) => {
    await page.goto("/ranking");
    const href = await page.locator("#locales a[href^='/calificar/']").first().getAttribute("href");
    await page.goto(href ?? "/");

    await expect(page.getByRole("navigation", TAB_BAR)).toHaveCount(0);
  });
});

test.describe("navegación en computadora", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("la barra de abajo no se ve y el header lleva al ranking y al mapa", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("navigation", TAB_BAR)).toBeHidden();
    const header = page.getByRole("navigation", { name: "Navegación principal" });
    await expect(header.getByRole("link", { name: "Mapa" })).toHaveAttribute("href", "/mapa");
    await header.getByRole("link", { name: "Ranking" }).click();
    await expect(page).toHaveURL("/ranking");
  });
});
