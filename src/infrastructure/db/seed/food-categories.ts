// Carga y publicación de los locales de hamburguesas y pizzas (spec 006).
//   pnpm db:seed:food:check       solo lectura
//   pnpm db:seed:food:load        inserta ocultos y completa fotos vacías; repetirlo no duplica
//   pnpm db:seed:food:publish     pasa a activos los 13, todos o ninguno
//   pnpm db:seed:food:unpublish   vuelta atrás: los vuelve a ocultar
//   pnpm db:seed:food:map-links   actualiza solo los enlaces de las hamburgueserías
// Exige SEED_EXPECTED_DB_HOST (host exacto de DATABASE_URL). No acepta URLs por argumento.
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { createDb } from "../client.ts";
import { checkDbHost } from "../safe-host.ts";
import { restaurants } from "../schema.ts";
import { foodRestaurants, inspectCatalog, publishBlockers } from "./food-categories-data.ts";

const USAGE = "Uso: check | load | publish | unpublish | map-links";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

// Guarda obligatoria, antes de abrir cualquier conexión.
const hostCheck = checkDbHost(process.env.DATABASE_URL, process.env.SEED_EXPECTED_DB_HOST);
if (!hostCheck.ok) {
  if (hostCheck.reason === "missing_expected") fail("Abortado: falta SEED_EXPECTED_DB_HOST (host de la base de destino).");
  if (hostCheck.reason === "mismatch") fail("Abortado: host no coincide con el esperado.");
  fail("Abortado: DATABASE_URL falta o no es válida, no se puede verificar su host.");
}

const [mode, ...extra] = process.argv.slice(2);
const db = createDb();
const slugs = foodRestaurants.map((r) => r.slug);
/** Solo los locales de la lista: cada slug con su categoría. */
const isListed = or(
  ...foodRestaurants.map((r) => and(eq(restaurants.slug, r.slug), eq(restaurants.category, r.category))),
);

async function readReport() {
  const rows = await db
    .select({
      slug: restaurants.slug,
      name: restaurants.name,
      category: restaurants.category,
      status: restaurants.status,
      zone: restaurants.zone,
      address: restaurants.address,
      mapsUrl: restaurants.mapsUrl,
      photoUrl: restaurants.photoUrl,
    })
    .from(restaurants)
    .where(inArray(restaurants.slug, slugs));
  return inspectCatalog(foodRestaurants, rows);
}

async function check() {
  const report = await readReport();
  const list = (items: string[]) => (items.length ? `${items.length} (${items.join(", ")})` : "0");
  console.log(`Locales de la lista: ${foodRestaurants.length}`);
  console.log(`Ocultos: ${list(report.hidden)}`);
  console.log(`Activos: ${list(report.active)}`);
  console.log(`Faltantes: ${list(report.missing)}`);
  console.log(`Slugs en conflicto: ${list(report.conflicts)}`);
  console.log(`Con datos incompletos: ${list(report.incomplete)}`);
  console.log(`Sin foto: ${list(report.withoutPhoto)}`);
}

async function load() {
  const before = await readReport();
  if (before.conflicts.length > 0) {
    fail(`Abortado sin cambios: slugs ocupados por otro local: ${before.conflicts.join(", ")}.`);
  }
  // Un solo INSERT. Nunca cambia status ni categoría; solo corrige datos de filas aún ocultas.
  const written = await db
    .insert(restaurants)
    .values(foodRestaurants.map((r) => ({ ...r, status: "hidden" as const })))
    .onConflictDoUpdate({
      target: restaurants.slug,
      set: {
        name: sql`excluded.name`,
        zone: sql`excluded.zone`,
        address: sql`excluded.address`,
        mapsUrl: sql`excluded.maps_url`,
      },
      setWhere: sql`${restaurants.status} = 'hidden' and ${restaurants.category} = excluded.category`,
    })
    .returning({ slug: restaurants.slug });

  const photos = await fillPhotos(before.withoutPhoto);

  const inserted = written.filter((row) => before.missing.includes(row.slug)).length;
  console.log(
    `Carga: ${inserted} nuevos (ocultos), ${written.length - inserted} actualizados, ` +
      `${foodRestaurants.length - written.length} sin tocar. Fotos completadas: ${photos}.`,
  );
}

