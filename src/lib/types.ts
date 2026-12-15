export type AlefMode = "same" | "distinct";

export type LengthFilter =
  | { mode: "exact"; value: number }
  | { mode: "range"; min: number; max: number };

export interface WordFilters {
  length: LengthFilter;
  /** One letter per position; null/empty means unknown. */
  green: readonly (string | null)[];
  /** Per position: letters known to be in the word, but not at that position. */
  yellow: readonly (readonly string[])[];
  /** Per position: letters forbidden at that position, without a global exclusion. */
  grayAt: readonly (readonly string[])[];
  /** Letters that must occur, position unknown. Repeated letters raise the count. */
  included: string;
  /** Globally excluded letters. */
  excluded: readonly string[];
  startsWith: string;
  endsWith: string;
  /** When allowedMode is on, only these letters may occur. */
  allowedLetters: string;
  allowRepetition: boolean;
  allowedMode: boolean;
  alefMode: AlefMode;
}

export type FilterIssueCode =
  | "invalid-range"
  | "required-exceeds-length"
  | "pattern-conflict"
  | "yellow-fixed-conflict"
  | "gray-fixed-conflict"
  | "affix-too-long"
  | "required-not-allowed"
  | "pattern-not-allowed"
  | "pattern-excluded"
  | "pattern-exceeds-required"
  | "allowed-empty"
  | "allowed-no-repetition"
  | "allowed-too-small"
  | "guess-green-conflict"
  | "guess-count-conflict"
  | "guess-exact-below-required"
  | "guess-excluded-conflict";

export interface FilterIssue {
  code: FilterIssueCode;
  params?: Record<string, string | number>;
}

export interface FilterAnalysis {
  issues: FilterIssue[];
  /** Required copies per normalized letter. */
  required: Record<string, number>;
  /** Exact length used for position filters, or null in a true range. */
  positionalLength: number | null;
  /** Fixed letters per position (green + startsWith + endsWith). */
  pattern: (string | null)[];
  minLength: number;
  maxLength: number;
  allowedLetters: string[];
  excludedLetters: string[];
  /** Minimum total copies demanded by required letters and fixed positions. */
  minCopies: number;
}

export interface FilterResult {
  matches: string[];
  issues: FilterIssue[];
  analysis: FilterAnalysis;
}

export interface DataManifest {
  generatedAt: string;
  source: {
    name: string;
    url: string;
    license: string;
    upstream: string;
  };
  minLength: number;
  maxLength: number;
  total: number;
  lengths: Array<{ length: number; count: number }>;
  notes: string[];
}
