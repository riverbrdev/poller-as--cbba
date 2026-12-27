import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createListMapRestaurants, type MapEntry } from "@/application/restaurant/list-map-restaurants";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { rankingHref, restaurantHref } from "@/components/navigation/routes";
import { MIN_VOTES_FOR_RANKING } from "@/domain/rating/ranking";
import { FOOD_CATEGORIES } from "@/domain/restaurant/category";
import type { Coordinates } from "@/domain/restaurant/location";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleRatingRepository } from "@/infrastructure/db/rating-repository";
import { createDrizzleRestaurantLocationRepository } from "@/infrastructure/db/restaurant-location-repository";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { ratings } from "@/infrastructure/db/schema";
import { createPasswordUser, e2eEmail, e2eUsername, useOwnClientIp } from "./helpers";
import { signedInUser, submitRating } from "./raffle-helpers";

// Spec 004: mapa de locales. Solo la prueba final crea usuarios e2e- y votos (los borra global-setup.ts).
// OpenFreeMap se reemplaza por un estilo mínimo, así las pruebas no dependen de la red.
const db = createDb();
const listMap = createListMapRestaurants({
  restaurants: createDrizzleRestaurantRepository(db),
  ratings: createDrizzleRatingRepository(db),
  locations: createDrizzleRestaurantLocationRepository(db),
});

const TILES_HOST = "https://tiles.openfreemap.org/**";
const STUB_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#f5f5f5" } }],
};
const NEAR_POINT: Coordinates = { latitude: -17.3705, longitude: -66.1612 };
const LA_PAZ: Coordinates = { latitude: -16.4957, longitude: -68.1335 };

let entries: MapEntry[];
test.beforeAll(async () => {
  entries = await listMap();
});

test.beforeEach(async ({ page }) => {
  await page.route(TILES_HOST, (route) =>
    route.request().url().endsWith("/styles/positron") ? route.fulfill({ json: STUB_STYLE }) : route.abort(),
  );
  // Cuenta cada pedido de ubicación que hace la página.
  await page.addInitScript(() => {
    const counter = window as unknown as { geoCalls: number };
    counter.geoCalls = 0;
    for (const method of ["getCurrentPosition", "watchPosition"] as const) {
      const original = navigator.geolocation[method].bind(navigator.geolocation) as (...args: unknown[]) => unknown;
      Object.defineProperty(navigator.geolocation, method, {
        configurable: true,
        value: (...args: unknown[]) => {
          counter.geoCalls += 1;
          return original(...args);
        },
      });
    }
  });
});

const geoCalls = (page: Page) => page.evaluate(() => (window as unknown as { geoCalls: number }).geoCalls);
const markers = (page: Page) => page.locator(".maplibregl-marker button");
const list = (page: Page) => page.locator("#lista");
const filters = (page: Page) => page.getByRole("group", { name: "Filtrar por comida" });
const onlyRanked = (page: Page) => page.getByRole("switch", { name: "Solo en el ranking" });
const nearMe = (page: Page) => page.getByRole("button", { name: "Cerca de mí" });
const sheet = (page: Page) => page.getByRole("dialog");

const placed = () => entries.filter((entry) => entry.location);
const namesOf = (items: readonly MapEntry[]) => items.map((entry) => entry.restaurant.name).sort();
const listedNames = async (page: Page) =>
  (await list(page).locator("li span.font-extrabold.truncate").allTextContents()).sort();
const slugsOf = (items: readonly MapEntry[]) => items.map((entry) => entry.restaurant.slug).sort();
/** Los marcadores encimados se agrupan: cada botón dice en `data-ids` qué locales representa. */
const markedSlugs = async (page: Page) =>
  (await markers(page).evaluateAll((items) => items.flatMap((item) => item.getAttribute("data-ids")!.split(" ")))).sort();
const expectMarked = (page: Page, items: readonly MapEntry[]) =>
  expect.poll(() => markedSlugs(page), { timeout: 20_000 }).toEqual(slugsOf(items.filter((entry) => entry.location)));
