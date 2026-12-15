import {
  extractLetters,
  getMatchKey,
  normalizeLetter,
  normalizeLetters,
} from "./persian";
import type {
  AlefMode,
  FilterAnalysis,
  FilterIssue,
  FilterResult,
  WordFilters,
} from "./types";

interface CompiledFilters {
  minLength: number;
  maxLength: number;
  positionalLength: number | null;
  pattern: (string | null)[];
  yellowAt: Set<string>[];
  grayAt: Set<string>[];
  required: Map<string, number>;
  excluded: Set<string>;
  allowed: Set<string> | null;
  allowRepetition: boolean;
  startsWith: string;
  endsWith: string;
  alefMode: AlefMode;
  issues: FilterIssue[];
  analysis: FilterAnalysis;
}

function issueKey(issue: FilterIssue): string {
  return `${issue.code}:${JSON.stringify(issue.params ?? {})}`;
}

function addIssue(
  issues: FilterIssue[],
  seen: Set<string>,
  issue: FilterIssue,
): void {
  const key = issueKey(issue);
  if (seen.has(key)) return;
  seen.add(key);
  issues.push(issue);
}

function uniqueLetters(items: readonly (string | null | undefined)[], alefMode: AlefMode): string[] {
  const set = new Set<string>();
  for (const item of items) {
    if (!item) continue;
    for (const letter of extractLetters(item, alefMode)) set.add(letter);
  }
  return Array.from(set);
}

function countStringLetters(value: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const letter of Array.from(value)) {
    counts.set(letter, (counts.get(letter) ?? 0) + 1);
  }
  return counts;
}

