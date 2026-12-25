import { randomInt } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { createListActiveRestaurants } from "@/application/restaurant/list-active-restaurants";
import { criteriaFor } from "@/domain/rating/criteria";
import { isRaffleOpen } from "@/domain/raffle/window";
import type { FoodCategory } from "@/domain/restaurant/category";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { createPasswordUser, e2eEmail, e2eUsername, randomSuffix, signInAsGoogleUser, useOwnClientIp } from "./helpers";

// Spec 006, FR-013: al sorteo solo entran las calificaciones de pollerías.
// Las participaciones se borran en cascada con los usuarios e2e- (global-setup.ts).
const listActive = createListActiveRestaurants({ restaurants: createDrizzleRestaurantRepository(createDb()) });

const CONFIRMED = "¡Participación confirmada!";
const PENDING = "Casi listo: falta confirmar tu participación";

test.skip(!isRaffleOpen(new Date()), "El sorteo ya cerró: no se puede inscribir a nadie.");

test.beforeEach(async ({ context }) => {
  await useOwnClientIp(context);
});

async function signedInUser(page: Page) {
  const suffix = randomSuffix();
  const user = await createPasswordUser({ username: e2eUsername(suffix), email: e2eEmail(suffix) });
  await signInAsGoogleUser(page.context(), user);
  return user;
}

async function rateWithComment(page: Page, category: FoodCategory) {
  const restaurant = (await listActive(category)).restaurants[0];
  if (!restaurant) throw new Error("La base no tiene locales de esa comida");
  await page.goto(`/calificar/${restaurant.slug}`);
  for (const criterion of criteriaFor(category)) {
    await page.locator("label", { has: page.getByRole("radio", { name: `${criterion.title}, 8`, exact: true }) }).click();
  }
  await page.getByLabel("Comentario").fill(`Sorteo e2e ${randomSuffix()}`);
  await page.getByRole("button", { name: "Enviar mi calificación" }).click();
  await expect(page.getByRole("heading", { name: "¡Gracias! Tu calificación quedó guardada" })).toBeVisible({
    timeout: 15_000,
  });
  return restaurant;
}

/** Se inscribe desde /sorteo y se queda en la pantalla que pinta el servidor, sin recargar. */
async function joinRaffle(page: Page) {
  await page.goto("/sorteo");
  await page.getByLabel("Nombre completo").fill("Prueba Automatica");
  // Celular único por corrida: la base no admite dos participaciones con el mismo.
  await page.getByLabel("Celular o WhatsApp").fill(`6${String(randomInt(10_000_000)).padStart(7, "0")}`);
  const submit = page.getByRole("button", { name: "Participar en el sorteo" });
  // Al centro, lejos de la barra de abajo. El toque con el botón pegado al borde se prueba aparte.
  await submit.evaluate((button) => button.scrollIntoView({ block: "center", behavior: "instant" }));
  await submit.click();
  await expect(page.getByRole("heading", { name: /Participación confirmada|falta confirmar/ })).toBeVisible({
    timeout: 15_000,
  });
}

const progress = (page: Page) => page.getByRole("progressbar", { name: "Avance en el sorteo" }).filter({ visible: true });

test("hamburguesa y pizza no cuentan para el sorteo; una pollería sí", async ({ page }) => {
  await signedInUser(page);
  await joinRaffle(page);
  await expect(page.getByRole("heading", { name: PENDING })).toBeVisible();

  for (const category of ["burger", "pizza"] as const) {
    await rateWithComment(page, category);
    // Otra comida no ofrece volver al sorteo ni avanza los pasos.
    await expect(page.getByRole("link", { name: /Volver al sorteo|Ir al sorteo/ })).toHaveCount(0);
  }
  await page.goto("/sorteo");
  await expect(page.getByRole("heading", { name: PENDING })).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "33");

  // El aviso del sorteo sale en el ranking de pollos, no en los otros.
  const notice = page.getByRole("region", { name: "Estado del sorteo" });
  await page.goto("/ranking");
  await expect(notice.filter({ visible: true })).toBeVisible();
  await page.goto("/ranking/hamburguesas");
  await expect(page.locator("#locales").filter({ visible: true })).toBeVisible();
  await expect(notice.filter({ visible: true })).toHaveCount(0);

  await rateWithComment(page, "chicken");
  await page.goto("/sorteo");
  await expect(page.getByRole("heading", { name: CONFIRMED })).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "100");
});

test("quien calificó y comentó antes ve la participación confirmada apenas se inscribe", async ({ page }) => {
  await signedInUser(page);
  await rateWithComment(page, "chicken");

  await joinRaffle(page);

  await expect(page.getByRole("heading", { name: CONFIRMED })).toBeVisible();
  await expect(page.getByRole("heading", { name: PENDING })).toHaveCount(0);
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "100");
  await expect(page.getByRole("button", { name: "Participar en el sorteo" })).toHaveCount(0);
});

test("con el teclado abierto, el primer toque en Participar envía el formulario", async ({ page }) => {
  await signedInUser(page);
  await page.goto("/sorteo");
  const phone = page.getByLabel("Celular o WhatsApp");
  const submit = page.getByRole("button", { name: "Participar en el sorteo" });
  // Con un campo enfocado la barra de abajo se esconde y el botón puede quedar en esa franja.
  await expect(async () => {
    await phone.blur();
    await phone.focus();
    await expect(page.getByRole("navigation", { name: "Secciones de ComiDeli" })).toBeHidden({ timeout: 500 });
  }).toPass();
  await submit.evaluate((button) => button.scrollIntoView({ block: "end", behavior: "instant" }));

  const box = await submit.boundingBox();
  if (!box) throw new Error("Sin caja");
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);

  // Sin nombre no inscribe a nadie: basta con que el formulario reciba el envío y marque el campo.
  await expect(page.getByLabel("Nombre completo")).toHaveAttribute("aria-invalid", "true");
});

test("a 360px el botón del sorteo no tapa el acceso a la ruleta", async ({ page }) => {
  await page.goto("/");
  const raffle = page.getByRole("link", { name: /^Sorteo/ }).filter({ visible: true });
  const roulette = page.getByRole("link", { name: /No sé qué comer/ }).filter({ visible: true });
  await expect(raffle).toBeVisible();
  await expect(roulette).toBeVisible();

  /** El enlace de la ruleta recibe el toque en su centro y en sus cuatro esquinas. */
  const uncovered = () =>
    roulette.evaluate((link) => {
      const box = link.getBoundingClientRect();
      const inset = 6;
      const points = [
        [box.left + box.width / 2, box.top + box.height / 2],
        [box.left + inset, box.top + inset],
        [box.right - inset, box.top + inset],
        [box.left + inset, box.bottom - inset],
        [box.right - inset, box.bottom - inset],
      ] as const;
      return points.every(([x, y]) => link.contains(document.elementFromPoint(x, y)));
    });
  // Con el enlace en distintas alturas de la pantalla, incluida la franja del botón (arriba).
  for (const block of ["center", "end"] as const) {
    await roulette.evaluate((link, position) => link.scrollIntoView({ block: position, behavior: "instant" }), block);
    await expect.poll(uncovered).toBe(true);
    const a = await raffle.boundingBox();
    const b = await roulette.boundingBox();
    if (!a || !b) throw new Error("Sin caja");
    const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    expect(overlap).toBe(false);
  }

  await roulette.click();
  await expect(page).toHaveURL("/ruleta");
});