/** Marcadores de un solo local (los grupos no tienen `aria-pressed`). */
const singles = (page: Page) => page.locator(".maplibregl-marker button[aria-pressed]");
const panelHandle = (page: Page) => page.getByRole("button", { name: /(Ampliar( más)?|Recoger) la lista/ });
const panelTop = async (page: Page) => (await list(page).boundingBox())!.y;

/** Marcador de un local que no esté tapado por otro, la leyenda, los filtros ni el panel. */
const uncoveredMarker = (page: Page) =>
  singles(page).evaluateAll((items) =>
    items
      .find((item) => {
        const box = item.getBoundingClientRect();
        return item.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
      })
      ?.getAttribute("data-ids"),
  );

async function openMap(page: Page) {
  await page.goto("/mapa");
  await expectMarked(page, entries);
}

async function openSheetFromList(page: Page, name: string) {
  await list(page)
    .getByRole("button")
    .filter({ has: page.getByText(name, { exact: true }) })
    .click();
  await expect(sheet(page).getByRole("heading", { name, exact: true })).toBeVisible();
}

async function locateAt(context: BrowserContext, { latitude, longitude }: Coordinates) {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude, longitude });
}

/** Haversine propio de la prueba: el orden esperado no sale del código que se prueba. */
function meters(a: Coordinates, b: Coordinates) {
  const rad = (value: number) => (value * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}

/** "a 350 m" o "a 1,2 km" a metros. */
function parseDistance(text: string) {
  const [, value, unit] = /a ([\d,]+) (m|km)$/.exec(text.trim()) ?? [];
  if (!value) throw new Error(`Distancia ilegible: ${text}`);
  return Number(value.replace(",", ".")) * (unit === "km" ? 1000 : 1);
}

test.describe("marcadores (US1)", () => {
  test("la pestaña Mapa marca cada local activo con ubicación, suelto o en un grupo", async ({ page }) => {
    await page.goto("/");
    // Con peticiones interceptadas, `next dev` muestra un aviso "Cache disabled" que tapa la pestaña.
    await page.addStyleTag({ content: "nextjs-portal { display: none }" });
    await page.getByRole("navigation", { name: "Secciones de ComiDeli" }).getByRole("link", { name: "Mapa" }).click();
    await expect(page).toHaveURL("/mapa");
    await expectMarked(page, entries);
    expect(await listedNames(page)).toEqual(namesOf(entries));
    await expect(page.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Mapa/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });

  test("controles y marcadores miden al menos 44px", async ({ page }) => {
    await openMap(page);
    const small = await page
      .locator("main button, main a[href='#lista'], .maplibregl-ctrl-group button")
      .evaluateAll((elements) =>
        elements
          .map((element) => {
            const box = element.getBoundingClientRect();
            return { name: element.getAttribute("aria-label") ?? element.textContent, w: box.width, h: box.height };
          })
          .filter((box) => box.w > 0 && (box.w < 44 || box.h < 44)),
      );
    expect(small).toEqual([]);
  });
});

test.describe("filtros (US3)", () => {
  test("cada comida y «Solo en el ranking» filtran marcadores y lista sin recargar", async ({ page }) => {
    await openMap(page);
    await page.evaluate(() => Object.assign(window, { sameDocument: true }));
    await expect(filters(page).getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "true");
    await expect(onlyRanked(page)).toHaveAttribute("aria-checked", "false");

    for (const ranked of [false, true]) {
      if (ranked) await onlyRanked(page).click();
      for (const category of ["all", ...FOOD_CATEGORIES] as const) {
        const name = category === "all" ? "Todos" : CATEGORY_TEXT[category].name;
        await filters(page).getByRole("button", { name }).click();
        const expected = entries.filter(
          (entry) =>
            (category === "all" || entry.restaurant.category === category) &&
            (!ranked || entry.score.status === "ranked"),
        );
        await expectMarked(page, expected);
        // Sin resultados el aviso reemplaza a la lista.
        await expect(list(page).locator("li")).toHaveCount(expected.length);
        expect(await listedNames(page)).toEqual(namesOf(expected));
      }
    }
    expect(await page.evaluate(() => "sameDocument" in window)).toBe(true);
    expect(await geoCalls(page)).toBe(0);
  });

  test("una combinación sin resultados lo dice y deja quitar los filtros", async ({ page }) => {
    const empty = FOOD_CATEGORIES.find(
      (category) => !entries.some((e) => e.restaurant.category === category && e.score.status === "ranked"),
    );
    test.skip(!empty, "Con los datos actuales toda comida tiene algún local en el ranking.");
    await openMap(page);
    await filters(page).getByRole("button", { name: CATEGORY_TEXT[empty!].name }).click();
    await onlyRanked(page).click();

    await expect(page.getByText("Ningún local cumple esos filtros.").filter({ visible: true })).toBeVisible();
    await expect(markers(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Quitar filtros" }).click();
    await expectMarked(page, entries);
    await expect(onlyRanked(page)).toHaveAttribute("aria-checked", "false");
  });
});

/** Compara la ficha con la tarjeta del ranking de su comida y revisa sus enlaces. */
async function checkSheet(page: Page, entry: MapEntry) {
  const { restaurant, score } = entry;
  const { status } = score;

  await page.goto(rankingHref(restaurant.category));
  const card = page
    .locator("#locales article")
    .filter({ visible: true })
    .filter({ has: page.getByRole("heading", { name: restaurant.name, exact: true }) });
  const homeScore = await card.getByTestId("restaurant-score").locator("p.sr-only").textContent();

  await openMap(page);
  await openSheetFromList(page, restaurant.name);
  const dialog = sheet(page);

  if (status === "unrated") {
    await expect(dialog.getByText("Sin calificaciones todavía")).toBeVisible();
    await expect(dialog.getByTestId("restaurant-score")).toHaveCount(0);
  } else {
    await expect(dialog.getByTestId("restaurant-score").locator("p.sr-only")).toHaveText(homeScore ?? "");
  }
  if (status === "ranked") {
    await expect(dialog.getByText(`Puesto #${score.position} en`)).toBeVisible();
  }
  if (status === "voting") {
    await expect(dialog.getByText(/^Faltan? \d+ calificaci(ón|ones) para entrar al ranking$/)).toBeVisible();
  }

  await expect(dialog.getByRole("link", { name: `Calificar ${restaurant.name}` })).toHaveAttribute(
    "href",
    `/calificar/${restaurant.slug}`,
  );
  await expect(dialog.getByRole("link", { name: `Ver ${restaurant.name}` })).toHaveAttribute(
    "href",
    restaurantHref(restaurant),
  );
  const directions = dialog.getByRole("link", { name: "Cómo llegar" });
  await expect(directions).toHaveAttribute(
    "href",
    restaurant.mapsUrl ??
      `https://www.google.com/maps/dir/?api=1&destination=${entry.location!.latitude},${entry.location!.longitude}`,
  );
  await expect(directions).toHaveAttribute("target", "_blank");

  await dialog.getByRole("button", { name: "Cerrar ficha" }).click();
  await expect(dialog).toHaveCount(0);
}

test.describe("ficha (US2)", () => {
  for (const status of ["voting", "unrated"] as const) {
    test(`local ${status}: nota como en la portada y enlaces correctos`, async ({ page }) => {
      const entry = placed().find((item) => item.score.status === status);
      test.skip(!entry, `La base no tiene ningún local ${status}.`);
      await checkSheet(page, entry!);
    });
  }

  test("con teclado: Enter en un marcador abre la ficha, Escape la cierra y Ver lleva al perfil", async ({ page }) => {
    await openMap(page);
    const slug = await singles(page).first().getAttribute("data-ids");
    const { restaurant } = placed().find((entry) => entry.restaurant.slug === slug)!;
    const marker = page.locator(`.maplibregl-marker button[data-ids="${slug}"]`);
    await marker.focus();
    await page.keyboard.press("Enter");
    await expect(sheet(page).getByRole("heading", { name: restaurant.name })).toBeVisible();
    await expect(marker).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
    await expect(marker).toBeFocused();

    await page.keyboard.press("Enter");
    await sheet(page).getByRole("link", { name: `Ver ${restaurant.name}` }).click();
    await expect(page).toHaveURL(restaurantHref(restaurant));
  });

  test("tocar con el dedo un marcador abre su ficha", async ({ page }) => {
    await openMap(page);
    const slug = await uncoveredMarker(page);
    expect(slug).toBeTruthy();
    await page.locator(`.maplibregl-marker button[data-ids="${slug}"]`).tap();
    await expect(sheet(page)).toBeVisible();
  });
});

test.describe("panel de la lista en celular", () => {
  test("cambia de altura sin desplazar la página y deja los créditos a la vista", async ({ page }) => {
    await openMap(page);
    const low = await panelTop(page);
    await panelHandle(page).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => panelTop(page)).toBeLessThan(low - 50);
    await expect(page.getByRole("link", { name: "OpenStreetMap" })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => panelTop(page)).toBeCloseTo(low, 0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("arrastrar el asa hacia arriba lo agranda", async ({ page }) => {
    await openMap(page);
    const low = await panelTop(page);
    const box = (await panelHandle(page).boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y - 160, { steps: 8 });
    await page.mouse.up();
    await expect.poll(() => panelTop(page)).toBeLessThan(low - 100);
  });

  test("la ficha reemplaza a la lista y al cerrarla vuelve donde estaba", async ({ page }) => {
    await openMap(page);
    await panelHandle(page).click();
    const row = list(page).getByRole("button").nth(5);
    await row.scrollIntoViewIfNeeded();
    const scrolled = await list(page).evaluate((element) => element.scrollTop);
    await row.click();
    await expect(sheet(page)).toBeInViewport();
    await expect(list(page)).toBeHidden();
    await sheet(page).getByRole("button", { name: "Cerrar ficha" }).click();
    await expect(row).toBeFocused();
    expect(await list(page).evaluate((element) => element.scrollTop)).toBe(scrolled);
  });
});

test.describe("celular sin resultados", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test("el aviso y «Quitar filtros» se tocan aunque el panel esté alto", async ({ page }) => {
    const empty = FOOD_CATEGORIES.find(
      (category) => !entries.some((e) => e.restaurant.category === category && e.score.status === "ranked"),
    );
    test.skip(!empty, "Con los datos actuales toda comida tiene algún local en el ranking.");
    await openMap(page);
    await filters(page).getByRole("button", { name: CATEGORY_TEXT[empty!].name, exact: true }).click();
    await onlyRanked(page).click();
    await expect(page.getByText("Ningún local cumple esos filtros.").filter({ visible: true })).toBeVisible();

    // Con el panel en su altura máxima el aviso tiene que quedar encima del panel.
    await panelHandle(page).focus();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("button", { name: "Recoger la lista" })).toBeVisible();
    await page.getByRole("button", { name: "Quitar filtros" }).click();
    await expectMarked(page, entries);
    await expect(onlyRanked(page)).toHaveAttribute("aria-checked", "false");
  });

  test("arrastrar el panel hacia abajo no lo baja de medio y el aviso sigue visible", async ({ page }) => {
    const empty = FOOD_CATEGORIES.find(
      (category) => !entries.some((e) => e.restaurant.category === category && e.score.status === "ranked"),
    );
    test.skip(!empty, "Con los datos actuales toda comida tiene algún local en el ranking.");
    await openMap(page);
    await filters(page).getByRole("button", { name: CATEGORY_TEXT[empty!].name, exact: true }).click();
    await onlyRanked(page).click();
    await expect(page.getByText("Ningún local cumple esos filtros.").filter({ visible: true })).toBeVisible();

    // Sin resultados el panel empieza en medio: ese es el mínimo.
    const mid = await panelTop(page);
    const box = (await panelHandle(page).boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + 320, { steps: 8 });
    await page.mouse.up();
    // Espera a que termine la transición de altura (200 ms) antes de medir.
    await page.waitForTimeout(400);
    expect(await panelTop(page)).toBeLessThanOrEqual(mid + 1);
    await expect(page.getByRole("button", { name: "Quitar filtros" }).filter({ visible: true })).toBeInViewport();

    // El teclado respeta el mismo mínimo.
    await panelHandle(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(400);
    expect(await panelTop(page)).toBeLessThanOrEqual(mid + 1);
  });
});

test.describe("alto del mapa en celular", () => {
  const mapBox = async (page: Page) => (await page.locator(".maplibregl-map").boundingBox())!;
  const tabsTop = async (page: Page) =>
    (await page.getByRole("navigation", { name: "Secciones de ComiDeli" }).boundingBox())!.y;

  test("llena el alto entre el header y las pestañas, y «Cerca de mí» no lo achica", async ({ page, context }) => {
    await locateAt(context, NEAR_POINT);
    await openMap(page);
    const before = await mapBox(page);
    const header = (await page.getByRole("banner").boundingBox())!;
    expect(Math.abs(before.y - (header.y + header.height))).toBeLessThanOrEqual(2);
    expect(Math.abs(before.y + before.height - (await tabsTop(page)))).toBeLessThanOrEqual(2);

    await nearMe(page).click();
    await expect(page.getByRole("img", { name: "Tu ubicación" })).toBeAttached();
    expect(await mapBox(page)).toEqual(before);
  });

  test("en horizontal el mapa y la lista se ven sin desplazar la página", async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 375 });
    await openMap(page);
    const map = await mapBox(page);
    const bottom = await tabsTop(page);
    expect(map.y + map.height).toBeLessThanOrEqual(bottom + 1);

    const rows = list(page).locator("li");
    expect((await rows.first().boundingBox())!.y).toBeLessThan(bottom - 44);
    // La lista va al costado del mapa, no debajo.
    expect((await rows.first().boundingBox())!.x).toBeLessThan(map.x);
    await expect(nearMe(page)).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
});

test.describe("grupos", () => {
  test("tocar un grupo acerca el mapa; los que no se separan se eligen de una lista", async ({ page }) => {
    await openMap(page);
    const pairs = placed().flatMap((a, index) =>
      placed()
        .slice(index + 1)
        .map((b) => ({ a, b, distance: meters(a.location!, b.location!) })),
    );
    const closest = pairs.sort((x, y) => x.distance - y.distance)[0];
    test.skip(!closest || closest.distance > 10, "Con los datos actuales no hay dos locales pegados.");
    const group = page.locator(`.maplibregl-marker button[data-ids~="${closest!.a.restaurant.slug}"]`);
    await expect(group).toHaveAccessibleName(/\d+ locales en esta zona/);

    // Cada toque acerca, hasta que solo queda elegir de la lista.
    for (let tap = 0; tap < 6 && (await sheet(page).count()) === 0; tap += 1) {
      await group.evaluate((button: HTMLButtonElement) => button.click());
      await page.waitForTimeout(1_000);
    }
    await sheet(page)
      .getByRole("button")
      .filter({ has: page.getByText(closest!.b.restaurant.name, { exact: true }) })
      .click();
    await expect(sheet(page).getByRole("heading", { name: closest!.b.restaurant.name })).toBeVisible();
  });
});

test.describe("Cerca de mí (US4)", () => {
  test("no pide la ubicación hasta tocar el botón", async ({ page, context }) => {
    await locateAt(context, NEAR_POINT);
    await openMap(page);
    await filters(page).getByRole("button", { name: "Pizzas" }).click();
    await openSheetFromList(page, placed().find((e) => e.restaurant.category === "pizza")!.restaurant.name);
    expect(await geoCalls(page)).toBe(0);
    await expect(page.getByRole("img", { name: "Tu ubicación" })).toHaveCount(0);

    await nearMe(page).click();
    await expect(page.getByRole("img", { name: "Tu ubicación" })).toBeAttached();
    expect(await geoCalls(page)).toBe(1);
  });

  test("ordena por distancia, respeta el filtro y abre la ficha desde una fila", async ({ page, context }) => {
    await locateAt(context, NEAR_POINT);
    await openMap(page);
    const sent: string[] = [];
    page.on("request", (request) => sent.push(`${request.url()} ${request.postData() ?? ""}`));
    await nearMe(page).click();
    await expect(list(page).getByRole("heading", { name: "Del más cercano al más lejano" })).toBeVisible();

    const expectList = async (items: MapEntry[]) => {
      const expected = items
        .filter((entry) => entry.location)
        .map((entry) => ({ name: entry.restaurant.name, distance: meters(NEAR_POINT, entry.location!) }))
        .sort((a, b) => a.distance - b.distance || a.name.localeCompare(b.name, "es"));
      const rows = list(page).locator("li");
      await expect(rows).toHaveCount(items.length);
      await expect(rows.locator("span.truncate.font-extrabold")).toHaveText(
        [...expected.map((e) => e.name), ...items.filter((e) => !e.location).map((e) => e.restaurant.name)],
      );
      const distances = await rows.locator("span.tabular-nums").allTextContents();
      for (const [index, text] of distances.entries()) {
        // La pantalla redondea: a 10 m, a 100 m (km con un decimal) o a 1 km.
        const real = expected[index]!.distance;
        const tolerance = real < 1000 ? 5 : real < 10_000 ? 51 : 501;
        expect(Math.abs(parseDistance(text) - real)).toBeLessThanOrEqual(tolerance);
      }
    };
    await expectList(entries);
    await filters(page).getByRole("button", { name: "Hamburguesas" }).click();
    await expectList(entries.filter((entry) => entry.restaurant.category === "burger"));

    const firstName = (await list(page).locator("li span.truncate.font-extrabold").first().textContent())!;
    await openSheetFromList(page, firstName);
    await expect(sheet(page).getByText(/· a [\d,]+ (m|km)/)).toBeVisible();
    await expect(sheet(page)).toBeInViewport();

    // La ubicación no sale del dispositivo: ni en peticiones, URL, almacenamiento ni cookies.
    const stored = await page.evaluate(() =>
      JSON.stringify([location.href, { ...localStorage }, { ...sessionStorage }, document.cookie]),
    );
    for (const secret of [String(NEAR_POINT.latitude), String(NEAR_POINT.longitude)]) {
      expect(stored).not.toContain(secret);
      expect(sent.filter((request) => request.includes(secret))).toEqual([]);
    }
  });

  test("lejos de Cochabamba avisa y deja volver a la ciudad", async ({ page, context }) => {
    await locateAt(context, LA_PAZ);
    await openMap(page);
    await nearMe(page).click();
    await expect(page.getByText("Estás fuera de Cochabamba.", { exact: false })).toBeVisible();
    await expect(list(page).locator("li span.tabular-nums").first()).toHaveText(/a \d+ km/);
    await page.getByRole("button", { name: "Volver a Cochabamba" }).click();
    await expect(markers(page).first()).toBeInViewport();
    await expectMarked(page, entries);
  });

  test("con el permiso denegado lo explica y el mapa sigue funcionando", async ({ page }) => {
    // Sin grantPermissions, Chromium responde que el permiso está denegado.
    await openMap(page);
    await nearMe(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "No diste permiso de ubicación." })).toBeVisible();
    await expect(nearMe(page)).toBeEnabled();
    await expect(list(page).getByRole("heading", { name: "Todos los locales" })).toBeVisible();
    await filters(page).getByRole("button", { name: "Pizzas" }).click();
    await expectMarked(page, entries.filter((e) => e.restaurant.category === "pizza"));
  });

  test("sin señal de ubicación lo explica", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator.geolocation, "getCurrentPosition", {
        value: (_ok: PositionCallback, fail: PositionErrorCallback) =>
          fail({ code: 2, PERMISSION_DENIED: 1 } as GeolocationPositionError),
      });
    });
    await openMap(page);
    await nearMe(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "No pudimos saber dónde estás." })).toBeVisible();
  });
});

