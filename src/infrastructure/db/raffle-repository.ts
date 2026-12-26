import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, ilike, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import type {
  CreateRaffleDrawResult,
  CreateRaffleEntryResult,
  ListRaffleEntriesParams,
  NewRaffleDraw,
  RaffleDraw,
  RaffleRepository,
  RaffleWinner,
  RaffleWinnerWithUsername,
} from "@/application/ports/raffle-repository";
import { RAFFLE_CATEGORY } from "@/domain/raffle/prize";
import { RAFFLE_CLOSES_AT } from "@/domain/raffle/window";
import type { Db } from "./client";
import { raffleDraws, raffleEntries, raffleWinners, users } from "./schema";

// Código de Postgres para "unique_violation".
const UNIQUE_VIOLATION = "23505";

type PostgresError = { code?: unknown; constraint?: unknown };

/** Drizzle envuelve el error de Postgres en `cause`, así que se busca en toda la cadena. */
function findPostgresError(error: unknown): PostgresError | null {
  let current: unknown = error;
  while (current && typeof current === "object") {
    if ("code" in current || "constraint" in current) return current as PostgresError;
    current = (current as { cause?: unknown }).cause;
  }
  return null;
}

/**
 * Traduce un error UNIQUE por NOMBRE de constraint. Solo mira `code` y `constraint`; nunca
 * el mensaje, que trae el valor en conflicto (por ejemplo el celular).
 */
export function uniqueConflictFromError<T extends string>(
  error: unknown,
  constraintToConflict: Readonly<Record<string, T>>,
): T | null {
  const dbError = findPostgresError(error);
  if (dbError?.code !== UNIQUE_VIOLATION || typeof dbError.constraint !== "string") return null;
  return Object.hasOwn(constraintToConflict, dbError.constraint) ? (constraintToConflict[dbError.constraint] ?? null) : null;
}

/** Error genérico sin mensaje ni causa originales: pueden contener nombre y celular. */
export function sanitizedRaffleError(operation: string, error: unknown): Error {
  const code = findPostgresError(error)?.code;
  const suffix = typeof code === "string" && /^[0-9A-Z]{5}$/.test(code) ? ` (sqlstate ${code})` : "";
  return new Error(`Falló la operación del sorteo: ${operation}${suffix}`);
}

export const ENTRY_CONFLICTS = {
  raffle_entries_user_unique: "user",
  raffle_entries_phone_unique: "phone",
} as const;

export const DRAW_CONFLICTS = {
  raffle_draws_single_initial_unique: "initial_exists",
  raffle_winners_entry_unique: "entry_already_won",
  raffle_winners_replaces_unique: "replacement_taken",
} as const;

type EntryConflict = "user" | "phone";
type DrawConflict = "initial_exists" | "entry_already_won" | "replacement_taken";

/**
 * Respaldo cuando el error no trae el nombre del constraint (neon-http puede no entregar `constraint`
 * en errores de db.batch): decide qué conflicto reportar a partir de lo que se relee en la base.
 * Prioridad: la cuenta antes que el celular. Devuelve null si ninguna relectura explica el error.
 */
export function decideEntryConflict(found: { userHasEntry: boolean; phoneTaken: boolean }): EntryConflict | null {
  if (found.userHasEntry) return "user";
  if (found.phoneTaken) return "phone";
  return null;
}

export function decideDrawConflict(found: {
  initialExists: boolean;
  anyEntryAlreadyWon: boolean;
  replacementTaken: boolean;
}): DrawConflict | null {
  if (found.initialExists) return "initial_exists";
  if (found.anyEntryAlreadyWon) return "entry_already_won";
  if (found.replacementTaken) return "replacement_taken";
  return null;
}

/** Escapa % _ \ para usar texto del usuario dentro de un patrón ILIKE (escape por defecto: \). */
export function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Comentario válido: no nulo y con algún carácter que no sea espacio en blanco. */
const VALID_COMMENT = sql`r.comment is not null and r.comment ~ '\\S'`;