function compileFilters(filters: WordFilters): CompiledFilters {
  const issues: FilterIssue[] = [];
  const seenIssues = new Set<string>();
  const add = (issue: FilterIssue) => addIssue(issues, seenIssues, issue);

  const alefMode = filters.alefMode;

  let minLength: number;
  let maxLength: number;
  let positionalLength: number | null;

  if (filters.length.mode === "exact") {
    const value = filters.length.value;
    minLength = value;
    maxLength = value;
    positionalLength = value;
    if (value < 1) {
      add({ code: "invalid-range", params: { min: value, max: value } });
    }
  } else {
    const rawMin = filters.length.min;
    const rawMax = filters.length.max;
    minLength = Math.min(rawMin, rawMax);
    maxLength = Math.max(rawMin, rawMax);
    positionalLength = rawMin === rawMax ? rawMin : null;
    if (rawMin > rawMax || rawMin < 1) {
      add({ code: "invalid-range", params: { min: rawMin, max: rawMax } });
    }
  }

  const startsWith = normalizeLetters(filters.startsWith, alefMode);
  const endsWith = normalizeLetters(filters.endsWith, alefMode);
  const startsLetters = Array.from(startsWith);
  const endsLetters = Array.from(endsWith);

  const required = new Map<string, number>();
  const excluded = new Set<string>();
  const pattern: (string | null)[] =
    positionalLength === null ? [] : Array(positionalLength).fill(null);
  const yellowAt: Set<string>[] = [];
  const grayAt: Set<string>[] = [];

  const patternCounts = new Map<string, number>();
  const placePattern = (position: number, letter: string) => {
    const existing = pattern[position];
    if (existing && existing !== letter) {
      add({
        code: "pattern-conflict",
        params: { position: position + 1, first: existing, second: letter },
      });
      return;
    }
    pattern[position] = letter;
  };

  if (positionalLength !== null) {
    for (let index = 0; index < positionalLength; index += 1) {
      const greenLetter = normalizeLetter(
        filters.green[index] ?? "",
        alefMode,
      );
      if (greenLetter) {
        pattern[index] = greenLetter;
        required.set(greenLetter, (required.get(greenLetter) ?? 0) + 1);
      }
    }

    for (let index = 0; index < positionalLength; index += 1) {
      const yellowLetters = uniqueLetters(
        filters.yellow[index] ?? [],
        alefMode,
      );
      yellowAt[index] = new Set(yellowLetters);
      for (const letter of yellowLetters) {
        required.set(letter, (required.get(letter) ?? 0) + 1);
      }

      const grayLetters = uniqueLetters(filters.grayAt[index] ?? [], alefMode);
      grayAt[index] = new Set(grayLetters);
    }
  }

  if (startsLetters.length > 0) {
    if (positionalLength !== null && startsLetters.length > positionalLength) {
      add({
        code: "affix-too-long",
        params: { side: "starts", length: startsLetters.length },
      });
    } else if (positionalLength === null && startsLetters.length > maxLength) {
      add({
        code: "affix-too-long",
        params: { side: "starts", length: startsLetters.length },
      });
    } else if (positionalLength !== null) {
      startsLetters.forEach((letter, index) => placePattern(index, letter));
    }
  }

  if (endsLetters.length > 0) {
    if (positionalLength !== null && endsLetters.length > positionalLength) {
      add({
        code: "affix-too-long",
        params: { side: "ends", length: endsLetters.length },
      });
    } else if (positionalLength === null && endsLetters.length > maxLength) {
      add({
        code: "affix-too-long",
        params: { side: "ends", length: endsLetters.length },
      });
    } else if (positionalLength !== null) {
      const offset = positionalLength - endsLetters.length;
      endsLetters.forEach((letter, index) => {
        placePattern(offset + index, letter);
      });
    }
  }

  for (const letter of extractLetters(filters.included, alefMode)) {
    required.set(letter, (required.get(letter) ?? 0) + 1);
  }

  for (const letter of extractLetters(filters.excluded.join(""), alefMode)) {
    excluded.add(letter);
  }

  let allowed: Set<string> | null = null;
  if (filters.allowedMode) {
    allowed = new Set(extractLetters(filters.allowedLetters, alefMode));
  }

  if (positionalLength !== null) {
    for (const letter of pattern) {
      if (!letter) continue;
      patternCounts.set(letter, (patternCounts.get(letter) ?? 0) + 1);
    }
  }

  for (let index = 0; index < pattern.length; index += 1) {
    const letter = pattern[index];
    if (!letter) continue;
    if (yellowAt[index]?.has(letter)) {
      add({
        code: "yellow-fixed-conflict",
        params: { position: index + 1, letter },
      });
    }
    if (grayAt[index]?.has(letter)) {
      add({
        code: "gray-fixed-conflict",
        params: { position: index + 1, letter },
      });
    }
  }

  const allLetters = new Set<string>([
    ...required.keys(),
    ...patternCounts.keys(),
  ]);
  let minCopies = 0;
  for (const letter of allLetters) {
    minCopies += Math.max(
      required.get(letter) ?? 0,
      patternCounts.get(letter) ?? 0,
    );
  }

  const lengthLimit = positionalLength ?? maxLength;
  if (minCopies > lengthLimit) {
    add({
      code: "required-exceeds-length",
      params: { minCopies, length: lengthLimit },
    });
  }

  const affixCounts = new Map<string, number>();
  for (const letter of [...startsLetters, ...endsLetters]) {
    affixCounts.set(letter, (affixCounts.get(letter) ?? 0) + 1);
  }

  for (const [letter, affixCount] of affixCounts) {
    if (allowed && !allowed.has(letter)) {
      add({ code: "pattern-not-allowed", params: { letter } });
    }
    if (excluded.has(letter) && !required.has(letter)) {
      add({ code: "pattern-excluded", params: { letter } });
    }
    if (allowed && !filters.allowRepetition) {
      const inStarts = countStringLetters(startsWith).get(letter) ?? 0;
      const inEnds = countStringLetters(endsWith).get(letter) ?? 0;
      if (inStarts > 1 || inEnds > 1) {
        add({
          code: "allowed-no-repetition",
          params: { letter, count: affixCount },
        });
      }
    }
  }

  for (const [letter, requiredCount] of required) {
    if (allowed && !allowed.has(letter)) {
      add({ code: "required-not-allowed", params: { letter } });
    }
    if (allowed && !filters.allowRepetition && requiredCount > 1) {
      add({
        code: "allowed-no-repetition",
        params: { letter, count: requiredCount },
      });
    }
  }

  for (const [letter, patternCount] of patternCounts) {
    if (excluded.has(letter)) {
      const requiredCount = required.get(letter) ?? 0;
      if (patternCount > requiredCount) {
        add({
          code: "pattern-exceeds-required",
          params: { letter, required: requiredCount, pattern: patternCount },
        });
      }
    }
    if (allowed && !filters.allowRepetition && patternCount > 1) {
      add({
        code: "allowed-no-repetition",
        params: { letter, count: patternCount },
      });
    }
  }

  if (allowed) {
    if (allowed.size === 0) {
      add({ code: "allowed-empty" });
    }
    if (!filters.allowRepetition) {
      const shortestAllowedLength = positionalLength ?? minLength;
      if (shortestAllowedLength > allowed.size) {
        add({
          code: "allowed-too-small",
          params: { length: shortestAllowedLength, allowed: allowed.size },
        });
      }
    }
  }

  const analysis: FilterAnalysis = {
    issues,
    required: Object.fromEntries(required),
    positionalLength,
    pattern,
    minLength,
    maxLength,
    allowedLetters: allowed ? Array.from(allowed) : [],
    excludedLetters: Array.from(excluded),
    minCopies,
  };

  return {
    minLength,
    maxLength,
    positionalLength,
    pattern,
    yellowAt,
    grayAt,
    required,
    excluded,
    allowed,
    allowRepetition: filters.allowRepetition,
    startsWith,
    endsWith,
    alefMode,
    issues,
    analysis,
  };
}

