import { randomInt } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { createListActiveRestaurants } from "@/application/restaurant/list-active-restaurants";
import { criteriaFor } from "@/domain/rating/criteria";
import type { FoodCategory } from "@/domain/restaurant/category";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRaffleRepository } from "@/infrastructure/db/raffle-repository";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { createPasswordUser, e2eEmail, e2eUsername, randomSuffix, signInAsGoogleUser } from "./helpers";

const listActive = createListActiveRestaurants({ restaurants: createDrizzleRestaurantRepository(createDb()) });
const raffle = createDrizzleRaffleRepository(createDb());

/** La participación tal como está en la base, o null si la cuenta no está inscrita. */
export const raffleEntryOf = (userId: string) => raffle.findEntryByUserId(userId);

/** Celular único por corrida: la base no admite dos participaciones con el mismo. */
export const randomPhone = () => `6${String(randomInt(10_000_000)).padStart(7, "0")}`;

export async function localOf(category: FoodCategory, index = 0) {
  const restaurant = (await listActive(category)).restaurants[index];
  if (!restaurant) throw new Error("La base no tiene suficientes locales de esa comida");
  return restaurant;
}

export async function signedInUser(page: Page) {
  const suffix = randomSuffix();
  const user = await createPasswordUser({ username: e2eUsername(suffix), email: e2eEmail(suffix) });
  await signInAsGoogleUser(page.context(), user);
  return user;
}

/** Navegación dentro de la app (como un <Link>): sin recargar, así se conserva lo que Next guarda en memoria. */
export async function softGoto(page: Page, path: string) {
  await page.waitForFunction(() => "next" in window);
  await page.evaluate((to) => (window as unknown as { next: { router: { push: (url: string) => void } } }).next.router.push(to), path);
  await expect(page).toHaveURL(path, { timeout: 15_000 });
}

export const savedHeading = (page: Page) =>
  page.getByRole("heading", { name: "¡Gracias! Tu calificación quedó guardada" }).filter({ visible: true });

/** Llena y envía el formulario de calificación que está a la vista. */
export async function submitRating(page: Page, category: FoodCategory, options: { comment?: boolean } = {}) {
  for (const criterion of criteriaFor(category)) {
    await page
      .locator("label", { has: page.getByRole("radio", { name: `${criterion.title}, 8`, exact: true }) })
      .filter({ visible: true })
      .click();
  }
  if (options.comment ?? true) {
    await page.getByLabel("Comentario").filter({ visible: true }).fill(`Sorteo e2e ${randomSuffix()}`);
  }
  await page.getByRole("button", { name: "Enviar mi calificación" }).filter({ visible: true }).click();
  await expect(savedHeading(page)).toBeVisible({ timeout: 15_000 });
}

export async function rateWithComment(page: Page, category: FoodCategory) {
  const restaurant = await localOf(category);
  await page.goto(`/calificar/${restaurant.slug}`);
  await submitRating(page, category);
  return restaurant;
}

/** Envía el formulario de /sorteo que está a la vista y espera la pantalla de inscrita. */
export async function submitRaffleForm(page: Page, data: { fullName?: string; phone?: string } = {}) {
  await page.getByLabel("Nombre completo").filter({ visible: true }).fill(data.fullName ?? "Prueba Automatica");
  await page.getByLabel("Celular o WhatsApp").filter({ visible: true }).fill(data.phone ?? randomPhone());
  const submit = page.getByRole("button", { name: "Participar en el sorteo" }).filter({ visible: true });
  // Al centro, lejos de la barra de abajo. El toque con el botón pegado al borde se prueba aparte.
  await submit.evaluate((button) => button.scrollIntoView({ block: "center", behavior: "instant" }));
  await submit.click();
  await expect(
    page.getByRole("heading", { name: /Participación confirmada|falta confirmar/ }).filter({ visible: true }),
  ).toBeVisible({ timeout: 15_000 });
}

/** Se inscribe desde /sorteo y se queda en la pantalla que pinta el servidor, sin recargar. */
export async function joinRaffle(page: Page) {
  await page.goto("/sorteo");
  await submitRaffleForm(page);
}
