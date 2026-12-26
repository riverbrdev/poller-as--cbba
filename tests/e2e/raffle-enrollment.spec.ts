import { expect, test, type Page } from "@playwright/test";
import { isRaffleOpen } from "@/domain/raffle/window";
import {
  E2E_PASSWORD,
  createPasswordUser,
  currentSession,
  e2eEmail,
  e2eUsername,
  randomSuffix,
  useOwnClientIp,
} from "./helpers";
import {
  joinRaffle,
  localOf,
  raffleEntryOf,
  randomPhone,
  savedHeading,
  signedInUser,
  softGoto,
  submitRaffleForm,
  submitRating,
} from "./raffle-helpers";

// Nadie queda inscrito sin enviar el formulario de /sorteo, y el salto automático tras calificar
// (RaffleAutoReturn, 3,5 s) es solo para quien ya está inscrita y califica una pollería.
test.skip(!isRaffleOpen(new Date()), "El sorteo ya cerró: no se puede inscribir a nadie.");

/** Más que la barra de 3,5 s: recién entonces se puede afirmar que no saltó. */
const PAST_AUTO_RETURN_MS = 5000;

test.beforeEach(async ({ context, page }) => {
  await useOwnClientIp(context);
  // Con movimiento reducido la barra no corre y "no saltó" no probaría nada.
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

const stayButton = (page: Page) => page.getByRole("button", { name: "Quedarme aquí" }).filter({ visible: true });
const goNowButton = (page: Page) => page.getByRole("button", { name: "Ir al sorteo ahora" }).filter({ visible: true });
const returnToRaffleLink = (page: Page) =>
  page.getByRole("link", { name: /Volver al sorteo|Ir al sorteo/ }).filter({ visible: true });
const nameField = (page: Page) => page.getByLabel("Nombre completo").filter({ visible: true });
const phoneField = (page: Page) => page.getByLabel("Celular o WhatsApp").filter({ visible: true });
const enrolledHeading = (page: Page) =>
  page.getByRole("heading", { name: /Participación confirmada|falta confirmar/ }).filter({ visible: true });
const raffleNotice = (page: Page) => page.getByRole("region", { name: "Estado del sorteo" }).filter({ visible: true });

/** Las direcciones por las que pasa la pestaña desde que se llama (también sin recargar). */
function trackUrls(page: Page) {
  const paths: string[] = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) paths.push(new URL(frame.url()).pathname);
  });
  return paths;
}

/** Espera más que la barra y comprueba que la pestaña sigue en `path`. */
async function expectNoJump(page: Page, path: string) {
  const visited = trackUrls(page);
  await page.waitForTimeout(PAST_AUTO_RETURN_MS);
  expect(visited).not.toContain("/sorteo");
  expect(new URL(page.url()).pathname).toBe(path);
}

/** La pantalla de "¡Gracias!" sin nada del sorteo, y sin salto. */
async function expectPlainThanks(page: Page, slug: string) {
  await expect(savedHeading(page)).toBeVisible();
  await expect(stayButton(page)).toHaveCount(0);
  await expect(goNowButton(page)).toHaveCount(0);
  await expect(returnToRaffleLink(page)).toHaveCount(0);
  await expectNoJump(page, `/calificar/${slug}`);
}

async function expectUnenrolledForm(page: Page) {
  await expect(page.getByRole("button", { name: "Participar en el sorteo" }).filter({ visible: true })).toBeVisible();
  await expect(enrolledHeading(page)).toHaveCount(0);
}

for (const comment of [true, false]) {
  test(`1. sin inscripción: calificar una pollería ${comment ? "con" : "sin"} comentario no inscribe ni salta`, async ({ page }) => {
    const user = await signedInUser(page);
    const local = await localOf("chicken");
    await page.goto(`/calificar/${local.slug}`);
    await submitRating(page, "chicken", { comment });

    await expectPlainThanks(page, local.slug);
    expect(await raffleEntryOf(user.id)).toBeNull();
    await page.goto("/sorteo");
    await expectUnenrolledForm(page);
  });
}