/**
 * Calificación visible del usuario `userId` creada en [since, RAFFLE_CLOSES_AT), con o sin condición extra.
 * El límite superior hace que las calificaciones posteriores al cierre no cuenten.
 * Solo valen las de locales de pollo (RAFFLE_CATEGORY): hamburguesas y pizzas no entran al sorteo.
 * Todas las consultas del sorteo que miran `ratings` pasan por aquí.
 */
function ratingExists(userId: SQL, since: Date, extra?: SQL): SQL {
  const base = sql`r.user_id = ${userId} and r.created_at >= ${since.toISOString()}::timestamptz and r.created_at < ${RAFFLE_CLOSES_AT.toISOString()}::timestamptz and r.status = 'visible'`;
  return sql`exists (select 1 from ratings r inner join restaurants rs on rs.id = r.restaurant_id where rs.category = ${RAFFLE_CATEGORY} and ${base}${extra ? sql` and ${extra}` : sql``})`;
}

/** "Confirmada": calificación visible en [since, cierre) con comentario válido y visible. */
function confirmedCondition(userId: SQL, since: Date): SQL {
  return ratingExists(userId, since, sql`r.comment_status = 'visible' and ${VALID_COMMENT}`);
}

const entryColumns = {
  id: raffleEntries.id,
  userId: raffleEntries.userId,
  fullName: raffleEntries.fullName,
  phone: raffleEntries.phone,
  createdAt: raffleEntries.createdAt,
};

function requireDraw(row: RaffleDraw | undefined): RaffleDraw {
  if (!row) throw new Error("insert sin fila devuelta");
  return row;
}

/**
 * Atomicidad: el driver es neon-http (sin transacciones interactivas). `db.batch` envía todas las
 * sentencias en una sola petición HTTP que Neon ejecuta como una transacción: o se aplican todas o
 * ninguna. Por eso createDraw genera el id del sorteo en el cliente (randomUUID) y lo usa en los
 * ganadores dentro del mismo batch.
 */
