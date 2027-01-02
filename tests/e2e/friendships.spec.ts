import { expect, test } from "@playwright/test";
import { createPasswordUser, e2eEmail, e2eUsername, randomSuffix, signInAsGoogleUser, useOwnClientIp } from "./helpers";

test.describe("amistades", () => {
  test.skip(process.env.FRIENDSHIPS_ENABLED !== "true", "Amistades no está habilitado");

  test("visitante debe iniciar sesión", async ({ page }) => {
    await page.goto("/amigos");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Famigos/i);
  });

  test("buscar, enviar, aceptar y eliminar desde dos cuentas a 360 px", async ({ browser }) => {
    const suffixA = randomSuffix();
    const suffixB = randomSuffix();
    const alice = await createPasswordUser({ username: e2eUsername(suffixA), email: e2eEmail(suffixA) });
    const bob = await createPasswordUser({ username: e2eUsername(suffixB), email: e2eEmail(suffixB) });
    const contextA = await browser.newContext({ viewport: { width: 360, height: 800 } });
    const contextB = await browser.newContext({ viewport: { width: 360, height: 800 } });
    try {
      await useOwnClientIp(contextA);
      await useOwnClientIp(contextB);
      await signInAsGoogleUser(contextA, alice);
      await signInAsGoogleUser(contextB, bob);
      const pageA = await contextA.newPage();
      const pageB = await contextB.newPage();
      await pageA.goto("/");
      const searchLink = pageA.getByRole("navigation", { name: "Secciones de ComiDeli" }).getByRole("link", { name: "Buscar amigos" });
      await expect(searchLink).toBeVisible();
      const searchBounds = await searchLink.boundingBox();
      expect(searchBounds?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(searchBounds?.height ?? 0).toBeGreaterThanOrEqual(44);
      await searchLink.click();
      await expect(pageA).toHaveURL(/\/amigos\?tab=search/);
      await expect(searchLink).toHaveAttribute("aria-current", "page");
      await pageA.getByLabel("Buscar por nombre de usuario").fill(bob.username!);
      const searchDocument = await pageA.evaluate(() => performance.timeOrigin);
      await pageA.getByRole("button", { name: "Buscar" }).click();
      const bobRow = pageA.locator("li").filter({ hasText: `@${bob.username}` });
      await expect(bobRow).toBeVisible();
      expect(await pageA.evaluate(() => performance.timeOrigin)).toBe(searchDocument);
      await bobRow.getByRole("button", { name: "Añadir amigo" }).click();
      await expect(bobRow.getByText("Solicitud enviada")).toBeVisible({ timeout: 15_000 });
      expect(await pageA.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

      await pageB.goto("/amigos?tab=requests");
      const requestsBadge = pageB.getByRole("navigation", { name: "Amigos", exact: true })
        .getByRole("link", { name: /Solicitudes/ }).locator("span");
      await expect(requestsBadge).toHaveText("1");
      await pageB.goto("/amigos?tab=requests&offset=20");
      await expect(pageB.getByText("No tienes solicitudes pendientes.")).toBeVisible();
      await expect(requestsBadge).toHaveText("1");
      await pageB.getByRole("link", { name: "Anterior" }).click();
      const request = pageB.locator("li").filter({ hasText: `@${alice.username}` });
      await request.getByRole("button", { name: "Aceptar" }).click();
      await expect(request).toHaveCount(0, { timeout: 15_000 });
      await expect(requestsBadge).toHaveCount(0);
      await pageA.goto("/amigos?tab=friends");
      await pageB.goto("/amigos?tab=friends");
      await expect(pageA.locator("li").filter({ hasText: `@${bob.username}` })).toBeVisible();
      const friend = pageB.locator("li").filter({ hasText: `@${alice.username}` });
      await expect(friend).toBeVisible();
      expect(await pageB.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await friend.getByRole("button", { name: "Eliminar amigo" }).click();
      await friend.getByRole("button", { name: "Confirmar eliminación" }).click();
      await expect(friend).toHaveCount(0, { timeout: 15_000 });
      await pageA.reload();
      await expect(pageA.locator("li").filter({ hasText: `@${bob.username}` })).toHaveCount(0);

      await pageA.goto(`/u/${bob.username}`);
      await pageA.getByRole("button", { name: "Añadir amigo" }).click();
      await expect(pageA.getByText("Solicitud enviada")).toBeVisible({ timeout: 15_000 });
      await pageA.getByRole("button", { name: "Cancelar" }).click();
      await expect(pageA.getByRole("button", { name: "Añadir amigo" })).toBeVisible({ timeout: 15_000 });
    } finally {
      await contextA.close();
      await contextB.close();
    }
  });
});