test.describe("Cerca de mí con la respuesta tardía", () => {
  // La respuesta de ubicación la manda la prueba: así puede cambiar un filtro o abrir una ficha mientras se busca.
  async function holdLocation(page: Page) {
    await page.addInitScript(() => {
      Object.defineProperty(navigator.geolocation, "getCurrentPosition", {
        configurable: true,
        value: (ok: PositionCallback) => {
          (window as unknown as { answerLocation?: PositionCallback }).answerLocation = ok;
        },
      });
    });
  }

  async function answerLocation(page: Page, { latitude, longitude }: Coordinates) {
    await page.evaluate(
      ({ latitude, longitude }) => {
        const answer = (window as unknown as { answerLocation?: PositionCallback }).answerLocation;
        answer?.({
          coords: { latitude, longitude, accuracy: 5 } as GeolocationCoordinates,
          timestamp: Date.now(),
        } as GeolocationPosition);
      },
      { latitude, longitude },
    );
  }

  test("los cercanos se calculan con la comida que está puesta cuando llega la ubicación", async ({ page }) => {
    const category = FOOD_CATEGORIES.find((item) => placed().filter((entry) => entry.restaurant.category === item).length >= 3);
    test.skip(!category, "Hacen falta tres locales con ubicación de una misma comida.");
    await holdLocation(page);
    await openMap(page);
    await nearMe(page).click();
    await filters(page).getByRole("button", { name: CATEGORY_TEXT[category!].name, exact: true }).click();
    await answerLocation(page, NEAR_POINT);

    const nearest = placed()
      .filter((entry) => entry.restaurant.category === category)
      .sort((a, b) => meters(NEAR_POINT, a.location!) - meters(NEAR_POINT, b.location!))
      .slice(0, 3);
    // Cada marcador de los tres más cercanos de esa comida queda en la vista (aunque esté agrupado).
    for (const { restaurant } of nearest) {
      await expect(page.locator(`.maplibregl-marker button[data-ids~="${restaurant.slug}"]`).first()).toBeInViewport();
    }
  });

  test("la ficha abierta sigue abierta cuando llega la ubicación", async ({ page }) => {
    await holdLocation(page);
    await openMap(page);
    const { name } = placed()[0]!.restaurant;
    await openSheetFromList(page, name);
    await nearMe(page).click();
    await answerLocation(page, NEAR_POINT);
    await expect(page.getByRole("img", { name: "Tu ubicación" })).toBeAttached();
    await expect(sheet(page).getByRole("heading", { name, exact: true })).toBeVisible();
  });
});

