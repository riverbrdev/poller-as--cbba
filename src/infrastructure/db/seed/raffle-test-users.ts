// Usuarios de prueba para el sorteo. SOLO para la rama dev de Neon, nunca producción.
//   pnpm db:seed:raffle-test            crea 150 usuarios (create [N], N entre 1 y 500)
//   pnpm db:seed:raffle-test:cleanup    muestra qué borraría; con --yes borra de verdad
// Exige SEED_EXPECTED_DB_HOST (host exacto de DATABASE_URL). No acepta URLs por argumento.
import { and, asc, eq, inArray, like, sql } from "drizzle-orm";
import { createDb } from "../client.ts";
import { checkDbHost } from "../safe-host.ts";
import { raffleEntries, raffleWinners, ratings, restaurants, users } from "../schema.ts";
import {
  TEST_EMAIL_LIKE,
  TEST_EMAIL_REGEX_SOURCE,
  TEST_PASSWORD_HASH,
  commentFor,
  instantInWindow,
  isValidTestData,
  parseCount,
  profileFor,
  scoreFor,
  testEmail,
  testFullName,
  testPhone,
  testUsername,
} from "./raffle-test-data.ts";

const CHUNK = 100;

/** Usuario de prueba de verdad: correo exacto del patrón Y la marca de contraseña. Nunca solo el LIKE. */
const isTestUserRow = and(
  like(users.email, TEST_EMAIL_LIKE),
  sql`${users.email} ~ ${TEST_EMAIL_REGEX_SOURCE}`,
  eq(users.passwordHash, TEST_PASSWORD_HASH),
);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function chunks<T>(items: T[]): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += CHUNK) result.push(items.slice(i, i + CHUNK));
  return result;
}

// Guarda obligatoria, antes de abrir cualquier conexión.
const hostCheck = checkDbHost(process.env.DATABASE_URL, process.env.SEED_EXPECTED_DB_HOST);
if (!hostCheck.ok) {
  if (hostCheck.reason === "missing_expected") fail("Abortado: falta SEED_EXPECTED_DB_HOST (host de la rama dev de Neon).");
  if (hostCheck.reason === "mismatch") fail("Abortado: host no coincide con el esperado.");
  fail("Abortado: DATABASE_URL falta o no es válida, no se puede verificar su host.");
}

const [mode, ...rest] = process.argv.slice(2);
const db = createDb();

