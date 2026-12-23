// Datos puros (sin base) para los usuarios de prueba del sorteo. Todo es determinista por n.
import { normalizeBolivianMobile } from "../../../domain/raffle/phone.ts";
import { RAFFLE_CLOSES_AT, RAFFLE_STARTS_AT } from "../../../domain/raffle/window.ts";
import { normalizeFullName } from "../../../domain/raffle/full-name.ts";

export const DEFAULT_TEST_USERS = 150;
export const MAX_TEST_USERS = 500;
export const TEST_EMAIL_DOMAIN = "example.test";
/** Solo prefiltro: el criterio real es TEST_EMAIL_REGEX_SOURCE más TEST_PASSWORD_HASH. */
export const TEST_EMAIL_LIKE = "sorteo-test-%@example.test";
/** Misma expresión para Postgres (operador ~) y para JavaScript. */
export const TEST_EMAIL_REGEX_SOURCE = "^sorteo-test-[0-9]+@example\\.test$";
/** Valor que no es un hash válido: marca a los usuarios de prueba y nadie puede entrar con contraseña. */
export const TEST_PASSWORD_HASH = "!sorteo-test-sin-acceso";

export type TestProfile = "confirmed" | "no_comment" | "hidden_comment" | "entry_only";

const FIRST_NAMES = [
  "María", "José", "Juan", "Lucía", "Carlos", "Ana", "Luis", "Sofía", "Pedro", "Valeria",
  "Jorge", "Camila", "Diego", "Daniela", "Marco", "Paola", "Andrés", "Rosario", "Iván", "Noelia",
];
const LAST_NAMES = [
  "Quispe", "Mamani", "Flores", "Rojas", "Vargas", "Peña", "Núñez", "Gutiérrez", "Calle", "Choque",
  "Arce", "Cáceres", "Rodríguez", "Ibáñez", "Salazar", "Montaño", "Torrico", "Zurita", "Camacho", "Escobar",
];

export function testEmail(n: number): string {
  return `sorteo-test-${n}@${TEST_EMAIL_DOMAIN}`;
}

export function isTestUserEmail(email: string): boolean {
  return new RegExp(TEST_EMAIL_REGEX_SOURCE).test(email);
}

export function testUsername(n: number): string {
  return `sorteotest${n}`;
}

/** Nombre falso con dos apellidos; varía con n y siempre cumple las reglas del sorteo. */
export function testFullName(n: number): string {
  const first = FIRST_NAMES[n % FIRST_NAMES.length];
  const last1 = LAST_NAMES[(n * 7) % LAST_NAMES.length];
  const last2 = LAST_NAMES[(n * 3 + 5) % LAST_NAMES.length];
  return `${first} ${last1} ${last2}`;
}

/**
 * Celular falso único: prefijo 6 o 7 y 7 dígitos que son una biyección de n (7919 es coprimo con 10^7),
 * así que dos n distintos nunca repiten celular.
 */
export function testPhone(n: number): string {
  const prefix = n % 2 === 0 ? "6" : "7";
  const rest = (n * 7919 + 1234567) % 10_000_000;
  return `${prefix}${String(rest).padStart(7, "0")}`;
}

/** Por cada 10 usuarios: 6 confirmados, 2 sin comentario, 1 con comentario oculto, 1 solo inscrito. */
export function profileFor(n: number): TestProfile {
  const slot = n % 10;
  if (slot <= 5) return "confirmed";
  if (slot <= 7) return "no_comment";
  if (slot === 8) return "hidden_comment";
  return "entry_only";
}

export function commentFor(n: number, profile: TestProfile): string | null {
  if (profile === "confirmed" || profile === "hidden_comment") return `Comentario de prueba del sorteo número ${n}.`;
  if (profile === "no_comment") return n % 2 === 0 ? null : "   ";
  return null;
}

/** Nota 1..10 determinista para cada criterio. */
export function scoreFor(n: number, offset: number): number {
  return ((n + offset * 3) % 10) + 1;
}

/** Instante dentro de [inicio, cierre): ahora si cae en la ventana; si no, una hora después del inicio. */
export function instantInWindow(now: Date): Date {
  const inside = now.getTime() >= RAFFLE_STARTS_AT.getTime() && now.getTime() < RAFFLE_CLOSES_AT.getTime();
  return inside ? now : new Date(RAFFLE_STARTS_AT.getTime() + 60 * 60 * 1000);
}

/** Valida y acota la cantidad pedida (1..MAX_TEST_USERS). Devuelve null si no es válida. */
export function parseCount(raw: string | undefined): number | null {
  if (raw === undefined) return DEFAULT_TEST_USERS;
  if (!/^[0-9]{1,4}$/.test(raw)) return null;
  const value = Number(raw);
  return value >= 1 && value <= MAX_TEST_USERS ? value : null;
}

/** Defensa extra: los datos generados deben cumplir las reglas reales del dominio. */
export function isValidTestData(n: number): boolean {
  return normalizeFullName(testFullName(n)) !== null && normalizeBolivianMobile(testPhone(n)) === testPhone(n);
}