test.describe("el mapa no carga (FR-012)", () => {
  const failure = (page: Page) => page.getByRole("alert").filter({ hasText: "No pudimos cargar el mapa." });

  test("estilo bloqueado: aviso, lista con enlaces, filtros y reintento", async ({ page }) => {
    await page.route(TILES_HOST, (route) => route.abort());
    await page.goto("/mapa");
    await expect(failure(page)).toBeVisible({ timeout: 20_000 });
    await expect(list(page).getByRole("link")).toHaveCount(entries.length);
    for (const { restaurant } of entries) {
      await expect(list(page).locator(`a[href="${restaurantHref(restaurant)}"]`)).toHaveCount(1);
    }
    await filters(page).getByRole("button", { name: "Pizzas" }).click();
    await expect(list(page).getByRole("link")).toHaveCount(
      entries.filter((e) => e.restaurant.category === "pizza").length,
    );

    await page.route(TILES_HOST, (route) => route.fulfill({ json: STUB_STYLE }));
    await page.getByRole("button", { name: "Cargar el mapa otra vez" }).click();
    await expectMarked(page, entries.filter((e) => e.restaurant.category === "pizza"));
    await expect(failure(page)).toHaveCount(0);
  });

  test("teselas bloqueadas (el estilo sí llega): aviso y lista", async ({ page }) => {
    await page.route(TILES_HOST, (route) =>
      route.request().url().endsWith("/styles/positron")
        ? route.fulfill({
            json: {
              version: 8,
              sources: { base: { type: "vector", tiles: ["https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf"] } },
              layers: [
                ...STUB_STYLE.layers,
                { id: "water", type: "fill", source: "base", "source-layer": "water" },
              ],
            },
          })
        : route.abort(),
    );
    await page.goto("/mapa");
    await expect(list(page).locator("li")).toHaveCount(entries.length);
    await expect(failure(page)).toBeVisible({ timeout: 20_000 });
  });
});