/** Pone la foto a los ya cargados que no tienen, activos u ocultos. No toca ningún otro campo. */
async function fillPhotos(withoutPhoto: string[]) {
  let filled = 0;
  for (const { slug, category, photoUrl } of foodRestaurants.filter((r) => withoutPhoto.includes(r.slug))) {
    const rows = await db
      .update(restaurants)
      .set({ photoUrl })
      .where(
        and(
          eq(restaurants.slug, slug),
          eq(restaurants.category, category),
          sql`btrim(coalesce(${restaurants.photoUrl}, '')) = ''`,
        ),
      )
      .returning({ slug: restaurants.slug });
    filled += rows.length;
  }
  return filled;
}

async function publish() {
  const blockers = publishBlockers(await readReport());
  if (blockers.length > 0) fail(`No se publicó nada.\n- ${blockers.join("\n- ")}`);

  // Un solo UPDATE: bloquea las filas listas y solo cambia si están todas (todos o ninguno).
  const result = await db.execute(sql`
    with ready as (
      select ${restaurants.id} from ${restaurants}
      where (${isListed})
        and ${restaurants.status} = 'hidden'
        and btrim(${restaurants.name}) <> ''
        and btrim(${restaurants.zone}) <> ''
        and btrim(${restaurants.address}) <> ''
        and btrim(coalesce(${restaurants.mapsUrl}, '')) <> ''
      for update
    )
    update ${restaurants} set status = 'active'
    where ${restaurants.id} in (select id from ready)
      and (select count(*) from ready) = ${foodRestaurants.length}
    returning ${restaurants.slug}
  `);
  if (result.rows.length !== foodRestaurants.length) fail("No se publicó nada: los datos cambiaron. Corre check.");
  console.log(`Publicados: ${result.rows.length} locales.`);
}

async function unpublish() {
  const hidden = await db
    .update(restaurants)
    .set({ status: "hidden" })
    .where(and(isListed, eq(restaurants.status, "active")))
    .returning({ slug: restaurants.slug });
  console.log(`Ocultados: ${hidden.length} locales.`);
}

/** Actualiza los enlaces de hamburgueserías ya cargadas, sin tocar sus demás datos. */
async function updateBurgerMapLinks() {
  const burgers = foodRestaurants.filter((r) => r.category === "burger");
  const links = sql.join(burgers.map(({ slug, mapsUrl }) => sql`(${slug}::text, ${mapsUrl}::text)`), sql`, `);
  const result = await db.execute(sql`
    with links(slug, maps_url) as (values ${links}),
    ready as (
      select ${restaurants.id}, links.maps_url from ${restaurants}
      join links on ${restaurants.slug} = links.slug
      where ${restaurants.category} = 'burger'
      for update of ${restaurants}
    )
    update ${restaurants} set maps_url = ready.maps_url
    from ready
    where ${restaurants.id} = ready.id
      and (select count(*) from ready) = ${burgers.length}
    returning ${restaurants.slug}
  `);
  if (result.rows.length !== burgers.length) fail("No se actualizó ningún enlace: faltan hamburgueserías o su categoría no coincide.");
  console.log(`Enlaces de Google Maps guardados: ${result.rows.length}.`);
}

const commands: Record<string, () => Promise<void>> = { check, load, publish, unpublish, "map-links": updateBurgerMapLinks };
const command = mode !== undefined && Object.hasOwn(commands, mode) ? commands[mode] : undefined;
if (!command || extra.length > 0) fail(USAGE);

try {
  await command();
} catch (error) {
  // El mensaje del driver podría traer la cadena de conexión: se oculta antes de imprimir.
  const message = error instanceof Error ? error.message : String(error);
  fail(`Error al acceder a la base: ${message.replace(/postgres(ql)?:\/\/\S+/g, "[url oculta]")}`);
}
