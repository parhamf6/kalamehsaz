import type { AlefMode } from "./types";

/**
 * The Persian alphabet used by the app. "آ" is kept as its own code point so
 * display can preserve the original spelling; matching can fold it into "ا".
 */
export const PERSIAN_LETTERS = [
  "آ",
  "ا",
  "ب",
  "پ",
  "ت",
  "ث",
  "ج",
  "چ",
  "ح",
  "خ",
  "د",
  "ذ",
  "ر",
  "ز",
  "ژ",
  "س",
  "ش",
  "ص",
  "ض",
  "ط",
  "ظ",
  "ع",
  "غ",
  "ف",
  "ق",
  "ک",
  "گ",
  "ل",
  "م",
  "ن",
  "و",
  "ه",
  "ی",
] as const;

/** The 32-letter alphabet without "آ", useful for labels and statistics. */
export const PERSIAN_BASE_LETTERS = PERSIAN_LETTERS.filter(
  (letter) => letter !== "آ",
);

export const PERSIAN_LETTER_SET: ReadonlySet<string> = new Set(
  PERSIAN_LETTERS,
);

const ARABIC_TO_PERSIAN: Readonly<Record<string, string>> = {
  "\u064A": "\u06CC", // ي → ی
  "\u0643": "\u06A9", // ك → ک
};

const ZWNJ_PATTERN = /\u200C/g;

/** Invisible formatting characters we always discard. */
const FORMAT_CHARACTERS = /[\u061C\u200D\u200E\u200F\uFEFF]/g;
const TATWEEL = /\u0640/g;
const COMBINING_MARKS = /\p{M}/gu;
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/**
 * Normalize a word for display and matching:
 * - NFC composition
 * - Arabic yeh/kaf → Persian yeh/kaf
 * - remove combining marks (diacritics), tatweel, ZWNJ and invisible formatting
 *
 * The source lexicon contains many misplaced ZWNJs (e.g. "بزر‌گ", "آ‌ن"),
 * so all half-spaces are stripped rather than preserved for display.
 */
export function normalizeDisplayWord(input: string): string {
  let value = input.normalize("NFC");

  value = value.replace(/[\u064A\u0643]/g, (char) => ARABIC_TO_PERSIAN[char]);
  value = value.replace(COMBINING_MARKS, "");
  value = value.replace(TATWEEL, "");
  value = value.replace(ZWNJ_PATTERN, "");
  value = value.replace(FORMAT_CHARACTERS, "");

  return value.trim();
}

/**
 * Normalize a word into the key used for matching. With alefMode="same",
 * "آ" folds into "ا"; display strings keep their original آ/ا spelling.
 */
export function getMatchKey(input: string, alefMode: AlefMode = "same"): string {
  const display = normalizeDisplayWord(input);
  return alefMode === "same" ? display.replace(/آ/g, "ا") : display;
}

/**
 * Normalize free-form letter input by keeping only valid Persian letters.
 * Repeated letters are intentionally preserved: the filter engine counts them.
 */
/**
 * Sanitize UI input without folding آ/ا. Keeping the raw spelling in state lets
 * the آ/ا toggle reinterpret existing input without losing information.
 */
export function sanitizeLetterInput(input: string): string {
  return Array.from(normalizeDisplayWord(input))
    .filter((char) => PERSIAN_LETTER_SET.has(char))
    .join("");
}

export function normalizeLetters(
  input: string,
  alefMode: AlefMode = "same",
): string {
  const key = getMatchKey(input, alefMode);
  return Array.from(key)
    .filter((char) => PERSIAN_LETTER_SET.has(char))
    .join("");
}

export function extractLetters(
  input: string,
  alefMode: AlefMode = "same",
): string[] {
  return Array.from(normalizeLetters(input, alefMode));
}

export function normalizeLetter(
  input: string,
  alefMode: AlefMode = "same",
): string {
  return extractLetters(input, alefMode)[0] ?? "";
}

export function countLetters(
  input: string,
  alefMode: AlefMode = "same",
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const letter of extractLetters(input, alefMode)) {
    counts[letter] = (counts[letter] ?? 0) + 1;
  }
  return counts;
}

/**
 * A cleaned word is valid when every character is one of the Persian letters
 * (including "آ").
 */
export function isCleanPersianWord(input: string): boolean {
  const display = normalizeDisplayWord(input);
  if (!display) return false;
  return Array.from(display).every((char) => PERSIAN_LETTER_SET.has(char));
}

/** Word length as Persian letters, ignoring half-spaces and diacritics. */
export function persianWordLength(input: string): number {
  return Array.from(getMatchKey(input, "distinct")).length;
}

export function toPersianDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (digit) => {
    return PERSIAN_DIGITS[Number(digit)];
  });
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("fa-IR").format(value);
}

export function formatLengthLabel(length: number): string {
  return `${toPersianDigits(length)} حرفی`;
}
