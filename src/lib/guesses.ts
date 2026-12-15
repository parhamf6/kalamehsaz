import { getPositionalLength } from "./defaults";
import { filterWords } from "./filter";
import {
  countLetters,
  extractLetters,
  normalizeLetter,
  PERSIAN_LETTERS,
} from "./persian";
import type { FilterIssue, FilterResult, WordFilters } from "./types";

export type TileColor = "gray" | "yellow" | "green";

export interface GuessTile {
  readonly letter: string;
  readonly color: TileColor;
}

export interface GuessRow {
  readonly id: string;
  readonly tiles: readonly GuessTile[];
}

export interface GuessPlan {
  /** Filters that encode every committed guess plus the advanced filters. */
  filters: WordFilters;
  /** Contradictions detected while combining rows. */
  issues: FilterIssue[];
  /** Fixed length of the guess board, or null in a true range. */
  activeLength: number | null;
  /** Rows that matched the active length and contributed constraints. */
  rowsApplied: number;
  /** Effective minimum number of copies per normalized letter. */
  required: Readonly<Record<string, number>>;
  /** Exact copy counts asserted by at least one gray tile. */
  exact: Readonly<Record<string, number>>;
}

interface NormalizedTile {
  letter: string;
  color: TileColor;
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

export function dedupeIssues(issues: readonly FilterIssue[]): FilterIssue[] {
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const key = issueKey(issue);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Deterministic Persian-alphabet order for generated filter strings. */
function sortLetters(letters: Iterable<string>): string[] {
  const set = new Set(letters);
  return PERSIAN_LETTERS.filter((letter) => set.has(letter));
}

export function makeGuessTiles(
  letters: string,
  colors: readonly TileColor[],
): GuessTile[] {
  return Array.from(letters).map((letter, index) => ({
    letter,
    color: colors[index] ?? "gray",
  }));
}

function normalizeRows(
  rows: readonly GuessRow[],
  length: number,
  alefMode: WordFilters["alefMode"],
): NormalizedTile[][] {
  const normalized: NormalizedTile[][] = [];

  for (const row of rows) {
    const tiles = row.tiles.map((tile) => ({
      letter: normalizeLetter(tile.letter, alefMode),
      color: tile.color,
    }));

    // A committed guess must be exactly the board length. Anything else is a
    // stale row (for example after an unconfirmed length change) and is ignored.
    if (tiles.length !== length || tiles.some((tile) => !tile.letter)) {
      continue;
    }

    normalized.push(tiles);
  }

  return normalized;
}

/**
 * Translate Wordle-style guess rows into the pure filter model.
 *
 * The important bit is that copies are counted per row, then reconciled with
 * `max`, not added across rows. A letter can be green in one guess and yellow
 * in another while referring to the same copy in the answer. Within one row,
 * every green and yellow tile still requires its own copy.
 *
 * Yellow positions are encoded as per-position exclusions (grayAt) so they can
 * forbid a position without contributing another required copy. Copy counts are
 * then supplied explicitly through `included`, where the advanced required
 * letters act as a lower bound rather than an additive count.
 */
export function buildGuessPlan(
  rows: readonly GuessRow[],
  baseFilters: WordFilters,
): GuessPlan {
  const issues: FilterIssue[] = [];
  const seenIssues = new Set<string>();
  const add = (issue: FilterIssue) => addIssue(issues, seenIssues, issue);
  const length = getPositionalLength(baseFilters);

  if (length === null) {
    const manual = countLetters(baseFilters.included, baseFilters.alefMode);
    return {
      filters: {
        ...baseFilters,
        green: [],
        yellow: [],
        grayAt: [],
      },
      issues,
      activeLength: null,
      rowsApplied: 0,
      required: manual,
      exact: {},
    };
  }

  const normalizedRows = normalizeRows(rows, length, baseFilters.alefMode);
  const greenAt = new Map<number, string>();
  const greenPositions = new Map<string, Set<number>>();
  const lowerByLetter = new Map<string, number>();
  const exactClaims = new Map<string, number[]>();
  const exclusionsAt: Set<string>[] = Array.from(
    { length },
    () => new Set<string>(),
  );

  for (const tiles of normalizedRows) {
    const rowCounts = new Map<string, number>();
    const rowGrays = new Set<string>();

    for (let position = 0; position < tiles.length; position += 1) {
      const { letter, color } = tiles[position];

      if (color === "green") {
        const existing = greenAt.get(position);
        if (existing === undefined) {
          greenAt.set(position, letter);
          const positions = greenPositions.get(letter) ?? new Set<number>();
          positions.add(position);
          greenPositions.set(letter, positions);
        } else if (existing !== letter) {
          add({
            code: "guess-green-conflict",
            params: {
              position: position + 1,
              first: existing,
              second: letter,
            },
          });
        }
        rowCounts.set(letter, (rowCounts.get(letter) ?? 0) + 1);
      } else if (color === "yellow") {
        rowCounts.set(letter, (rowCounts.get(letter) ?? 0) + 1);
      } else {
        rowGrays.add(letter);
      }
    }

    for (const [letter, count] of rowCounts) {
      lowerByLetter.set(
        letter,
        Math.max(lowerByLetter.get(letter) ?? 0, count),
      );
    }

    // A gray tile means this copy was not matched, so the row reveals the exact
    // number of copies: every green/yellow copy of that letter in this row.
    for (const letter of rowGrays) {
      const count = rowCounts.get(letter) ?? 0;
      const claims = exactClaims.get(letter) ?? [];
      claims.push(count);
      exactClaims.set(letter, claims);
    }
  }

  for (const tiles of normalizedRows) {
    for (let position = 0; position < tiles.length; position += 1) {
      const { letter, color } = tiles[position];
      if (color === "green") continue;

      const fixed = greenAt.get(position);
      if (fixed === letter) {
        add(
          color === "yellow"
            ? {
                code: "yellow-fixed-conflict",
                params: { position: position + 1, letter },
              }
            : {
                code: "gray-fixed-conflict",
                params: { position: position + 1, letter },
              },
        );
        continue;
      }

      // Both yellow and gray forbid this letter at this position. Position-only
      // exclusions do not add a required copy in the filter engine.
      exclusionsAt[position].add(letter);
    }
  }

  const exactByLetter = new Map<string, number>();
  for (const [letter, claims] of exactClaims) {
    const unique = Array.from(new Set(claims)).sort((a, b) => a - b);
    if (unique.length > 1) {
      add({
        code: "guess-count-conflict",
        params: {
          letter,
          first: unique[0],
          second: unique[1],
        },
      });
    }
    exactByLetter.set(letter, unique[unique.length - 1]);
  }

  const manualCounts = countLetters(
    baseFilters.included,
    baseFilters.alefMode,
  );
  const allLetters = new Set<string>([
    ...greenPositions.keys(),
    ...lowerByLetter.keys(),
    ...Object.keys(manualCounts),
    ...exactByLetter.keys(),
  ]);

  const required = new Map<string, number>();
  for (const letter of allLetters) {
    const greenCount = greenPositions.get(letter)?.size ?? 0;
    const rowMax = lowerByLetter.get(letter) ?? 0;
    const manual = manualCounts[letter] ?? 0;
    const lower = Math.max(greenCount, rowMax, manual);
    const exact = exactByLetter.get(letter);

    if (exact !== undefined && exact < lower) {
      add({
        code: "guess-exact-below-required",
        params: { letter, required: lower, exact },
      });
    }

    const target = exact === undefined ? lower : Math.max(lower, exact);
    if (target > 0 || exact !== undefined) {
      required.set(letter, target);
    }
  }

  const userExcluded = new Set(
    extractLetters(baseFilters.excluded.join(""), baseFilters.alefMode),
  );
  for (const letter of userExcluded) {
    if ((required.get(letter) ?? 0) > 0) {
      add({ code: "guess-excluded-conflict", params: { letter } });
    }
  }

  const excluded = new Set(userExcluded);
  for (const letter of exactByLetter.keys()) excluded.add(letter);

  let included = "";
  for (const letter of sortLetters(required.keys())) {
    const target = required.get(letter) ?? 0;
    const greenCount = greenPositions.get(letter)?.size ?? 0;
    const extra = Math.max(0, target - greenCount);
    included += letter.repeat(extra);
  }

  const green = Array.from(
    { length },
    (_, position) => greenAt.get(position) ?? null,
  );
  const yellow = Array.from({ length }, () => [] as string[]);
  const grayAt = exclusionsAt.map((letters) => sortLetters(letters));

  const filters: WordFilters = {
    ...baseFilters,
    green,
    yellow,
    grayAt,
    included,
    excluded: sortLetters(excluded),
  };

  return {
    filters,
    issues,
    activeLength: length,
    rowsApplied: normalizedRows.length,
    required: Object.fromEntries(
      sortLetters(required.keys()).map((letter) => [
        letter,
        required.get(letter) ?? 0,
      ]),
    ),
    exact: Object.fromEntries(
      sortLetters(exactByLetter.keys()).map((letter) => [
        letter,
        exactByLetter.get(letter) ?? 0,
      ]),
    ),
  };
}

/** Apply a plan and make sure plan-level contradictions suppress matches. */
export function applyPlan(
  words: readonly string[],
  plan: GuessPlan,
): FilterResult {
  const result = filterWords(words, plan.filters);
  const issues = dedupeIssues([...plan.issues, ...result.issues]);

  return {
    matches: issues.length > 0 ? [] : result.matches,
    issues,
    analysis: {
      ...result.analysis,
      issues,
    },
  };
}
