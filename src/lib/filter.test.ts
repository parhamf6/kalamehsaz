import { describe, expect, it } from "vitest";

import {
  createDefaultFilters,
  createEmptyGreen,
  createEmptyLetterGroups,
} from "./defaults";
import { filterWords, matchesFilters } from "./filter";
import {
  getMatchKey,
  isCleanPersianWord,
  normalizeDisplayWord,
  normalizeLetters,
  persianWordLength,
  toPersianDigits,
} from "./persian";
import type { FilterResult, WordFilters } from "./types";

const WORDS_4 = [
  "کتاب",
  "بابا",
  "آبان",
  "سلام",
  "کباب",
  "بابک",
  "برنج",
  "اپبب",
];

function filters(overrides: Partial<WordFilters> = {}): WordFilters {
  return { ...createDefaultFilters(), ...overrides };
}

function green(entries: Record<number, string>): (string | null)[] {
  const value = createEmptyGreen();
  for (const [index, letter] of Object.entries(entries)) {
    value[Number(index)] = letter;
  }
  return value;
}

function groups(entries: Record<number, string[]>): string[][] {
  const value = createEmptyLetterGroups();
  for (const [index, letters] of Object.entries(entries)) {
    value[Number(index)] = letters;
  }
  return value;
}

function matches(
  words: readonly string[],
  overrides: Partial<WordFilters> = {},
): string[] {
  return filterWords(words, filters(overrides)).matches;
}

function codes(result: FilterResult): string[] {
  return result.issues.map((issue) => issue.code);
}

describe("Persian normalization", () => {
  it("normalizes Arabic yeh and kaf to Persian forms", () => {
    expect(normalizeDisplayWord("كتاب علي")).toBe("کتاب علی");
    expect(normalizeLetters("يك", "distinct")).toBe("یک");
  });

  it("strips diacritics, tatweel and ZWNJ", () => {
    expect(normalizeDisplayWord("کِتاب")).toBe("کتاب");
    expect(normalizeDisplayWord("پیش‌بینی")).toBe("پیشبینی");
    expect(normalizeDisplayWord("کــتاب")).toBe("کتاب");
  });

  it("preserves آ/ا unless matching folds them", () => {
    expect(normalizeDisplayWord("آب")).toBe("آب");
    expect(getMatchKey("آب", "same")).toBe("اب");
    expect(getMatchKey("آب", "distinct")).toBe("آب");
  });

  it("counts length without half-spaces", () => {
    expect(persianWordLength("پیش‌بینی")).toBe(7);
    expect(persianWordLength("آب")).toBe(2);
  });

  it("rejects words outside the Persian alphabet", () => {
    expect(isCleanPersianWord("کتاب")).toBe(true);
    expect(isCleanPersianWord("abc")).toBe(false);
    expect(isCleanPersianWord("کتاب1")).toBe(false);
    expect(isCleanPersianWord("مسئله")).toBe(false);
  });

  it("converts Latin digits to Persian digits", () => {
    expect(toPersianDigits(123)).toBe("۱۲۳");
  });
});

describe("length filter", () => {
  it("defaults to exact 5 letters", () => {
    expect(matches(["پنجره", "کتاب", "آبان"])).toEqual(["پنجره"]);
  });

  it("supports exact length", () => {
    expect(
      matches(WORDS_4, { length: { mode: "exact", value: 4 } }),
    ).toHaveLength(WORDS_4.length);
    expect(
      matches(["کتاب", "بابا", "آب"], { length: { mode: "exact", value: 4 } }),
    ).toEqual(["کتاب", "بابا"]);
  });

  it("supports an inclusive range", () => {
    expect(
      matches(["آب", "باب", "کتاب", "کتابها"], {
        length: { mode: "range", min: 2, max: 4 },
      }),
    ).toEqual(["آب", "باب", "کتاب"]);
  });

  it("reports an invalid range", () => {
    const result = filterWords(["کتاب"], filters({
      length: { mode: "range", min: 6, max: 4 },
    }));
    expect(result.matches).toEqual([]);
    expect(codes(result)).toContain("invalid-range");
  });
});

