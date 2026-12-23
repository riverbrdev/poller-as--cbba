/**
 * Nombre completo de quien participa en el sorteo. Se guarda normalizado: sin espacios sobrantes.
 * Exige entre 5 y 80 caracteres, al menos dos palabras con 2 o más letras, y solo letras,
 * espacios, apóstrofo y guion. Las letras incluyen tildes, diéresis y la ñ.
 */

export const FULL_NAME_MIN_LENGTH = 5;
export const FULL_NAME_MAX_LENGTH = 80;
const MIN_WORDS_WITH_LETTERS = 2;
const MIN_LETTERS_PER_WORD = 2;

// Letras latinas básicas y Latin-1 (incluye ñ, á, é, í, ó, ú, ü). Se escribe con rangos para
// no depender de \p{L}, que exige un target más nuevo que el del proyecto.
const LETTER = "A-Za-zÀ-ÖØ-öø-ÿ";
const NAME_PATTERN = new RegExp(`^[${LETTER}' ’-]+$`);
const WORD_LETTERS_PATTERN = new RegExp(`[${LETTER}]`, "g");

function countLetters(word: string): number {
  return (word.match(WORD_LETTERS_PATTERN) ?? []).length;
}

/** Devuelve el nombre normalizado, o null si no cumple las reglas del sorteo. */
export function normalizeFullName(input: string): string | null {
  const name = input.normalize("NFC").trim().replace(/\s+/g, " ");
  if (name.length < FULL_NAME_MIN_LENGTH || name.length > FULL_NAME_MAX_LENGTH) {
    return null;
  }
  if (!NAME_PATTERN.test(name)) {
    return null;
  }
  const wordsWithLetters = name.split(" ").filter((word) => countLetters(word) >= MIN_LETTERS_PER_WORD);
  return wordsWithLetters.length >= MIN_WORDS_WITH_LETTERS ? name : null;
}
