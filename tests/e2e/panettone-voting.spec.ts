import { expect, test } from "@playwright/test";
import { eq } from "drizzle-orm";
import { createDb } from "@/infrastructure/db/client";
import { panettoneVotes } from "@/infrastructure/db/schema";
import {
  createGoogleUserWithoutUsername,
  createPasswordUser,
  e2eEmail,
  e2eUsername,
  randomSuffix,
  signInAsGoogleUser,
  useOwnClientIp,
} from "./helpers";

const db = createDb();
const CHRISTMAS_URL = "/especial-navidad";

test.beforeEach(async ({ context }) => {
  await useOwnClientIp(context);
});

test("sin sesión: se ven los cinco panetones y el acceso pide ingresar", async ({ page }) => {
  await page.goto(CHRISTMAS_URL);

  await expect(page.getByRole("article")).toHaveCount(5);
  await expect(page.getByRole("link", { name: "Inicia sesión para votar" })).toHaveCount(5);
  await expect(page.getByRole("link", { name: "Inicia sesión para votar" }).first()).toHaveAttribute(
    "href",
    "/login?callbackUrl=%2Fespecial-navidad",
  );
  await expect(page.getByRole("button", { name: /^Votar por / })).toHaveCount(0);
  await expect(page.getByText(/^\d+ votos?$/).first()).toBeVisible();
});

test("con sesión pero sin @usuario: pide elegir usuario antes de votar", async ({ page }) => {
  const suffix = randomSuffix();
  const user = await createGoogleUserWithoutUsername(suffix);
  await signInAsGoogleUser(page.context(), user);

  await page.goto(CHRISTMAS_URL);
  await expect(page.getByRole("link", { name: "Elige tu @usuario" })).toHaveCount(5);
  await expect(page.getByRole("link", { name: "Elige tu @usuario" }).first()).toHaveAttribute(
    "href",
    "/onboarding/username?callbackUrl=%2Fespecial-navidad",
  );
  await expect(page.getByRole("button", { name: /^Votar por / })).toHaveCount(0);
});

test("con @usuario: un upvote, marcado como Tu voto, definitivo y persistente", async ({ page }) => {
  const suffix = randomSuffix();
  const user = await createPasswordUser({ username: e2eUsername(suffix), email: e2eEmail(suffix) });
  await signInAsGoogleUser(page.context(), user);

  await page.goto(CHRISTMAS_URL);
  const countText = await page.locator("p.tabular-nums").first().textContent();
  const before = Number((countText ?? "").match(/\d+/)?.[0] ?? "0");

  await page.getByRole("button", { name: "Votar por Panetón PIL" }).click();
  await expect(page.getByRole("status")).toContainText("Tu voto por Panetón PIL quedó registrado");
  await expect(page.getByRole("article").filter({ hasText: "Tu voto" })).toContainText("Panetón PIL");
  await expect(page.getByRole("button", { name: /^Votar por / })).toHaveCount(0);
  await expect(page.getByText("Ya votaste", { exact: true })).toHaveCount(4);

  const afterText = await page.locator("p.tabular-nums").first().textContent();
  expect(Number((afterText ?? "").match(/\d+/)?.[0] ?? "0")).toBe(before + 1);

  const rows = await db.select().from(panettoneVotes).where(eq(panettoneVotes.userId, user.id));
  expect(rows).toHaveLength(1);
  expect(rows[0]?.panettoneSlug).toBe("pil");

  await page.reload();
  await expect(page.getByRole("status")).toContainText("Votaste por Panetón PIL. Tu voto es definitivo.");
  await expect(page.getByRole("article").filter({ hasText: "Tu voto" })).toContainText("Panetón PIL");
  await expect(page.getByRole("button", { name: /^Votar por / })).toHaveCount(0);
});