describe("green positions", () => {
  it("requires a letter at the given position", () => {
    expect(
      matches(["کتاب", "کباب", "آبان"], {
        length: { mode: "exact", value: 4 },
        green: green({ 1: "ت" }),
      }),
    ).toEqual(["کتاب"]);
  });

  it("works with the آ/ا toggle", () => {
    const base = {
      length: { mode: "exact" as const, value: 2 },
      green: green({ 0: "ا" }),
    };
    expect(matches(["آب", "اب"], { ...base, alefMode: "same" })).toEqual([
      "آب",
      "اب",
    ]);
    expect(matches(["آب", "اب"], { ...base, alefMode: "distinct" })).toEqual([
      "اب",
    ]);
  });
});

describe("yellow positions", () => {
  it("requires the letter elsewhere, not at the marked position", () => {
    expect(
      matches(["کتاب", "بابک", "آبان"], {
        length: { mode: "exact", value: 4 },
        yellow: groups({ 0: ["ک"] }),
      }),
    ).toEqual(["بابک"]);
  });

  it("counts each yellow position as an additional required copy", () => {
    const result = matches(["اپبب", "آبپت", "بابا"], {
      length: { mode: "exact", value: 4 },
      yellow: groups({ 0: ["ب"], 1: ["ب"] }),
    });
    expect(result).toEqual(["اپبب"]);
  });

  it("deduplicates a repeated letter inside the same position", () => {
    expect(
      matches(["بابک"], {
        length: { mode: "exact", value: 4 },
        yellow: groups({ 0: ["ک", "ک"] }),
        excluded: ["ک"],
      }),
    ).toEqual(["بابک"]);
  });
});

describe("included letters", () => {
  it("requires a letter anywhere in the word", () => {
    expect(
      matches(WORDS_4, {
        length: { mode: "exact", value: 4 },
        included: "س",
      }),
    ).toEqual(["سلام"]);
  });

  it("requires twice as many copies when a letter is entered twice", () => {
    expect(
      matches(WORDS_4, {
        length: { mode: "exact", value: 4 },
        included: "بب",
      }),
    ).toEqual(["بابا", "کباب", "بابک", "اپبب"]);
  });

  it("respects the آ/ا toggle", () => {
    expect(
      matches(["آب", "اب"], {
        length: { mode: "exact", value: 2 },
        included: "ا",
        alefMode: "same",
      }),
    ).toEqual(["آب", "اب"]);
    expect(
      matches(["آب", "اب"], {
        length: { mode: "exact", value: 2 },
        included: "ا",
        alefMode: "distinct",
      }),
    ).toEqual(["اب"]);
  });
});

describe("excluded letters", () => {
  it("removes words containing a globally excluded letter", () => {
    expect(
      matches(WORDS_4, {
        length: { mode: "exact", value: 4 },
        excluded: ["ک"],
      }),
    ).toEqual(["بابا", "آبان", "سلام", "برنج", "اپبب"]);
  });

  it("distinguishes آ from ا when requested", () => {
    expect(
      matches(["آب", "اب"], {
        length: { mode: "exact", value: 2 },
        excluded: ["آ"],
        alefMode: "distinct",
      }),
    ).toEqual(["اب"]);
    expect(
      matches(["آب", "اب"], {
        length: { mode: "exact", value: 2 },
        excluded: ["آ"],
        alefMode: "same",
      }),
    ).toEqual([]);
  });
});

describe("Wordle duplicate-letter rule", () => {
  it("turns excluded + green into an exact copy count", () => {
    expect(
      matches(["برنج", "بابا", "بابک"], {
        length: { mode: "exact", value: 4 },
        green: green({ 0: "ب" }),
        excluded: ["ب"],
      }),
    ).toEqual(["برنج"]);
  });

  it("turns excluded + included twice into exactly two copies", () => {
    expect(
      matches(["بابا", "برنج", "بابک"], {
        length: { mode: "exact", value: 4 },
        excluded: ["ب"],
        included: "بب",
      }),
    ).toEqual(["بابا", "بابک"]);
  });

  it("turns excluded + yellow into exactly one copy elsewhere", () => {
    expect(
      matches(["آبان", "بابا", "کباب"], {
        length: { mode: "exact", value: 4 },
        excluded: ["ب"],
        yellow: groups({ 0: ["ب"] }),
      }),
    ).toEqual(["آبان"]);
  });

  it("adds green and included copies together", () => {
    expect(
      matches(["بابا", "برنج"], {
        length: { mode: "exact", value: 4 },
        green: green({ 0: "ب" }),
        excluded: ["ب"],
        included: "ب",
      }),
    ).toEqual(["بابا"]);
  });

  it("does not loosen a plain gray letter", () => {
    expect(
      matches(["بابا", "کتاب"], {
        length: { mode: "exact", value: 4 },
        excluded: ["ب"],
      }),
    ).toEqual([]);
  });
});