function wordMatchesCompiled(word: string, compiled: CompiledFilters): boolean {
  const key = getMatchKey(word, compiled.alefMode);
  const letters = Array.from(key);

  if (letters.length < compiled.minLength || letters.length > compiled.maxLength) {
    return false;
  }
  if (
    compiled.positionalLength !== null &&
    letters.length !== compiled.positionalLength
  ) {
    return false;
  }

  if (compiled.startsWith && !key.startsWith(compiled.startsWith)) {
    return false;
  }
  if (compiled.endsWith && !key.endsWith(compiled.endsWith)) {
    return false;
  }

  if (compiled.positionalLength !== null) {
    for (let index = 0; index < compiled.positionalLength; index += 1) {
      const fixed = compiled.pattern[index];
      if (fixed && letters[index] !== fixed) return false;
      if (
        compiled.yellowAt[index]?.size &&
        compiled.yellowAt[index].has(letters[index])
      ) {
        return false;
      }
      if (
        compiled.grayAt[index]?.size &&
        compiled.grayAt[index].has(letters[index])
      ) {
        return false;
      }
    }
  }

  const counts = new Map<string, number>();
  for (const letter of letters) {
    counts.set(letter, (counts.get(letter) ?? 0) + 1);
  }

  for (const [letter, requiredCount] of compiled.required) {
    const actualCount = counts.get(letter) ?? 0;
    if (compiled.excluded.has(letter)) {
      if (actualCount !== requiredCount) return false;
    } else if (actualCount < requiredCount) {
      return false;
    }
  }

  for (const letter of compiled.excluded) {
    if (!compiled.required.has(letter) && (counts.get(letter) ?? 0) > 0) {
      return false;
    }
  }

  if (compiled.allowed) {
    if (compiled.allowed.size === 0) return false;
    for (const [letter, count] of counts) {
      if (!compiled.allowed.has(letter)) return false;
      if (!compiled.allowRepetition && count > 1) return false;
    }
  }

  return true;
}

/** Validate filters and expose derived constraints (used for UI badges). */
export function analyzeFilters(filters: WordFilters): FilterAnalysis {
  return compileFilters(filters).analysis;
}

/**
 * The single pure entry point used by the UI. It compiles the filters once and
 * tests every candidate word, so filtering 60k+ words stays fast.
 */
export function filterWords(
  words: readonly string[],
  filters: WordFilters,
): FilterResult {
  const compiled = compileFilters(filters);
  if (compiled.issues.length > 0) {
    return {
      matches: [],
      issues: compiled.issues,
      analysis: compiled.analysis,
    };
  }

  return {
    matches: words.filter((word) => wordMatchesCompiled(word, compiled)),
    issues: [],
    analysis: compiled.analysis,
  };
}

/** Convenience helper for tests and one-off checks. */
export function matchesFilters(word: string, filters: WordFilters): boolean {
  const compiled = compileFilters(filters);
  if (compiled.issues.length > 0) return false;
  return wordMatchesCompiled(word, compiled);
}
