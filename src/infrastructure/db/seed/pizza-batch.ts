import { existsSync } from "node:fs";
import { join } from "node:path";
import { and, eq, or, sql } from "drizzle-orm";
import { createDb, type Db } from "../client.ts";
import { restaurants } from "../schema.ts";
import { checkDbHost } from "../safe-host.ts";
import { assertUniqueBatch, inspectPizzaBatch, isPizzaDevEnvironment, pizzaBatch } from "./pizza-batch-data.ts";

async function readReport(db: Db) {
  return inspectPizzaBatch(pizzaBatch, await db.select().from(restaurants));
}

function validateAssets() {
  assertUniqueBatch(pizzaBatch);
  const missing = pizzaBatch.filter((r) => !existsSync(join(process.cwd(), "public", r.photoUrl)));
  if (missing.length) throw new Error(`Faltan imágenes: ${missing.map((r) => r.slug).join(", ")}`);
  console.log(`Lote validado: ${pizzaBatch.length} pizzerías con foto, enlace y coordenadas.`);
}

async function run() {
  const [mode, target, ...extra] = process.argv.slice(2);
  if (extra.length || (target !== undefined && target !== "--production") || !["validate", "check", "load", "publish"].includes(mode ?? "")) {
    throw new Error("Uso: validate | check | load | publish [--production]");
  }
  validateAssets();
  if (mode === "validate") return;
  const production = target === "--production";
  const productionUrl = process.env.PIZZA_PRODUCTION_DATABASE_URL;
  const productionHost = "ep-jolly-pine-b6tzzfcu-pooler.c-2.sa-east-1.aws.neon.tech";
  if (production && !checkDbHost(productionUrl, productionHost).ok) {
    throw new Error("Abortado: PIZZA_PRODUCTION_DATABASE_URL no coincide con el host de producción confirmado.");
  }
  if (!production && !isPizzaDevEnvironment(process.env)) {
    throw new Error("Abortado antes de conectar: DATABASE_URL debe coincidir con SEED_EXPECTED_DB_HOST y E2E_EXPECTED_DB_HOST de DEV. No se permite producción.");
  }
  console.log(`Destino: ${production ? "PRODUCCIÓN" : "DEV"}.`);
  const db = createDb(production ? productionUrl : undefined);
  const before = await readReport(db);
  console.log("Estado inicial:", JSON.stringify(before));
  if (before.conflicts.length) throw new Error(`Conflictos de identidad o datos: ${before.conflicts.join(", ")}. No se modificó nada.`);
  if (mode === "check") return;

  if (mode === "load") {
    const missing = pizzaBatch.filter((r) => before.missing.includes(r.slug));
    if (missing.length) {
      const added = await db.insert(restaurants).values(missing.map((r) => ({ ...r, status: "hidden" as const })))
        .onConflictDoNothing({ target: restaurants.slug }).returning({ slug: restaurants.slug });
      console.log(`Insertados ocultos: ${added.length}.`);
    }
  } else {
    if (before.missing.length) throw new Error("Primero ejecuta la carga; faltan locales.");
    // Una sola sentencia: solo publica el lote si los 15 mantienen los datos previstos.
    const matches = or(...pizzaBatch.map((r) => and(
      eq(restaurants.slug, r.slug), eq(restaurants.category, r.category), eq(restaurants.name, r.name),
      eq(restaurants.zone, r.zone), eq(restaurants.address, r.address), eq(restaurants.mapsUrl, r.mapsUrl),
      eq(restaurants.photoUrl, r.photoUrl), eq(restaurants.latitude, r.latitude), eq(restaurants.longitude, r.longitude),
    )));
    const result = await db.execute(sql`
      with ready as (
        select ${restaurants.id} from ${restaurants} where ${matches} for update
      )
      update ${restaurants} set status = 'active'
      where ${restaurants.id} in (select id from ready) and ${restaurants.status} = 'hidden'
        and (select count(*) from ready) = ${pizzaBatch.length}
      returning ${restaurants.slug}
    `);
    console.log(`Activados: ${result.rows.length}.`);
  }
  const after = await readReport(db);
  console.log("Estado final:", JSON.stringify(after));
  if (after.conflicts.length || after.missing.length || (mode === "publish" && after.hidden.length)) {
    throw new Error("El lote no quedó completo: revisa el informe antes de continuar.");
  }
}

try {
  await run();
} catch (error) {
  // No se imprime el mensaje del driver: podría contener datos de conexión o parámetros.
  if (error instanceof Error && error.message.startsWith("Failed query:")) {
    console.error("Error de consulta. Revisa el esquema y la conexión DEV.");
  } else {
    console.error(error instanceof Error ? error.message.replace(/postgres(ql)?:\/\/\S+/g, "[url oculta]") : "Error inesperado.");
  }
  process.exitCode = 1;
}