test.describe("revisión de accesibilidad y estado", () => {
  test("un filtro que saca al local elegido cierra la ficha y no la reabre; el apilado se conserva", async ({ page }) => {
    await openMap(page);
    const chicken = placed().find((entry) => entry.restaurant.category === "chicken")!;
    await openSheetFromList(page, chicken.restaurant.name);

    await filters(page).getByRole("button", { name: "Pizzas" }).click();
    await filters(page).getByRole("button", { name: "Todos" }).click();
    await expectMarked(page, entries);
    await expect(sheet(page)).toHaveCount(0);

    // Los marcadores que volvieron con el filtro siguen debajo de los que tienen nota.
    const stack = await page.locator(".maplibregl-marker:has(button[aria-pressed])").evaluateAll((items) =>
      items.map((item) => ({
        rated: / nota /.test(item.querySelector("button")!.getAttribute("aria-label")!),
        z: Number((item as HTMLElement).style.zIndex),
      })),
    );
    const top = Math.max(...stack.filter((pin) => !pin.rated).map((pin) => pin.z));
    for (const pin of stack.filter((pin) => pin.rated)) expect(pin.z).toBeGreaterThan(top);
    await expect(page.locator('.maplibregl-marker[aria-label="Map marker"]')).toHaveCount(0);
  });

  test("«Cerca de mí» conserva el foco mientras busca", async ({ page }) => {
    // defineProperty: la asignación directa falla porque beforeEach ya dejó la propiedad de solo lectura.
    await page.addInitScript(() => {
      Object.defineProperty(navigator.geolocation, "getCurrentPosition", { configurable: true, value: () => {} });
    });
    await openMap(page);
    await nearMe(page).focus();
    await page.keyboard.press("Enter");

    const searching = page.getByRole("button", { name: "Buscándote…" });
    await expect(searching).toHaveAttribute("aria-disabled", "true");
    await expect(searching).toBeFocused();
  });
});