describe("per-position gray letters", () => {
  it("forbids a letter at one position without excluding it elsewhere", () => {
    expect(
      matches(["بابا", "آبان", "کتاب"], {
        length: { mode: "exact", value: 4 },
        grayAt: groups({ 0: ["ب"] }),
      }),
    ).toEqual(["آبان", "کتاب"]);
  });

  it("is compatible with yellow at the same position", () => {
    const result = filterWords(["آبان"], filters({
      length: { mode: "exact", value: 4 },
      yellow: groups({ 0: ["ب"] }),
      grayAt: groups({ 0: ["ب"] }),
    }));
    expect(result.issues).toEqual([]);
    expect(result.matches).toEqual(["آبان"]);
  });

  it("conflicts with a fixed letter at the same position", () => {
    const result = filterWords(["کتاب"], filters({
      length: { mode: "exact", value: 4 },
      green: green({ 0: "ک" }),
      grayAt: groups({ 0: ["ک"] }),
    }));
    expect(codes(result)).toContain("gray-fixed-conflict");
  });
});

describe("starts with and ends with", () => {
  it("filters by a prefix", () => {
    expect(
      matches(WORDS_4, {
        length: { mode: "exact", value: 4 },
        startsWith: "کت",
      }),
    ).toEqual(["کتاب"]);
  });

  it("filters by a suffix", () => {
    expect(
      matches(WORDS_4, {
        length: { mode: "exact", value: 4 },
        endsWith: "اب",
      }),
    ).toEqual(["کتاب", "کباب"]);
  });

  it("combines prefix and suffix", () => {
    expect(
      matches(WORDS_4, {
        length: { mode: "exact", value: 4 },
        startsWith: "ک",
        endsWith: "ب",
      }),
    ).toEqual(["کتاب", "کباب"]);
  });

  it("works when prefix and suffix overlap", () => {
    expect(
      matches(["آب"], {
        length: { mode: "exact", value: 2 },
        startsWith: "آب",
        endsWith: "ب",
      }),
    ).toEqual(["آب"]);
  });

  it("reports a prefix/suffix pattern conflict", () => {
    const result = filterWords(["کتب"], filters({
      length: { mode: "exact", value: 3 },
      startsWith: "کت",
      endsWith: "بک",
    }));
    expect(codes(result)).toContain("pattern-conflict");
  });

  it("reports a prefix longer than the word", () => {
    const result = filterWords(["آب"], filters({
      length: { mode: "exact", value: 2 },
      startsWith: "آبب",
    }));
    expect(codes(result)).toContain("affix-too-long");
  });
});

describe("allowed letters mode", () => {
  const base: Partial<WordFilters> = {
    length: { mode: "exact", value: 4 },
    allowedMode: true,
    allowedLetters: "کتابن",
  };

  it("keeps only words built from the allowed set", () => {
    expect(matches(WORDS_4, base)).toEqual([
      "کتاب",
      "بابا",
      "آبان",
      "کباب",
      "بابک",
    ]);
  });

  it("respects the آ/ا toggle", () => {
    expect(matches(["آبان"], { ...base, alefMode: "same" })).toEqual(["آبان"]);
    expect(matches(["آبان"], { ...base, alefMode: "distinct" })).toEqual([]);
  });

  it("allows repetition by default", () => {
    expect(
      matches(["بابا"], { ...base, allowRepetition: true }),
    ).toEqual(["بابا"]);
  });

  it("rejects repeated letters when repetition is off", () => {
    expect(
      matches(["کتاب", "بابا", "کباب"], {
        ...base,
        allowRepetition: false,
      }),
    ).toEqual(["کتاب"]);
  });

  it("reports an empty allowed set", () => {
    const result = filterWords(["کتاب"], filters({
      ...base,
      allowedLetters: "",
    }));
    expect(codes(result)).toContain("allowed-empty");
  });

  it("reports a required letter outside the allowed set", () => {
    const result = filterWords(["کتاب"], filters({
      ...base,
      allowedLetters: "کتب",
      included: "ا",
    }));
    expect(codes(result)).toContain("required-not-allowed");
  });

  it("reports a pattern letter outside the allowed set", () => {
    const result = filterWords(["سلام"], filters({
      ...base,
      allowedLetters: "کتاب",
      startsWith: "س",
    }));
    expect(codes(result)).toContain("pattern-not-allowed");
  });

  it("reports an allowed set too small for no-repetition words", () => {
    const result = filterWords(["کتاب"], filters({
      ...base,
      allowedLetters: "کتب",
      allowRepetition: false,
    }));
    expect(codes(result)).toContain("allowed-too-small");
  });

  it("reports repeated required letters when repetition is off", () => {
    const result = filterWords(["کتاب"], filters({
      ...base,
      allowRepetition: false,
      included: "بب",
    }));
    expect(codes(result)).toContain("allowed-no-repetition");
  });
});

