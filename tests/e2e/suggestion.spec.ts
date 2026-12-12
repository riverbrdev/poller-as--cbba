import { expect, test, type Page } from "@playwright/test";
import { REVIEW_TEXT } from "@/components/admin/messages";
import { FIELD_TEXT, SUGGESTION_TEXT, suggestionMessage } from "@/components/suggestion/messages";
import {
  createGoogleUser,
  createSuggestion,
  deleteE2eSuggestionsAndRestaurants,
  e2eRestaurantName,
  findRestaurantsByName,
  findSuggestion,
  getOrCreateGoogleAdmin,
  signInAsGoogleUser,
  suggestionRepo,
  useOwnClientIp,
} from "./helpers";

// Spec 005: sugerir pollerías y aprobarlas. Las pollerías de prueba se borran al terminar.

test.beforeEach(async ({ context }) => {
  await useOwnClientIp(context);
});

test.afterAll(async () => {
  await deleteE2eSuggestionsAndRestaurants();
});

const field = (page: Page, name: keyof typeof FIELD_TEXT) => page.getByLabel(FIELD_TEXT[name].label);

async function suggest(page: Page, name: string) {
  await field(page, "name").fill(name);
  await field(page, "zone").selectOption("Sur");
  await field(page, "address").fill("Av. Petrolera km 2");
  await page.getByRole("button", { name: SUGGESTION_TEXT.submit }).click();
}

const card = (page: Page, name: string) => page.getByRole("article", { name });

test("visitante: /sugerir pide ingresar y recuerda a dónde volver (US1-4)", async ({ page }) => {
  await page.goto("/sugerir");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fsugerir$/);
});

