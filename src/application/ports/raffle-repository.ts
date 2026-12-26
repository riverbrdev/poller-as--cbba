// Puerto del sorteo de 100 pollos. Solo contrato; la implementación vive en infrastructure/.
//
// IMPORTANTE para la implementación: los errores UNIQUE de Postgres traen el valor en el mensaje
// (por ejemplo `Key (phone)=(7xxxxxxx)`). El repositorio debe mapear el conflicto por NOMBRE de
// constraint (ver src/infrastructure/db/unique-violation.ts) y descartar el mensaje original;
// nunca propagar ni registrar ese texto, porque contiene datos personales.
// Constraints: raffle_entries_user_unique, raffle_entries_phone_unique,
// raffle_winners_entry_unique, raffle_winners_replaces_unique, raffle_draws_single_initial_unique.

export type RaffleDrawKind = "initial" | "replacement";

export type RaffleEntry = {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  createdAt: Date;
};

export type NewRaffleEntry = {
  userId: string;
  fullName: string;
  phone: string;
};

export type CreateRaffleEntryResult =
  | { ok: true; entry: RaffleEntry }
  | { ok: false; conflict: "user" | "phone" };

/** Entrada para el panel de admin. Muestra el username, nunca el correo. */
export type RaffleEntryListItem = {
  id: string;
  username: string | null;
  fullName: string;
  phone: string;
  createdAt: Date;
  /** Calculado, no guardado: tiene una calificación visible con comentario visible desde `since`. */
  confirmed: boolean;
};

export type ListRaffleEntriesParams = {
  /** Texto libre sobre nombre, celular o username. Vacío o ausente = sin filtro. */
  query?: string;
  /** Página desde 1. */
  page: number;
  pageSize: number;
  /** Inicio del sorteo (RAFFLE_STARTS_AT): solo cuenta actividad con created_at >= since. */
  since: Date;
};

export type ListRaffleEntriesResult = {
  items: RaffleEntryListItem[];
  /** Total de entradas que cumplen el filtro (para paginar). */
  total: number;
};

export type RaffleRequirementsProgress = {
  /** Calificó al menos una pollería (rating visible, categoría pollo) desde `since`. */
  hasRating: boolean;
  /** Dejó un comentario (no nulo, comment_status visible) desde `since`. */
  hasComment: boolean;
};

export type NewRaffleWinner = {
  entryId: string;
  /** Copia del nombre y celular al momento del sorteo. */
  fullName: string;
  phone: string;
  claimDeadlineAt: Date;
  /** Solo en sorteos de reemplazo: el premio vencido que se reemplaza. */
  replacesWinnerId?: string;
};

export type NewRaffleDraw = {
  kind: RaffleDrawKind;
  drawnBy: string;
  requestedCount: number;
  /** Cuántas participaciones confirmadas había al sortear. */
  eligibleCount: number;
  /** Obligatorio (5 a 200 caracteres) si kind = 'replacement'. */
  reason: string | null;
  winners: NewRaffleWinner[];
};

export type RaffleDraw = {
  id: string;
  kind: RaffleDrawKind;
  drawnBy: string | null;
  drawnAt: Date;
  requestedCount: number;
  eligibleCount: number;
  reason: string | null;
};

export type RaffleWinner = {
  id: string;
  drawId: string;
  /** Nulo si la entrada se borró; el nombre y el celular copiados siguen en este registro. */
  entryId: string | null;
  fullName: string;
  phone: string;
  claimDeadlineAt: Date;
  claimedAt: Date | null;
  claimedBy: string | null;
  replacesWinnerId: string | null;
  createdAt: Date;
};

/** Ganador para el panel de admin: suma el username de la cuenta (nunca el correo). Nulo si la entrada se borró. */
export type RaffleWinnerWithUsername = RaffleWinner & { username: string | null };

export type CreateRaffleDrawResult =
  | { ok: true; draw: RaffleDraw; winners: RaffleWinner[] }
  | { ok: false; conflict: "initial_exists" | "entry_already_won" | "replacement_taken" };

export type MarkWinnerClaimedResult =
  | { ok: true; winner: RaffleWinner }
  | { ok: false; conflict: "already_claimed" | "expired" | "not_found" };

export interface RaffleRepository {
  findEntryByUserId(userId: string): Promise<RaffleEntry | null>;
  createEntry(input: NewRaffleEntry): Promise<CreateRaffleEntryResult>;
  countEntries(): Promise<number>;
  listEntries(params: ListRaffleEntriesParams): Promise<ListRaffleEntriesResult>;
  getRequirementsProgress(userId: string, since: Date): Promise<RaffleRequirementsProgress>;
  // "Confirmada" = calificación visible con comentario visible y válido, creada en [since, RAFFLE_CLOSES_AT).
  // Solo cuentan calificaciones de locales de categoría pollo.
  // La misma definición se aplica en todas las consultas siguientes y en getRequirementsProgress.
  /** Entradas confirmadas desde `since`, hayan ganado o no. */
  countConfirmedEntries(since: Date): Promise<number>;
  /** Candidatos: entradas confirmadas desde `since` que todavía no ganaron. */
  listConfirmedEntryIdsNotWinners(since: Date): Promise<string[]>;
  /** Entradas por id (para copiar nombre y celular a los ganadores). Ids inexistentes se omiten. */
  listEntriesByIds(entryIds: string[]): Promise<RaffleEntry[]>;
  /** Crea el sorteo y sus ganadores de forma ATÓMICA (una sola transacción). */
  createDraw(input: NewRaffleDraw): Promise<CreateRaffleDrawResult>;
  listWinners(): Promise<RaffleWinnerWithUsername[]>;
  findWinnerById(winnerId: string): Promise<RaffleWinner | null>;
  /** Marca el premio como reclamado si no está reclamado ni vencido respecto a `now`. */
  markWinnerClaimed(winnerId: string, adminId: string, now: Date): Promise<MarkWinnerClaimedResult>;
  /** Ganadores con plazo vencido, sin reclamar y sin reemplazo asignado. */
  listExpiredWinnersWithoutReplacement(now: Date): Promise<RaffleWinner[]>;
}