export function createDrizzleRaffleRepository(db: Db): RaffleRepository {
  async function findWinnerById(winnerId: string): Promise<RaffleWinner | null> {
    const [row] = await db.select().from(raffleWinners).where(eq(raffleWinners.id, winnerId)).limit(1);
    return row ?? null;
  }

  /** Respaldo sin nombre de constraint: relee la base. Si la relectura falla, devuelve null (se relanza el error sanitizado). */
  async function rereadEntryConflict(input: { userId: string; phone: string }): Promise<EntryConflict | null> {
    try {
      const [byUser, byPhone] = await Promise.all([
        db.select({ id: raffleEntries.id }).from(raffleEntries).where(eq(raffleEntries.userId, input.userId)).limit(1),
        db.select({ id: raffleEntries.id }).from(raffleEntries).where(eq(raffleEntries.phone, input.phone)).limit(1),
      ]);
      return decideEntryConflict({ userHasEntry: byUser.length > 0, phoneTaken: byPhone.length > 0 });
    } catch {
      return null;
    }
  }

  async function rereadDrawConflict(input: NewRaffleDraw): Promise<DrawConflict | null> {
    try {
      const entryIds = input.winners.map((winner) => winner.entryId);
      const replaced = input.winners.flatMap((winner) => (winner.replacesWinnerId ? [winner.replacesWinnerId] : []));
      const [initial, won, taken] = await Promise.all([
        input.kind === "initial"
          ? db.select({ id: raffleDraws.id }).from(raffleDraws).where(eq(raffleDraws.kind, "initial")).limit(1)
          : Promise.resolve([]),
        entryIds.length > 0
          ? db.select({ id: raffleWinners.id }).from(raffleWinners).where(inArray(raffleWinners.entryId, entryIds)).limit(1)
          : Promise.resolve([]),
        replaced.length > 0
          ? db.select({ id: raffleWinners.id }).from(raffleWinners).where(inArray(raffleWinners.replacesWinnerId, replaced)).limit(1)
          : Promise.resolve([]),
      ]);
      return decideDrawConflict({
        initialExists: initial.length > 0,
        anyEntryAlreadyWon: won.length > 0,
        replacementTaken: taken.length > 0,
      });
    } catch {
      return null;
    }
  }

  return {
    async findEntryByUserId(userId) {
      const [row] = await db.select(entryColumns).from(raffleEntries).where(eq(raffleEntries.userId, userId)).limit(1);
      return row ?? null;
    },

    async createEntry(input): Promise<CreateRaffleEntryResult> {
      try {
        const [entry] = await db
          .insert(raffleEntries)
          .values({ userId: input.userId, fullName: input.fullName, phone: input.phone })
          .returning(entryColumns);
        if (!entry) throw new Error("insert sin fila devuelta");
        return { ok: true, entry };
      } catch (error) {
        const conflict = uniqueConflictFromError(error, ENTRY_CONFLICTS) ?? (await rereadEntryConflict(input));
        if (conflict) return { ok: false, conflict };
        throw sanitizedRaffleError("createEntry", error);
      }
    },

    async countEntries() {
      const [row] = await db.select({ total: sql<number>`count(*)::int` }).from(raffleEntries);
      return Number(row?.total ?? 0);
    },

    async countConfirmedEntries(since) {
      const [row] = await db
        .select({ total: sql<number>`count(*)::int` })
        .from(raffleEntries)
        .where(confirmedCondition(sql`${raffleEntries.userId}`, since));
      return Number(row?.total ?? 0);
    },

    async listEntries(params: ListRaffleEntriesParams) {
      const text = params.query?.trim();
      const pattern = text ? `%${escapeLikePattern(text)}%` : null;
      const where = pattern
        ? or(
            ilike(raffleEntries.fullName, pattern),
            ilike(raffleEntries.phone, pattern),
            ilike(users.username, pattern),
          )
        : undefined;
      const offset = (Math.max(1, params.page) - 1) * params.pageSize;

      const [items, totals] = await Promise.all([
        db
          .select({
            id: raffleEntries.id,
            username: users.username,
            fullName: raffleEntries.fullName,
            phone: raffleEntries.phone,
            createdAt: raffleEntries.createdAt,
            confirmed: sql<boolean>`${confirmedCondition(sql`${raffleEntries.userId}`, params.since)}`,
          })
          .from(raffleEntries)
          .innerJoin(users, eq(users.id, raffleEntries.userId))
          .where(where)
          .orderBy(desc(raffleEntries.createdAt), desc(raffleEntries.id))
          .limit(params.pageSize)
          .offset(offset),
        db
          .select({ total: sql<number>`count(*)::int` })
          .from(raffleEntries)
          .innerJoin(users, eq(users.id, raffleEntries.userId))
          .where(where),
      ]);
      return { items, total: Number(totals[0]?.total ?? 0) };
    },

    async getRequirementsProgress(userId, since) {
      const uid = sql`${userId}::uuid`;
      const [row] = await db.select({
        hasRating: sql<boolean>`${ratingExists(uid, since)}`,
        hasComment: sql<boolean>`${confirmedCondition(uid, since)}`,
      }).from(sql`(select 1) as one_row`);
      return { hasRating: row?.hasRating === true, hasComment: row?.hasComment === true };
    },

    async listConfirmedEntryIdsNotWinners(since) {
      const rows = await db
        .select({ id: raffleEntries.id })
        .from(raffleEntries)
        .where(
          and(
            confirmedCondition(sql`${raffleEntries.userId}`, since),
            sql`not exists (select 1 from raffle_winners w where w.entry_id = ${raffleEntries.id})`,
          ),
        )
        .orderBy(asc(raffleEntries.createdAt), asc(raffleEntries.id));
      return rows.map((row) => row.id);
    },

    async listEntriesByIds(entryIds) {
      if (entryIds.length === 0) return [];
      return db.select(entryColumns).from(raffleEntries).where(inArray(raffleEntries.id, entryIds));
    },

    async createDraw(input: NewRaffleDraw): Promise<CreateRaffleDrawResult> {
      const drawId = randomUUID();
      const drawInsert = db
        .insert(raffleDraws)
        .values({
          id: drawId,
          kind: input.kind,
          drawnBy: input.drawnBy,
          requestedCount: input.requestedCount,
          eligibleCount: input.eligibleCount,
          reason: input.reason,
        })
        .returning();
      try {
        let draw: RaffleDraw;
        let winners: RaffleWinner[] = [];
        if (input.winners.length === 0) {
          const [drawRows] = await db.batch([drawInsert]);
          draw = requireDraw(drawRows[0]);
        } else {
          const winnersInsert = db
            .insert(raffleWinners)
            .values(
              input.winners.map((winner) => ({
                drawId,
                entryId: winner.entryId,
                fullName: winner.fullName,
                phone: winner.phone,
                claimDeadlineAt: winner.claimDeadlineAt,
                replacesWinnerId: winner.replacesWinnerId ?? null,
              })),
            )
            .returning();
          const [drawRows, winnerRows] = await db.batch([drawInsert, winnersInsert]);
          draw = requireDraw(drawRows[0]);
          winners = winnerRows;
        }
        return { ok: true, draw, winners };
      } catch (error) {
        const conflict = uniqueConflictFromError(error, DRAW_CONFLICTS) ?? (await rereadDrawConflict(input));
        if (conflict) return { ok: false, conflict };
        throw sanitizedRaffleError("createDraw", error);
      }
    },

    async listWinners(): Promise<RaffleWinnerWithUsername[]> {
      // LEFT JOIN: con entry_id nulo (entrada borrada) el username queda en null. Solo username, nunca el correo.
      const rows = await db
        .select({ winner: raffleWinners, username: users.username })
        .from(raffleWinners)
        .leftJoin(raffleEntries, eq(raffleEntries.id, raffleWinners.entryId))
        .leftJoin(users, eq(users.id, raffleEntries.userId))
        .orderBy(asc(raffleWinners.createdAt), asc(raffleWinners.id));
      return rows.map((row) => ({ ...row.winner, username: row.username ?? null }));
    },

    findWinnerById,

    async markWinnerClaimed(winnerId, adminId, now) {
      // Vence cuando now >= claim_deadline_at, igual que el dominio: solo se reclama si now < plazo.
      const updated = await db
        .update(raffleWinners)
        .set({ claimedAt: now, claimedBy: adminId })
        .where(
          and(
            eq(raffleWinners.id, winnerId),
            isNull(raffleWinners.claimedAt),
            sql`${raffleWinners.claimDeadlineAt} > ${now.toISOString()}::timestamptz`,
          ),
        )
        .returning();
      if (updated[0]) return { ok: true, winner: updated[0] };

      const existing = await findWinnerById(winnerId);
      if (!existing) return { ok: false, conflict: "not_found" };
      if (existing.claimedAt) return { ok: false, conflict: "already_claimed" };
      return { ok: false, conflict: "expired" };
    },

    async listExpiredWinnersWithoutReplacement(now) {
      return db
        .select()
        .from(raffleWinners)
        .where(
          and(
            isNull(raffleWinners.claimedAt),
            lte(raffleWinners.claimDeadlineAt, now),
            sql`not exists (select 1 from raffle_winners r2 where r2.replaces_winner_id = ${raffleWinners.id})`,
          ),
        )
        .orderBy(asc(raffleWinners.claimDeadlineAt), asc(raffleWinners.id));
    },
  };
}
