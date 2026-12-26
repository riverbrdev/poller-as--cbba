// Carga de la ubicación de los locales (spec 004).
//   pnpm db:seed:locations:check   solo lectura
//   pnpm db:seed:locations:load    completa solo las filas sin ubicación; repetirlo no cambia nada
// Exige SEED_EXPECTED_DB_HOST (host exacto de DATABASE_URL). No acepta URLs por argumento.
import { and, eq, isNull } from "drizzle-orm";
import { createDb } from "../client.ts";
import { checkDbHost } from "../safe-host.ts";
import { restaurants } from "../schema.ts";
import { inspectLocations } from "./inspect-locations.ts";
import { restaurantLocations } from "./restaurant-locations.ts";

const USAGE = "Uso: check | load";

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

async function readReport() {
  const rows = await db
    .select({
      slug: restaurants.slug,
      status: restaurants.status,
      latitude: restaurants.latitude,
      longitude: restaurants.longitude,
    })
    .from(restaurants);
  return inspectLocations(restaurantLocations, rows);
}

async function check() {
  const report = await readReport();
  const list = (items: string[]) => (items.length ? `${items.length} (${items.join(", ")})` : "0");
  console.log(`Ubicaciones en la lista: ${Object.keys(restaurantLocations).length}`);
  console.log(`Por cargar: ${list(report.pending)}`);
  console.log(`Faltan en la base: ${list(report.missing)}`);
  console.log(`Activos sin coordenadas: ${list(report.activeWithoutLocation)}`);
}

async function load() {
  const { pending, missing } = await readReport();
  let filled = 0;
  for (const [slug, location] of Object.entries(restaurantLocations)) {
    if (!pending.includes(slug)) continue;
    // La condición se repite en el UPDATE: nunca pisa una ubicación guardada entre tanto.
    const rows = await db
      .update(restaurants)
      .set(location)
      .where(and(eq(restaurants.slug, slug), isNull(restaurants.latitude), isNull(restaurants.longitude)))
      .returning({ slug: restaurants.slug });
    filled += rows.length;
  }
  console.log(`Carga: ${filled} ubicaciones completadas. Faltan en la base: ${missing.length}.`);
}

const commands: Record<string, () => Promise<void>> = { check, load };
const command = mode !== undefined && Object.hasOwn(commands, mode) ? commands[mode] : undefined;
if (!command || extra.length > 0) fail(USAGE);

try {
  await command();
} catch (error) {
  // El mensaje del driver podría traer la cadena de conexión: se oculta antes de imprimir.
  const message = error instanceof Error ? error.message : String(error);
  fail(`Error al acceder a la base: ${message.replace(/postgres(ql)?:\/\/\S+/g, "[url oculta]")}`);
}
