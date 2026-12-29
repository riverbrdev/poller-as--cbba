// Ejecución común de las cargas controladas: validate | check | load | publish [--production].
import { existsSync } from "node:fs";
import { join } from "node:path";
import { and, eq, isNull, or, sql } from "drizzle-orm";
import { createDb, type Db } from "../client.ts";
import { restaurants } from "../schema.ts";
import { checkDbHost } from "../safe-host.ts";
import { assertUniqueBatch, inspectVenueBatch, isDevEnvironment, type VenueBatchRecord } from "./venue-batch-data.ts";

export type VenueBatchConfig = {
  batch: readonly VenueBatchRecord[];
  /** Nombre en plural para los mensajes. */
  label: string;
  productionUrlVar: string;
};

const PRODUCTION_HOST = "ep-jolly-pine-b6tzzfcu-pooler.c-2.sa-east-1.aws.neon.tech";

/** La fila debe conservar exactamente los datos previstos. Sin foto se compara con IS NULL. */
export function matchesRecord(r: VenueBatchRecord) {
  return and(
    eq(restaurants.slug, r.slug), eq(restaurants.category, r.category), eq(restaurants.name, r.name),
    eq(restaurants.zone, r.zone), eq(restaurants.address, r.address), eq(restaurants.mapsUrl, r.mapsUrl),
    r.photoUrl === null ? isNull(restaurants.photoUrl) : eq(restaurants.photoUrl, r.photoUrl),
    eq(restaurants.latitude, r.latitude), eq(restaurants.longitude, r.longitude),
  );
}

async function readReport(db: Db, batch: readonly VenueBatchRecord[]) {
  return inspectVenueBatch(batch, await db.select().from(restaurants));
}

export function validateAssets({ batch, label }: VenueBatchConfig) {
  assertUniqueBatch(batch);
  const missing = batch.filter((r) => r.photoUrl !== null && !existsSync(join(process.cwd(), "public", r.photoUrl)));
  if (missing.length) throw new Error(`Faltan imágenes: ${missing.map((r) => r.slug).join(", ")}`);
  const withPhoto = batch.filter((r) => r.photoUrl !== null).length;
  console.log(withPhoto === batch.length
    ? `Lote validado: ${batch.length} ${label} con foto, enlace y coordenadas.`
    : `Lote validado: ${batch.length} ${label} con enlace y coordenadas; ${withPhoto} con foto.`);
}

async function run(config: VenueBatchConfig) {
  const { batch, productionUrlVar } = config;
  const [mode, target, ...extra] = process.argv.slice(2);
  if (extra.length || (target !== undefined && target !== "--production") || !["validate", "check", "load", "publish"].includes(mode ?? "")) {
    throw new Error("Uso: validate | check | load | publish [--production]");
  }
  validateAssets(config);
  if (mode === "validate") return;
  const production = target === "--production";
  const productionUrl = process.env[productionUrlVar];
  if (production && !checkDbHost(productionUrl, PRODUCTION_HOST).ok) {
    throw new Error(`Abortado: ${productionUrlVar} no coincide con el host de producción confirmado.`);
  }
  if (!production && !isDevEnvironment(process.env)) {
    throw new Error("Abortado antes de conectar: DATABASE_URL debe coincidir con SEED_EXPECTED_DB_HOST y E2E_EXPECTED_DB_HOST de DEV. No se permite producción.");
  }
  console.log(`Destino: ${production ? "PRODUCCIÓN" : "DEV"}.`);
  const db = createDb(production ? productionUrl : undefined);
  const before = await readReport(db, batch);
  console.log("Estado inicial:", JSON.stringify(before));
  if (before.conflicts.length) throw new Error(`Conflictos de identidad o datos: ${before.conflicts.join(", ")}. No se modificó nada.`);
  if (mode === "check") return;

  if (mode === "load") {
    const missing = batch.filter((r) => before.missing.includes(r.slug));
    if (missing.length) {
      const added = await db.insert(restaurants).values(missing.map((r) => ({ ...r, status: "hidden" as const })))
        .onConflictDoNothing({ target: restaurants.slug }).returning({ slug: restaurants.slug });
      console.log(`Insertados ocultos: ${added.length}.`);
    }
  } else {
    if (before.missing.length) throw new Error("Primero ejecuta la carga; faltan locales.");
    // Una sola sentencia: solo publica el lote si todos mantienen los datos previstos.
    const matches = or(...batch.map(matchesRecord));
    const result = await db.execute(sql`
      with ready as (
        select ${restaurants.id} from ${restaurants} where ${matches} for update
      )
      update ${restaurants} set status = 'active'
      where ${restaurants.id} in (select id from ready) and ${restaurants.status} = 'hidden'
        and (select count(*) from ready) = ${batch.length}
      returning ${restaurants.slug}
    `);
    console.log(`Activados: ${result.rows.length}.`);
  }
  const after = await readReport(db, batch);
  console.log("Estado final:", JSON.stringify(after));
  if (after.conflicts.length || after.missing.length || (mode === "publish" && after.hidden.length)) {
    throw new Error("El lote no quedó completo: revisa el informe antes de continuar.");
  }
}

export async function runVenueBatch(config: VenueBatchConfig) {
  try {
    await run(config);
  } catch (error) {
    // No se imprime el mensaje del driver: podría contener datos de conexión o parámetros.
    if (error instanceof Error && error.message.startsWith("Failed query:")) {
      console.error("Error de consulta. Revisa el esquema y la conexión DEV.");
    } else {
      console.error(error instanceof Error ? error.message.replace(/postgres(ql)?:\/\/\S+/g, "[url oculta]") : "Error inesperado.");
    }
    process.exitCode = 1;
  }
}