async function create(rawCount: string | undefined, extra: string[]) {
  const count = parseCount(rawCount);
  if (count === null || extra.length > 0) fail("Uso: create [N] con N entero entre 1 y 500.");

  const restaurantRows = await db
    .select({ id: restaurants.id })
    .from(restaurants)
    // Solo pollerías: el sorteo no cuenta calificaciones de otras categorías.
    .where(and(eq(restaurants.status, "active"), eq(restaurants.category, "chicken")))
    .orderBy(asc(restaurants.slug));
  if (restaurantRows.length === 0) fail("Abortado: no hay pollerías activas en la base. Corre el seed de pollerías primero.");

  const numbers = Array.from({ length: count }, (_, i) => i + 1);
  if (!numbers.every(isValidTestData)) fail("Abortado: los datos generados no cumplen las reglas del sorteo.");

  let createdUsers = 0;
  for (const part of chunks(numbers)) {
    const inserted = await db
      .insert(users)
      .values(
        part.map((n) => ({
          name: `Prueba Sorteo ${n}`,
          email: testEmail(n),
          username: testUsername(n),
          // Marca que no es un hash válido: nadie puede entrar con contraseña. Rol: user por defecto.
          passwordHash: TEST_PASSWORD_HASH,
        })),
      )
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    createdUsers += inserted.length;
  }

  const idByEmail = new Map<string, string>();
  const emails = numbers.map(testEmail);
  for (const part of chunks(emails)) {
    // Solo cuentas de prueba reales: un correo que ya existía con otro passwordHash no se toca.
    const found = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(and(inArray(users.email, part), eq(users.passwordHash, TEST_PASSWORD_HASH)));
    for (const row of found) idByEmail.set(row.email, row.id);
  }

  let createdEntries = 0;
  for (const part of chunks(numbers)) {
    const values = part.flatMap((n) => {
      const userId = idByEmail.get(testEmail(n));
      return userId ? [{ userId, fullName: testFullName(n), phone: testPhone(n) }] : [];
    });
    const inserted = await db.insert(raffleEntries).values(values).onConflictDoNothing().returning({ id: raffleEntries.id });
    createdEntries += inserted.length;
  }

  const createdAt = instantInWindow(new Date());
  let createdRatings = 0;
  for (const part of chunks(numbers)) {
    const values = part.flatMap((n) => {
      const userId = idByEmail.get(testEmail(n));
      const profile = profileFor(n);
      const restaurant = restaurantRows[n % restaurantRows.length];
      if (!userId || !restaurant || profile === "entry_only") return [];
      return [
        {
          userId,
          restaurantId: restaurant.id,
          flavorScore: scoreFor(n, 0),
          portionScore: scoreFor(n, 1),
          serviceScore: scoreFor(n, 2),
          placeScore: scoreFor(n, 3),
          comment: commentFor(n, profile),
          commentStatus: profile === "hidden_comment" ? ("hidden" as const) : ("visible" as const),
          createdAt,
          updatedAt: createdAt,
        },
      ];
    });
    if (values.length === 0) continue;
    const inserted = await db.insert(ratings).values(values).onConflictDoNothing().returning({ id: ratings.id });
    createdRatings += inserted.length;
  }

  console.log(
    `Usuarios de prueba: ${createdUsers} creados (${count - createdUsers} ya existían); ` +
      `${createdEntries} participaciones y ${createdRatings} calificaciones nuevas.`,
  );
}

async function cleanup(flags: string[]) {
  if (flags.some((flag) => flag !== "--yes")) fail("Uso: cleanup [--yes]");
  const confirmed = flags.includes("--yes");

  const testUsers = await db.select({ id: users.id }).from(users).where(isTestUserRow);
  const userIds = testUsers.map((u) => u.id);
  if (userIds.length === 0) {
    console.log("No hay usuarios de prueba del sorteo.");
    return;
  }

  const count = async (table: typeof raffleEntries | typeof ratings) =>
    Number(
      (await db.select({ total: sql<number>`count(*)::int` }).from(table).where(inArray(table.userId, userIds)))[0]?.total ?? 0,
    );
  const entryRows = await db.select({ id: raffleEntries.id }).from(raffleEntries).where(inArray(raffleEntries.userId, userIds));
  const entryIds = entryRows.map((e) => e.id);
  const winnerCount = entryIds.length
    ? Number(
        (await db.select({ total: sql<number>`count(*)::int` }).from(raffleWinners).where(inArray(raffleWinners.entryId, entryIds)))[0]?.total ?? 0,
      )
    : 0;
  const summary = `${userIds.length} usuarios, ${entryIds.length} participaciones, ${await count(ratings)} calificaciones, ${winnerCount} ganadores`;

  if (!confirmed) {
    console.log(`Dry-run: se borrarían ${summary}. Agrega --yes para borrar.`);
    return;
  }

  // Ganadores de esas participaciones primero (entry_id es SET NULL y se quedaría una fila huérfana).
  if (entryIds.length > 0) await db.delete(raffleWinners).where(inArray(raffleWinners.entryId, entryIds));
  for (const part of chunks(userIds)) {
    // Las participaciones y calificaciones caen por cascada al borrar el usuario.
    await db.delete(users).where(and(inArray(users.id, part), isTestUserRow));
  }
  console.log(`Borrados: ${summary}.`);
}

if (mode === "create") await create(rest[0], rest.slice(1));
else if (mode === "cleanup") await cleanup(rest);
else fail("Uso: create [N] | cleanup [--yes]");