// Va al final: deja un local en el ranking hasta que la limpieza global borra los usuarios e2e-.
test.describe("local en el ranking (US2 y US3)", () => {
  test("con la décima calificación muestra puesto, nota como en la portada y entra al filtro", async ({ page, browser }) => {
    test.setTimeout(90_000);
    const target = placed()
      .filter((entry) => entry.restaurant.category === "pizza" && entry.score.status !== "ranked")
      .at(-1)!;
    const { restaurant } = target;

    // Los votos previos van directo a la base; el último se envía por la pantalla, que refresca la caché.
    for (let count = target.score.voteCount; count < MIN_VOTES_FOR_RANKING - 1; count += 1) {
      const user = await createPasswordUser({ username: e2eUsername(), email: e2eEmail() });
      await db.insert(ratings).values({
        userId: user.id,
        restaurantId: restaurant.id,
        flavorScore: 8,
        portionScore: 8,
        serviceScore: 8,
        placeScore: 8,
      });
    }
    const voter = await browser.newContext();
    await useOwnClientIp(voter);
    const voterPage = await voter.newPage();
    await signedInUser(voterPage);
    await voterPage.goto(`/calificar/${restaurant.slug}`);
    await submitRating(voterPage, restaurant.category, { comment: false });
    await voter.close();

    entries = await listMap();
    const ranked = entries.find((entry) => entry.restaurant.id === restaurant.id)!;
    expect(ranked.score.status).toBe("ranked");
    await checkSheet(page, ranked);

    await onlyRanked(page).click();
    const inRanking = entries.filter((entry) => entry.score.status === "ranked");
    await expectMarked(page, inRanking);
    expect(await listedNames(page)).toEqual(namesOf(inRanking));
  });
});