test("el formulario marca cada campo con error, conserva lo escrito y no se desborda a 360px (US1-3)", async ({ page }) => {
  await signInAsGoogleUser(page.context(), await createGoogleUser());
  await page.goto("/sugerir");

  await field(page, "mapsUrl").fill("https://google.com.malo.com/maps");
  await page.getByRole("button", { name: SUGGESTION_TEXT.submit }).click();

  for (const name of ["name", "zone", "address", "mapsUrl"] as const) {
    await expect(page.getByText(FIELD_TEXT[name].error)).toBeVisible();
    await expect(field(page, name)).toHaveAttribute("aria-invalid", "true");
  }
  await expect(field(page, "name")).toBeFocused();
  await expect(field(page, "mapsUrl")).toHaveValue("https://google.com.malo.com/maps");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("sugerir → no es pública → el admin corrige y aprueba → se puede calificar (US1-1, US1-2, US2-2, US2-3)", async ({
  page,
  browser,
}) => {
  const sent = e2eRestaurantName();
  const corrected = `${sent} Corregida`;
  const user = await createGoogleUser();
  await signInAsGoogleUser(page.context(), user);

  await page.goto("/sugerir");
  await suggest(page, sent);
  await expect(page.getByRole("heading", { name: SUGGESTION_TEXT.sentTitle })).toBeVisible();

  // Repetirla mientras está pendiente se rechaza.
  await page.getByRole("button", { name: SUGGESTION_TEXT.suggestAnother }).click();
  await suggest(page, sent.toUpperCase());
  await expect(page.getByText(suggestionMessage("already_pending"))).toBeVisible();

  await page.goto("/ranking");
  await expect(page.getByText(sent)).toHaveCount(0);

  const adminContext = await browser.newContext({ viewport: { width: 360, height: 800 } });
  await signInAsGoogleUser(adminContext, await getOrCreateGoogleAdmin());
  const adminPage = await adminContext.newPage();
  await adminPage.goto("/admin");
  const review = card(adminPage, sent);
  await expect(review.getByText(`@${user.username}`)).toBeVisible();
  await expect(review.getByRole("link", { name: REVIEW_TEXT.searchInMaps })).toHaveAttribute("href", /google\.com\/maps\/search/);
  expect(await adminPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await review.getByLabel(FIELD_TEXT.name.label).fill(corrected);
  await review.getByRole("button", { name: REVIEW_TEXT.approve }).click();
  await expect(adminPage.getByText(`«${corrected}» ya está publicada.`)).toBeVisible();
  await expect(review).toHaveCount(0);
  await adminContext.close();

  // Aparece enseguida en el catálogo y se puede calificar.
  await page.goto("/ranking");
  await expect(page.getByText(corrected).first()).toBeVisible();
  const [restaurant] = await findRestaurantsByName(corrected);
  await page.goto(`/polleria/${restaurant?.slug}`);
  await expect(page.getByRole("heading", { name: corrected, level: 1 })).toBeVisible();
  await page.goto(`/calificar/${restaurant?.slug}`);
  await expect(page.getByRole("heading", { name: corrected }).first()).toBeVisible();
});

test("el admin rechaza con confirmación y no se publica nada (US2-4)", async ({ page }) => {
  const name = e2eRestaurantName();
  const id = await createSuggestion((await createGoogleUser()).id, name);
  const admin = await getOrCreateGoogleAdmin();
  await signInAsGoogleUser(page.context(), admin);

  await page.goto("/admin");
  await card(page, name).getByRole("button", { name: REVIEW_TEXT.reject }).click();
  expect((await findSuggestion(id))?.status).toBe("pending");
  await card(page, name).getByRole("button", { name: REVIEW_TEXT.confirmReject }).click();

  await expect(page.getByText(`Rechazaste «${name}».`)).toBeVisible();
  await expect(card(page, name)).toHaveCount(0);
  expect(await findSuggestion(id)).toMatchObject({ status: "rejected", reviewedBy: admin.id });
  expect(await findRestaurantsByName(name)).toEqual([]);
});

test("si otro admin ya decidió, avisa y no duplica la pollería (US2-5)", async ({ page }) => {
  const name = e2eRestaurantName();
  const id = await createSuggestion((await createGoogleUser()).id, name);
  const admin = await getOrCreateGoogleAdmin();
  await signInAsGoogleUser(page.context(), admin);
  await page.goto("/admin");
  await expect(card(page, name)).toBeVisible();

  await suggestionRepo.reject(id, admin.id);
  await card(page, name).getByRole("button", { name: REVIEW_TEXT.approve }).click();

  await expect(page.getByText(`«${name}» ya fue revisada por otro administrador.`)).toBeVisible();
  expect(await findRestaurantsByName(name)).toEqual([]);
});

test("base: aprobar es atómico ante dos decisiones a la vez y ante un slug ocupado (FR-013, FR-015)", async () => {
  const name = e2eRestaurantName();
  const user = await createGoogleUser();
  const admin = await getOrCreateGoogleAdmin();
  const first = await createSuggestion(user.id, name);
  const restaurant = { name, zone: "Sur" as const, address: "Av. Petrolera km 2", mapsUrl: null, slug: `e2e-${first}` };
  const approval = { suggestionId: first, reviewerId: admin.id, restaurant };

  const outcomes = await Promise.all([suggestionRepo.approve(approval), suggestionRepo.approve(approval)]);
  expect(outcomes.sort()).toEqual(["already_reviewed", "approved"]);
  expect(await findRestaurantsByName(name)).toHaveLength(1);

  // Mismo slug: el alta falla y la segunda sugerencia tiene que seguir pendiente.
  const second = await createSuggestion(user.id, name);
  expect(await suggestionRepo.approve({ ...approval, suggestionId: second })).toBe("slug_taken");
  expect(await findSuggestion(second)).toMatchObject({ status: "pending", reviewedBy: null });
});

test("límite: la cuarta sugerencia en 24 horas se rechaza (US1-6)", async ({ page }) => {
  await signInAsGoogleUser(page.context(), await createGoogleUser());
  await page.goto("/sugerir");
  for (let sent = 0; sent < 3; sent += 1) {
    await suggest(page, e2eRestaurantName());
    await page.getByRole("button", { name: SUGGESTION_TEXT.suggestAnother }).click();
  }
  await suggest(page, e2eRestaurantName());
  await expect(page.getByText(suggestionMessage("rate_limited"))).toBeVisible();
});
