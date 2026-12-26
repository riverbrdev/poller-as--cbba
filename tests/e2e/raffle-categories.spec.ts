import { expect, test, type Page } from "@playwright/test";
import { isRaffleOpen } from "@/domain/raffle/window";
import { useOwnClientIp } from "./helpers";
import { joinRaffle, rateWithComment, signedInUser } from "./raffle-helpers";

// Spec 006, FR-013: al sorteo solo entran las calificaciones de pollerías.
// Las participaciones se borran en cascada con los usuarios e2e- (global-setup.ts).
const CONFIRMED = "¡Participación confirmada!";
const PENDING = "Casi listo: falta confirmar tu participación";

test.skip(!isRaffleOpen(new Date()), "El sorteo ya cerró: no se puede inscribir a nadie.");

test.beforeEach(async ({ context }) => {
  await useOwnClientIp(context);
});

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

test("a 360px /sorteo tiene arriba el botón para volver al ranking", async ({ page }) => {
  await signedInUser(page);
  await page.goto("/sorteo");
  const back = page.getByRole("main").getByRole("link", { name: "Volver al ranking" });

  await expect(back).toBeInViewport();
  const box = await back.boundingBox();
  const title = await page.getByRole("heading", { level: 1 }).boundingBox();
  if (!box || !title) throw new Error("Sin caja");
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.y + box.height).toBeLessThanOrEqual(title.y);

  await back.click();
  await expect(page).toHaveURL("/ranking");
});
