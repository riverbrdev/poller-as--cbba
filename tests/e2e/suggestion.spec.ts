import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { PHOTO_TEXT, REVIEW_TEXT, reviewErrorMessage } from "@/components/admin/messages";
import { FIELD_TEXT, SUGGESTION_TEXT, suggestionMessage } from "@/components/suggestion/messages";
import {
  createGoogleUser,
  createSuggestion,
  deleteE2eSuggestionsAndRestaurants,
  e2eRestaurantName,
  findRestaurantsByName,
  findSuggestion,
  getOrCreateGoogleAdmin,
  hasPhotoStore,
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

/** Foto acostada de 2400x1200, como las de un celular que la marca para girar. */
async function phonePhoto() {
  const buffer = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: "#b91c1c" } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  return { name: "foto.jpg", mimeType: "image/jpeg", buffer };
}

async function openReview(page: Page) {
  const name = e2eRestaurantName();
  const id = await createSuggestion((await createGoogleUser()).id, name);
  await signInAsGoogleUser(page.context(), await getOrCreateGoogleAdmin());
  await page.goto("/admin");
  const review = card(page, name);
  return { id, name, review, fileInput: review.locator('input[type="file"]') };
}

test("foto: vista previa derecha, archivo inválido y quitar (FR-023)", async ({ page }) => {
  const { review, fileInput } = await openReview(page);
  const preview = review.getByAltText(PHOTO_TEXT.previewAlt);

  await fileInput.setInputFiles({ name: "falsa.jpg", mimeType: "image/jpeg", buffer: Buffer.from("no soy una foto") });
  await expect(review.getByText(PHOTO_TEXT.invalid)).toBeVisible();
  await expect(preview).toHaveCount(0);

  await fileInput.setInputFiles(await phonePhoto());
  await expect(preview).toBeVisible();
  await expect(review.getByText(PHOTO_TEXT.invalid)).toHaveCount(0);
  // Achicada a 1600 de lado y ya girada.
  await expect.poll(() => preview.evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight])).toEqual([800, 1600]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await review.getByRole("button", { name: PHOTO_TEXT.remove }).click();
  await expect(preview).toHaveCount(0);
  await expect(review.getByRole("button", { name: PHOTO_TEXT.choose })).toBeVisible();
});

test("si la foto no llega a subir, sigue pendiente, conserva lo corregido y se puede publicar sin ella", async ({ page }) => {
  const { id, name, review, fileInput } = await openReview(page);
  const corrected = `${name} Corregida`;
  await review.getByLabel(FIELD_TEXT.name.label).fill(corrected);
  await fileInput.setInputFiles(await phonePhoto());
  await expect(review.getByAltText(PHOTO_TEXT.previewAlt)).toBeVisible();

  await page.route("**/admin", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await review.getByRole("button", { name: REVIEW_TEXT.approve }).click();
  await expect(review.getByText(reviewErrorMessage("photo_upload_failed"))).toBeVisible();
  await expect(review.getByLabel(FIELD_TEXT.name.label)).toHaveValue(corrected);
  await expect(review.getByAltText(PHOTO_TEXT.previewAlt)).toBeVisible();
  expect((await findSuggestion(id))?.status).toBe("pending");

  await page.unroute("**/admin");
  await review.getByRole("button", { name: PHOTO_TEXT.remove }).click();
  await review.getByRole("button", { name: REVIEW_TEXT.approve }).click();
  await expect(page.getByText(`«${corrected}» ya está publicada.`)).toBeVisible();
  expect((await findRestaurantsByName(corrected))[0]?.photoUrl).toBeNull();
});

test("aprobar con foto la publica en el perfil (US2-9)", async ({ page }) => {
  test.skip(!hasPhotoStore, "Faltan BLOB_READ_WRITE_TOKEN y BLOB_PUBLIC_HOSTNAME en .env.local");
  const { name, review, fileInput } = await openReview(page);
  await fileInput.setInputFiles(await phonePhoto());
  await expect(review.getByAltText(PHOTO_TEXT.previewAlt)).toBeVisible();
  await review.getByRole("button", { name: REVIEW_TEXT.approve }).click();
  await expect(page.getByText(`«${name}» ya está publicada.`)).toBeVisible();

  const [restaurant] = await findRestaurantsByName(name);
  expect(restaurant?.photoUrl).toContain(process.env.BLOB_PUBLIC_HOSTNAME);
  await page.goto(`/polleria/${restaurant?.slug}`);
  const photo = page.getByRole("img", { name: new RegExp(name) }).first();
  await expect(photo).toHaveAttribute("src", new RegExp(encodeURIComponent(restaurant?.photoUrl ?? "")));
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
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
  const restaurant = { name, zone: "Sur" as const, address: "Av. Petrolera km 2", mapsUrl: null, photoUrl: null, slug: `e2e-${first}` };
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
