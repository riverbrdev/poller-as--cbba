import { expect, test, type Page } from "@playwright/test";
import { createListActiveRestaurants } from "@/application/restaurant/list-active-restaurants";
import { isRaffleOpen } from "@/domain/raffle/window";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRaffleRepository } from "@/infrastructure/db/raffle-repository";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { createPasswordUser, e2eEmail, e2eUsername, randomSuffix, signInAsGoogleUser, useOwnClientIp } from "./helpers";

// Los usuarios e2e- (con sus votos e inscripciones) se borran solos al terminar la corrida (global-setup.ts).
const db = createDb();
const listActive = createListActiveRestaurants({ restaurants: createDrizzleRestaurantRepository(db) });
const raffle = createDrizzleRaffleRepository(db);

// La barra tarda 3,5 s en llevar al sorteo: hay que esperar más para afirmar que no saltó.
const LONGER_THAN_AUTO_RETURN_MS = 5_000;

test.skip(!isRaffleOpen(new Date()), "El sorteo ya cerró");

test.beforeEach(async ({ context, page }) => {
  await useOwnClientIp(context);
  // Con movimiento reducido la barra no corre y "no saltó" no probaría nada.
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

// Next conserva ocultas las pantallas ya visitadas: se actúa y se comprueba solo sobre lo que está a la vista.
const visibleButton = (page: Page, name: string) => page.getByRole("button", { name }).filter({ visible: true });
const savedHeading = (page: Page) =>
  page.getByRole("heading", { name: "¡Gracias! Tu calificación quedó guardada" }).filter({ visible: true });
const backLink = (page: Page) => page.getByRole("link", { name: "Volver al sorteo" }).filter({ visible: true });

/** Navegación dentro de la app (como un <Link>): sin recargar, así se conserva lo que Next guarda en memoria. */
async function softGoto(page: Page, path: string) {
  await page.waitForFunction(() => "next" in window);
  await page.evaluate((to) => (window as unknown as { next: { router: { push: (url: string) => void } } }).next.router.push(to), path);
  await expect(page).toHaveURL(path, { timeout: 15_000 });
}

async function signedInUser(page: Page) {
  const suffix = randomSuffix();
  const user = await createPasswordUser({ username: e2eUsername(suffix), email: e2eEmail(suffix) });
  await signInAsGoogleUser(page.context(), user);
  return user;
}

const randomPhone = () => `7${String(Math.floor(Math.random() * 10_000_000)).padStart(7, "0")}`;

async function joinRaffle(userId: string) {
  const result = await raffle.createEntry({ userId, fullName: "Prueba Automática", phone: randomPhone() });
  expect(result.ok).toBe(true);
}

async function restaurantSlugs(count: number) {
  // Solo pollerías: las otras comidas no cuentan para el sorteo.
  const { restaurants } = await listActive("chicken");
  if (restaurants.length < count) throw new Error(`La base necesita al menos ${count} pollerías`);
  return (index: number) => restaurants[index]!.slug;
}

/** Califica en el formulario a la vista (la navegación la hace cada prueba). */
async function vote(page: Page, comment?: string) {
  for (const criterion of ["Sabor y crocancia", "Cantidad y porción", "Atención y rapidez", "Local"]) {
    await page
      .locator("label", { has: page.getByRole("radio", { name: `${criterion}, 8`, exact: true }) })
      .filter({ visible: true })
      .click();
  }
  if (comment) await page.getByLabel("Comentario").filter({ visible: true }).fill(comment);
  await visibleButton(page, "Enviar mi calificación").click();
  await expect(savedHeading(page)).toBeVisible({ timeout: 15_000 });
}

async function expectAutoReturn(page: Page) {
  await expect(visibleButton(page, "Quedarme aquí")).toBeVisible();
  await expect(page).toHaveURL("/sorteo", { timeout: 15_000 });
}

/** Espera más que la barra y comprueba que la pestaña no se movió. */
async function expectNoJump(page: Page, slug: string) {
  await expect(page).toHaveURL(`/calificar/${slug}`);
  await page.waitForTimeout(LONGER_THAN_AUTO_RETURN_MS);
  await expect(page).toHaveURL(`/calificar/${slug}`);
}

/** Inscrita con pasos pendientes que ya califico y fue llevada al sorteo. */
async function rateAndAutoReturn(page: Page) {
  const slug = (await restaurantSlugs(1))(0);
  const user = await signedInUser(page);
  await joinRaffle(user.id);
  await page.goto(`/calificar/${slug}`);
  await vote(page);
  await expectAutoReturn(page);
  return slug;
}

test("quien no está inscrito no vuelve solo al sorteo", async ({ page }) => {
  const slug = (await restaurantSlugs(1))(0);
  await signedInUser(page);

  await page.goto(`/calificar/${slug}`);
  await vote(page, "Muy rico");

  await expect(visibleButton(page, "Ir al sorteo ahora")).toHaveCount(0);
  await expectNoJump(page, slug);
  await expect(backLink(page)).toHaveCount(0);
});

test("vuelve solo mientras faltan pasos, incluido el voto que completa, y después ya no", async ({ page }) => {
  test.setTimeout(120_000);
  const slugAt = await restaurantSlugs(4);
  const [first, second, third, fourth] = [slugAt(0), slugAt(1), slugAt(2), slugAt(3)];
  const user = await signedInUser(page);
  await joinRaffle(user.id);

  // Inscrita sin pasos: vuelve solo.
  await page.goto(`/calificar/${first}`);
  await vote(page);
  await expectAutoReturn(page);

  // Le falta el comentario y este voto completa la participación: también vuelve.
  await softGoto(page, `/calificar/${second}`);
  await vote(page, "Muy rico");
  await expectAutoReturn(page);

  // Ya confirmada: se queda, y conserva el enlace manual.
  await softGoto(page, `/calificar/${third}`);
  await vote(page, "También rico");
  await expect(visibleButton(page, "Ir al sorteo ahora")).toHaveCount(0);
  await expect(backLink(page)).toBeVisible();
  await expectNoJump(page, third);

  await softGoto(page, `/calificar/${fourth}`);
  await vote(page);
  await expect(visibleButton(page, "Ir al sorteo ahora")).toHaveCount(0);
  await expectNoJump(page, fourth);
});

test("calificó sin inscripción, se inscribe después y vuelve atrás: no salta", async ({ page }) => {
  const slug = (await restaurantSlugs(1))(0);
  await signedInUser(page);
  await page.goto(`/calificar/${slug}`);
  await vote(page);
  await softGoto(page, "/sorteo");
  await page.getByLabel("Nombre completo").filter({ visible: true }).fill("Prueba Automática");
  await page.getByLabel("Celular o WhatsApp").filter({ visible: true }).fill(randomPhone());
  const join = visibleButton(page, "Participar en el sorteo");
  // Al centro: pegado al borde, la barra de pestañas fija tapa el botón.
  await join.evaluate((button) => button.scrollIntoView({ block: "center", behavior: "instant" }));
  await join.click();
  await expect(
    page.getByRole("heading", { name: /Participación confirmada|falta confirmar/ }).filter({ visible: true }),
  ).toBeVisible({ timeout: 15_000 });

  await page.goBack();

  await expectNoJump(page, slug);
});

test("tras el salto, 'atrás' no vuelve a saltar", async ({ page }) => {
  const slug = await rateAndAutoReturn(page);

  await page.goBack();

  await expectNoJump(page, slug);
});

test("tras el salto, volver a entrar a esa pollería desde la app no salta otra vez", async ({ page }) => {
  const slug = await rateAndAutoReturn(page);

  await softGoto(page, "/ranking");
  await softGoto(page, `/calificar/${slug}`);

  await expectNoJump(page, slug);
});

test("salir antes de que termine la barra la cancela, también al volver", async ({ page }) => {
  const slug = (await restaurantSlugs(1))(0);
  const user = await signedInUser(page);
  await joinRaffle(user.id);
  await page.goto(`/calificar/${slug}`);
  await vote(page);

  await softGoto(page, "/ranking");
  // La URL cambia antes de que la pantalla anterior quede oculta: se espera a ver el ranking.
  await expect(page.locator("#locales").filter({ visible: true })).toBeVisible();
  await page.goBack();

  await expectNoJump(page, slug);
});