test("2. sin inscripción: calificar tres pollerías seguidas no inscribe ni salta", async ({ page }) => {
  const user = await signedInUser(page);
  await page.goto("/ranking");
  for (const index of [0, 1, 2]) {
    const local = await localOf("chicken", index);
    await softGoto(page, `/calificar/${local.slug}`);
    await submitRating(page, "chicken", { comment: index !== 1 });
    await expectPlainThanks(page, local.slug);
    expect(await raffleEntryOf(user.id)).toBeNull();
  }
  await softGoto(page, "/sorteo");
  await expectUnenrolledForm(page);
});

test("3. visitar /sorteo y escribir sin enviar, y luego calificar, no inscribe", async ({ page }) => {
  const user = await signedInUser(page);
  const local = await localOf("chicken");
  await page.goto("/sorteo");
  await nameField(page).fill("Borrador Sin Enviar");
  await phoneField(page).fill(randomPhone());

  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");

  await expectPlainThanks(page, local.slug);
  expect(await raffleEntryOf(user.id)).toBeNull();
  await softGoto(page, "/sorteo");
  await expectUnenrolledForm(page);
});

test("4. enviar datos inválidos y luego calificar no inscribe", async ({ page }) => {
  const user = await signedInUser(page);
  const local = await localOf("chicken");
  await page.goto("/sorteo");
  await nameField(page).fill("Ana");
  await phoneField(page).fill("123");
  await page.getByRole("button", { name: "Participar en el sorteo" }).click();
  await expect(nameField(page)).toHaveAttribute("aria-invalid", "true");
  expect(await raffleEntryOf(user.id)).toBeNull();

  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");

  await expectPlainThanks(page, local.slug);
  expect(await raffleEntryOf(user.id)).toBeNull();
});

test("4b. el servidor rechaza un celular ya registrado y calificar después no inscribe", async ({ page, browser }) => {
  const phone = randomPhone();
  const otherContext = await browser.newContext();
  await useOwnClientIp(otherContext);
  const otherPage = await otherContext.newPage();
  await signedInUser(otherPage);
  await otherPage.goto("/sorteo");
  await submitRaffleForm(otherPage, { phone });
  await otherContext.close();

  const user = await signedInUser(page);
  const local = await localOf("chicken");
  await page.goto("/sorteo");
  await nameField(page).fill("Prueba Automatica");
  await phoneField(page).fill(phone);
  await page.getByRole("button", { name: "Participar en el sorteo" }).click();
  await expect(page.getByText("Este número ya está registrado en el sorteo.")).toBeVisible({ timeout: 15_000 });
  expect(await raffleEntryOf(user.id)).toBeNull();

  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");

  await expectPlainThanks(page, local.slug);
  expect(await raffleEntryOf(user.id)).toBeNull();
});

test("5. inscrita: tras calificar una pollería sale la barra y salta sola al sorteo", async ({ page }) => {
  const user = await signedInUser(page);
  await joinRaffle(page);
  expect(await raffleEntryOf(user.id)).not.toBeNull();
  const local = await localOf("chicken");
  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");

  await expect(stayButton(page)).toBeVisible();
  await expect(goNowButton(page)).toBeVisible();
  await expect(page).toHaveURL("/sorteo", { timeout: 10_000 });
});

test("5b. inscrita: 'Quedarme aquí' cancela el salto", async ({ page }) => {
  await signedInUser(page);
  await joinRaffle(page);
  const local = await localOf("chicken");
  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");

  await stayButton(page).click();

  await expectNoJump(page, `/calificar/${local.slug}`);
});

for (const category of ["burger", "pizza"] as const) {
  test(`6. inscrita: calificar ${category === "burger" ? "una hamburguesería" : "una pizzería"} no salta`, async ({ page }) => {
    await signedInUser(page);
    await joinRaffle(page);
    const local = await localOf(category);
    await softGoto(page, `/calificar/${local.slug}`);
    await submitRating(page, category);

    await expectPlainThanks(page, local.slug);
  });
}

