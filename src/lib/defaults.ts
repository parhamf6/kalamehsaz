import type { WordFilters } from "./types";

export const MIN_SUPPORTED_LENGTH = 2;
export const MAX_SUPPORTED_LENGTH = 10;
export const DEFAULT_LENGTH = 5;
export const PAGE_SIZE = 48;
export const SUPPORTED_LENGTHS = Array.from(
  { length: MAX_SUPPORTED_LENGTH - MIN_SUPPORTED_LENGTH + 1 },
  (_, index) => MIN_SUPPORTED_LENGTH + index,
);

export function createEmptyGreen(): (string | null)[] {
  return Array.from({ length: MAX_SUPPORTED_LENGTH }, () => null);
}

export function createEmptyLetterGroups(): string[][] {
  return Array.from({ length: MAX_SUPPORTED_LENGTH }, () => []);
}

export function createDefaultFilters(): WordFilters {
  return {
    length: { mode: "exact", value: DEFAULT_LENGTH },
    green: createEmptyGreen(),
    yellow: createEmptyLetterGroups(),
    grayAt: createEmptyLetterGroups(),
    included: "",
    excluded: [],
    startsWith: "",
    endsWith: "",
    allowedLetters: "",
    allowRepetition: true,
    allowedMode: false,
    alefMode: "same",
  };
}

export function getPositionalLength(filters: WordFilters): number | null {
  if (filters.length.mode === "exact") return filters.length.value;
  return filters.length.min === filters.length.max
    ? filters.length.min
    : null;
}

export function getActiveLengths(filters: WordFilters): number[] {
  if (filters.length.mode === "exact") return [filters.length.value];
  const { min, max } = filters.length;
  return SUPPORTED_LENGTHS.filter(
    (length) => length >= Math.min(min, max) && length <= Math.max(min, max),
  );
}
