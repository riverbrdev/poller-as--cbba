/**
 * Reglas de las salas "¿Dónde comemos hoy?" (spec 007).
 * Sin imports: `schema.ts` lo carga con Node, que no conoce el alias "@/".
 */

export const ROOM_MIN_OPTIONS = 2;
export const ROOM_MAX_OPTIONS = 6;
export const ROOM_MAX_PARTICIPANTS = 20;
export const ROOM_MAX_OPEN_PER_CREATOR = 3;
export const ROOM_DURATION_HOURS = 24;
export const ROOM_RETENTION_DAYS = 7;

export const NICKNAME_MIN_LENGTH = 2;
export const NICKNAME_MAX_LENGTH = 20;
/** En la base entra además el "@" del apodo de quien crea la sala. */
export const NICKNAME_COLUMN_LENGTH = NICKNAME_MAX_LENGTH + 1;

/** 16 bytes en base64url (128 bits), para el link y para la cookie de invitado. */
const SECRET_PATTERN = /^[A-Za-z0-9_-]{22}$/;

export function isRoomToken(value: unknown): value is string {
  return typeof value === "string" && SECRET_PATTERN.test(value);
}

/** El formato excluye ":", así que una cookie inventada nunca puede imitar la marca de quien creó la sala. */
export function isGuestSecret(value: unknown): value is string {
  return typeof value === "string" && SECRET_PATTERN.test(value);
}

// Control, formato, sin asignar, separadores de línea y todo lo que no se ve (incluido el braille en blanco).
const INVISIBLE_CHARACTER = /[\p{C}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]/u;

// "@" queda para el @usuario de quien creó la sala, y las comas confunden la lista de votantes.
// Se aplica tras NFKC, que ya convierte "＠", "，", "﹐" o "､"; aquí van las comas que NFKC no toca.
const RESERVED_CHARACTER = /[@,\u055D\u060C\u07F8\u1363\u1802\u1808\u201A\u2E32\u2E34\u2E41\u2E4C\u3001\uA4FE\uA60D\uA6F5]/u;

export type NicknameValidation = { valid: true; nickname: string } | { valid: false };

/** Apodo de invitado. Devuelve la forma que se guarda (normalizada y sin espacios sobrantes). */
export function validateGuestNickname(value: string): NicknameValidation {
  const normalized = value.normalize("NFKC");
  if (INVISIBLE_CHARACTER.test(normalized) || RESERVED_CHARACTER.test(normalized)) return { valid: false };
  const nickname = normalized.replace(/\s+/gu, " ").trim();
  const length = [...nickname].length;
  if (length < NICKNAME_MIN_LENGTH || length > NICKNAME_MAX_LENGTH) return { valid: false };
  return { valid: true, nickname };
}

export function creatorNickname(username: string): string {
  return `@${username}`;
}

export type RoomStatus = "open" | "closed";

export type RoomTimes = { expiresAt: Date; closedAt: Date | null };

export function roomStatus({ expiresAt, closedAt }: RoomTimes, now: Date): RoomStatus {
  return closedAt === null && now.getTime() < expiresAt.getTime() ? "open" : "closed";
}

/** Momento hasta el cual (exclusive) una sala terminada ya se puede borrar. */
export function roomRetentionCutoff(now: Date): Date {
  return new Date(now.getTime() - ROOM_RETENTION_DAYS * 24 * 60 * 60 * 1000);
}

/** Pasaron más de 7 días desde que se cerró o venció. */
export function isRoomExpiredForGood({ expiresAt, closedAt }: RoomTimes, now: Date): boolean {
  const finishedAt = Math.min(expiresAt.getTime(), closedAt?.getTime() ?? Number.POSITIVE_INFINITY);
  return finishedAt < roomRetentionCutoff(now).getTime();
}

export function isValidOptionSelection(slugs: readonly string[]): boolean {
  return (
    slugs.length >= ROOM_MIN_OPTIONS && slugs.length <= ROOM_MAX_OPTIONS && new Set(slugs).size === slugs.length
  );
}

export type RoomTally = { slug: string; available: boolean; voteCount: number };

/**
 * Locales con más marcas (varios = empate). Los ocultos no pueden ganar.
 * Sin ninguna marca en un local disponible, no hay ganador.
 */
export function roomWinners(tallies: readonly RoomTally[]): string[] {
  const eligible = tallies.filter((tally) => tally.available && tally.voteCount > 0);
  const best = Math.max(0, ...eligible.map((tally) => tally.voteCount));
  return eligible.filter((tally) => tally.voteCount === best).map((tally) => tally.slug);
}

/**
 * Selección al azar sin reposición (Fisher-Yates parcial). Si piden más de los que hay, devuelve todos.
 * `randomInt(maxExclusive)` debe devolver un entero en [0, maxExclusive).
 */
export function pickRandomOptions<T>(
  items: readonly T[],
  count: number,
  randomInt: (maxExclusive: number) => number,
): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (picked.length < count && pool.length > 0) {
    picked.push(...pool.splice(randomInt(pool.length), 1));
  }
  return picked;
}