async function createAccount() {
  const suffix = randomSuffix();
  const email = e2eEmail(suffix);
  const user = await createPasswordUser({ username: e2eUsername(suffix), email });
  return { ...user, email };
}

async function logIn(page: Page, email: string) {
  await page.getByLabel("Correo electrónico", { exact: true }).filter({ visible: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).filter({ visible: true }).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Ingresar", exact: true }).filter({ visible: true }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 15_000 });
}

async function logOut(page: Page) {
  await softGoto(page, "/ranking");
  await page.getByRole("button", { name: /cuenta|Perfil/i }).filter({ visible: true }).first().click();
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/", { timeout: 15_000 });
  await expect.poll(async () => await currentSession(page)).toBeNull();
}

test("7. en la misma pestaña, la cuenta nueva no hereda nada de la inscrita", async ({ page }) => {
  test.setTimeout(120_000);
  const first = await createAccount();
  const second = await createAccount();
  const firstName = "Primera Inscrita";
  const firstPhone = randomPhone();
  const firstLocal = await localOf("chicken", 0);

  await page.goto("/login");
  await logIn(page, first.email);
  await softGoto(page, "/sorteo");
  await submitRaffleForm(page, { fullName: firstName, phone: firstPhone });
  await softGoto(page, `/calificar/${firstLocal.slug}`);
  await submitRating(page, "chicken");
  await expect(page).toHaveURL("/sorteo", { timeout: 10_000 });
  await logOut(page);

  await softGoto(page, "/login");
  await logIn(page, second.email);
  expect((await currentSession(page))?.user?.id).toBe(second.id);

  // La pantalla del sorteo es la de la cuenta nueva: formulario vacío.
  await softGoto(page, "/sorteo");
  await expectUnenrolledForm(page);
  await expect(nameField(page)).toHaveValue("");
  await expect(phoneField(page)).toHaveValue("");

  // La pollería que calificó la anterior le muestra su propio formulario, sin salto.
  await softGoto(page, `/calificar/${firstLocal.slug}`);
  await expect(page.getByRole("button", { name: "Enviar mi calificación" }).filter({ visible: true })).toBeVisible();
  await expect(savedHeading(page)).toHaveCount(0);
  await expectNoJump(page, `/calificar/${firstLocal.slug}`);

  const local = await localOf("chicken", 1);
  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");
  await expectPlainThanks(page, local.slug);

  // Hacia atrás por el historial: en ningún paso aparece la inscripción de la cuenta anterior.
  for (let step = 0; step < 8; step++) {
    await page.goBack();
    await page.waitForTimeout(1500);
    await expect(enrolledHeading(page)).toHaveCount(0);
    await expect(page.getByText(firstName).filter({ visible: true })).toHaveCount(0);
    for (const field of [nameField(page), phoneField(page)]) {
      if ((await field.count()) > 0) await expect(field).toHaveValue("");
    }
    await expect(stayButton(page)).toHaveCount(0);
  }
  expect(await raffleEntryOf(second.id)).toBeNull();
  expect((await raffleEntryOf(first.id))?.phone).toContain(firstPhone);
});

test("7b. un borrador sin enviar no pasa a la cuenta siguiente en la misma pestaña", async ({ page }) => {
  const first = await createAccount();
  const second = await createAccount();

  await page.goto("/login");
  await logIn(page, first.email);
  await softGoto(page, "/sorteo");
  await nameField(page).fill("Dato Privado Ajeno");
  await phoneField(page).fill(randomPhone());
  await logOut(page);

  await softGoto(page, "/login");
  await logIn(page, second.email);
  await softGoto(page, "/sorteo");

  await expectUnenrolledForm(page);
  await expect(nameField(page)).toHaveValue("");
  await expect(phoneField(page)).toHaveValue("");
});

test("8. entrar al ranking con ?from=sorteo sin inscripción no inscribe ni salta", async ({ page }) => {
  const user = await signedInUser(page);
  await page.goto("/ranking?from=sorteo");
  await expect(page.locator("#locales").filter({ visible: true })).toBeVisible();
  await expectNoJump(page, "/ranking");
  await expect(raffleNotice(page)).toHaveCount(0);

  const local = await localOf("chicken");
  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");

  await expectPlainThanks(page, local.slug);
  expect(await raffleEntryOf(user.id)).toBeNull();
});

test("9. ingresar con callbackUrl=/sorteo lleva al formulario, sin inscribir", async ({ page }) => {
  const account = await createAccount();
  await page.goto("/sorteo");
  await expect(page).toHaveURL("/login?callbackUrl=%2Fsorteo");

  await logIn(page, account.email);

  await expect(page).toHaveURL("/sorteo");
  await expectUnenrolledForm(page);
  expect(await raffleEntryOf(account.id)).toBeNull();
});

test("10. tocar el sorteo como visitante, abandonar e ingresar para calificar no inscribe ni salta", async ({ page }) => {
  const account = await createAccount();
  const local = await localOf("chicken");
  await page.goto("/");
  await page.getByRole("link", { name: /^Sorteo/ }).filter({ visible: true }).click();
  await expect(page).toHaveURL("/login?callbackUrl=%2Fsorteo", { timeout: 15_000 });
  await softGoto(page, `/calificar/${local.slug}`).catch(() => undefined);
  await expect(page).toHaveURL(`/login?callbackUrl=${encodeURIComponent(`/calificar/${local.slug}`)}`, { timeout: 15_000 });

  await logIn(page, account.email);
  await expect(page).toHaveURL(`/calificar/${local.slug}`);
  await submitRating(page, "chicken");

  await expectPlainThanks(page, local.slug);
  expect(await raffleEntryOf(account.id)).toBeNull();
});

test("11. calificó sin inscripción, se inscribe después y vuelve atrás: no salta", async ({ page }) => {
  const user = await signedInUser(page);
  const local = await localOf("chicken");
  await page.goto(`/calificar/${local.slug}`);
  await submitRating(page, "chicken");
  await softGoto(page, "/sorteo");
  expect(await raffleEntryOf(user.id)).toBeNull();
  await submitRaffleForm(page);

  await page.goBack();

  await expect(page).toHaveURL(`/calificar/${local.slug}`);
  await expectNoJump(page, `/calificar/${local.slug}`);
});

test("11b. recargar la pollería ya calificada, estando inscrita, no salta", async ({ page }) => {
  await signedInUser(page);
  await joinRaffle(page);
  const local = await localOf("chicken");
  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");

  await page.reload();

  await expect(returnToRaffleLink(page)).toBeVisible();
  await expectNoJump(page, `/calificar/${local.slug}`);
});

async function rateAndAutoReturn(page: Page) {
  await signedInUser(page);
  await joinRaffle(page);
  const local = await localOf("chicken");
  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");
  await expect(page).toHaveURL("/sorteo", { timeout: 10_000 });
  return local;
}

test("12. inscrita: tras el salto automático, 'atrás' se queda en la pantalla anterior", async ({ page }) => {
  const local = await rateAndAutoReturn(page);

  await page.goBack();

  await expect(page).toHaveURL(`/calificar/${local.slug}`);
  await expectNoJump(page, `/calificar/${local.slug}`);
});

test("13. inscrita: tras el salto, volver a entrar a esa pollería desde la app no salta otra vez", async ({ page }) => {
  const local = await rateAndAutoReturn(page);

  await softGoto(page, "/ranking");
  await softGoto(page, `/calificar/${local.slug}`);

  await expectNoJump(page, `/calificar/${local.slug}`);
});

test("14. inscrita: salir de la pantalla antes de 3,5 s cancela el salto", async ({ page }) => {
  await signedInUser(page);
  await joinRaffle(page);
  const local = await localOf("chicken");
  await softGoto(page, `/calificar/${local.slug}`);
  await submitRating(page, "chicken");

  await softGoto(page, "/ranking");

  await expectNoJump(page, "/ranking");
});
