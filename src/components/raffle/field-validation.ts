// Validación en vivo de los campos del sorteo. Funciones puras, sin React.
// Solo orienta a quien escribe: la regla real la aplica el servidor con
// src/domain/raffle/phone.ts y src/domain/raffle/full-name.ts. Estas funciones reflejan
// esas reglas; tests/components/field-validation.test.ts comprueba que coinciden.

export const PHONE_DIGITS = 8;

const SEPARATOR_PATTERN = /[\s\-()]/g;
const COUNTRY_PREFIX_PATTERN = /^(?:\+591|00591|591)/;
const COUNTRY_PREFIXES = ["+591", "00591", "591"] as const;

export type PhoneIssue = "invalidChars" | "badStart" | "tooMany" | "tooFew";

export type PhoneCheck = {
  /** Cantidad de dígitos del número, sin prefijo de país. */
  digits: number;
  /** Problema detectado, o null si no hay (todavía). */
  issue: PhoneIssue | null;
  /** true cuando es un celular boliviano completo y válido. */
  valid: boolean;
};

function isPartialCountryPrefix(compact: string): boolean {
  return compact.length > 0 && COUNTRY_PREFIXES.some((prefix) => prefix.startsWith(compact) && prefix !== compact);
}

/**
 * Revisa el celular mientras se escribe. "Faltan dígitos" (tooFew) se informa siempre en `issue`;
 * quien lo muestra decide si esperar al blur.
 */
export function checkPhone(input: string): PhoneCheck {
  const compact = input.replace(SEPARATOR_PATTERN, "");
  if (compact === "") return { digits: 0, issue: "tooFew", valid: false };
  // Escribiendo el prefijo ("+5", "00", "59"): todavía no hay nada que reprochar.
  if (isPartialCountryPrefix(compact)) return { digits: 0, issue: "tooFew", valid: false };

  const local = compact.replace(COUNTRY_PREFIX_PATTERN, "");
  const digits = local.replace(/\D/g, "").length;
  if (/\D/.test(local)) return { digits, issue: "invalidChars", valid: false };
  if (local !== "" && !/^[67]/.test(local)) return { digits, issue: "badStart", valid: false };
  if (local.length > PHONE_DIGITS) return { digits, issue: "tooMany", valid: false };
  if (local.length < PHONE_DIGITS) return { digits, issue: "tooFew", valid: false };
  return { digits, issue: null, valid: true };
}

const NAME_MIN_LENGTH = 5;
const NAME_MAX_LENGTH = 80;
const LETTER = "A-Za-zÀ-ÖØ-öø-ÿ";
const NAME_PATTERN = new RegExp(`^[${LETTER}' ’-]+$`);
const LETTER_PATTERN = new RegExp(`[${LETTER}]`, "g");

export type NameIssue = "invalidChars" | "tooLong" | "missingSurname" | "tooShort";

export type NameCheck = {
  issue: NameIssue | null;
  valid: boolean;
};

function countLetters(word: string): number {
  return (word.match(LETTER_PATTERN) ?? []).length;
}

/** Revisa el nombre mientras se escribe. Los problemas de "falta algo" se muestran solo tras el blur. */
export function checkFullName(input: string): NameCheck {
  const name = input.normalize("NFC").trim().replace(/\s+/g, " ");
  if (name === "") return { issue: "tooShort", valid: false };
  if (!NAME_PATTERN.test(name)) return { issue: "invalidChars", valid: false };
  if (name.length > NAME_MAX_LENGTH) return { issue: "tooLong", valid: false };
  const words = name.split(" ").filter((word) => countLetters(word) >= 2);
  if (words.length < 2) return { issue: "missingSurname", valid: false };
  if (name.length < NAME_MIN_LENGTH) return { issue: "tooShort", valid: false };
  return { issue: null, valid: true };
}

/** Los problemas de "falta" solo se muestran al salir del campo; los de "sobra" o "mal" al instante. */
export function isLiveIssue(issue: PhoneIssue | NameIssue | null): boolean {
  return issue !== null && issue !== "tooFew" && issue !== "missingSurname" && issue !== "tooShort";
}