describe("range mode and positions", () => {
  it("ignores position filters in a true range", () => {
    expect(
      matches(["کتاب", "آبان", "بابا", "باب"], {
        length: { mode: "range", min: 3, max: 5 },
        green: green({ 0: "ک" }),
        yellow: groups({ 0: ["ب"] }),
      }),
    ).toEqual(["کتاب", "آبان", "بابا", "باب"]);
  });

  it("uses positions when min and max are equal", () => {
    expect(
      matches(["کتاب", "آبان"], {
        length: { mode: "range", min: 4, max: 4 },
        green: green({ 0: "ک" }),
      }),
    ).toEqual(["کتاب"]);
  });

  it("still applies prefix and suffix filters in a range", () => {
    expect(
      matches(["کتاب", "آبان", "بابا"], {
        length: { mode: "range", min: 3, max: 5 },
        startsWith: "آ",
      }),
    ).toEqual(["آبان"]);
  });
});

describe("combined filters and contradictions", () => {
  it("combines filters with AND", () => {
    expect(
      matches(["کتاب", "کباب", "بابا", "سلام"], {
        length: { mode: "exact", value: 4 },
        included: "ا",
        excluded: ["س"],
        startsWith: "ک",
        endsWith: "ب",
      }),
    ).toEqual(["کتاب", "کباب"]);
  });

  it("reports green/yellow conflict at one position", () => {
    const result = filterWords(["کتاب"], filters({
      length: { mode: "exact", value: 4 },
      green: green({ 0: "ک" }),
      yellow: groups({ 0: ["ک"] }),
    }));
    expect(codes(result)).toContain("yellow-fixed-conflict");
  });

  it("reports required copies exceeding the word length", () => {
    const result = filterWords(["آب"], filters({
      length: { mode: "exact", value: 2 },
      included: "ببب",
    }));
    expect(codes(result)).toContain("required-exceeds-length");
  });

  it("reports a fixed pattern exceeding the allowed copies", () => {
    const result = filterWords(["بب"], filters({
      length: { mode: "exact", value: 2 },
      excluded: ["ب"],
      included: "ب",
      startsWith: "ب",
      endsWith: "ب",
    }));
    expect(codes(result)).toContain("pattern-exceeds-required");
  });

  it("reports a fixed prefix letter that is globally excluded", () => {
    const result = filterWords(["کتاب"], filters({
      length: { mode: "exact", value: 4 },
      excluded: ["ک"],
      startsWith: "ک",
    }));
    expect(codes(result)).toContain("pattern-excluded");
  });

  it("keeps the original آ spelling in results", () => {
    const result = filterWords(["آب"], filters({
      length: { mode: "exact", value: 2 },
      green: green({ 0: "ا" }),
      alefMode: "same",
    }));
    expect(result.matches).toEqual(["آب"]);
  });
});

describe("matchesFilters", () => {
  it("is a convenient pure predicate", () => {
    const base = filters({
      length: { mode: "exact", value: 4 },
      green: green({ 0: "ب" }),
      excluded: ["ب"],
    });
    expect(matchesFilters("برنج", base)).toBe(true);
    expect(matchesFilters("بابا", base)).toBe(false);
  });
});
