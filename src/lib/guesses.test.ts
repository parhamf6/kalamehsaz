import { describe, expect, it } from "vitest";

import { createDefaultFilters } from "./defaults";
import { matchesFilters } from "./filter";
import {
  applyPlan,
  buildGuessPlan,
  makeGuessTiles,
  type GuessRow,
  type GuessTile,
  type TileColor,
} from "./guesses";
import { countLetters } from "./persian";
import type { WordFilters } from "./types";

const COLOR_CODES: Record<string, TileColor> = {
  g: "green",
  y: "yellow",
  x: "gray",
};

function row(letters: string, colors: string): GuessRow {
  return {
    id: `${letters}-${colors}`,
    tiles: makeGuessTiles(
      letters,
      Array.from(colors, (code) => COLOR_CODES[code] ?? "gray"),
    ),
  };
}

function tiles(letters: string, colors: string): GuessTile[] {
  return makeGuessTiles(
    letters,
    Array.from(colors, (code) => COLOR_CODES[code] ?? "gray"),
  );
}

function base(overrides: Partial<WordFilters> = {}): WordFilters {
  return {
    ...createDefaultFilters(),
    length: { mode: "exact", value: 4 },
    ...overrides,
  };
}

function requiredCount(plan: ReturnType<typeof buildGuessPlan>, letter: string) {
  return plan.required[letter] ?? 0;
}

function includedCount(
  plan: ReturnType<typeof buildGuessPlan>,
  letter: string,
) {
  return countLetters(plan.filters.included, plan.filters.alefMode)[letter] ?? 0;
}

function codes(plan: ReturnType<typeof buildGuessPlan>): string[] {
  return plan.issues.map((issue) => issue.code);
}

describe("guess rows to filters", () => {
  it("turns an all-gray guess into global exclusions", () => {
    const plan = buildGuessPlan(
      [row("کتب", "xxx")],
      base({ length: { mode: "exact", value: 3 } }),
    );

    expect(plan.rowsApplied).toBe(1);
    expect(plan.filters.excluded).toEqual(expect.arrayContaining(["ک", "ت", "ب"]));
    expect(matchesFilters("کتب", plan.filters)).toBe(false);
    expect(matchesFilters("سرد", plan.filters)).toBe(true);
  });

  it("fixes green positions", () => {
    const plan = buildGuessPlan([row("کتاب", "gxxx")], base());

    expect(plan.filters.green).toEqual(["ک", null, null, null]);
    expect(matchesFilters("کرمد", plan.filters)).toBe(true);
    expect(matchesFilters("مکتب", plan.filters)).toBe(false);
  });

  it("forbids a yellow position but allows the letter elsewhere", () => {
    const plan = buildGuessPlan([row("کتاب", "yxxx")], base());

    expect(plan.required["ک"]).toBe(1);
    expect(matchesFilters("کرمد", plan.filters)).toBe(false);
    expect(matchesFilters("مرکد", plan.filters)).toBe(true);
    expect(matchesFilters("مردد", plan.filters)).toBe(false);
  });

  it("requires two copies for two yellow tiles in one guess", () => {
    const plan = buildGuessPlan([row("ممبب", "yyxx")], base());

    expect(requiredCount(plan, "م")).toBe(2);
    expect(matchesFilters("ککمم", plan.filters)).toBe(true);
    expect(matchesFilters("ککمک", plan.filters)).toBe(false);
  });

  it("requires two copies for a green and a yellow of the same letter", () => {
    const plan = buildGuessPlan([row("ممبب", "gyxx")], base());

    expect(requiredCount(plan, "م")).toBe(2);
    expect(matchesFilters("مکمک", plan.filters)).toBe(true);
    expect(matchesFilters("مککک", plan.filters)).toBe(false);
  });
});

describe("cross-row reconciliation", () => {
  it("does not add copies when two rows saw the same copy", () => {
    // Row 1 fixes م at position 1 and marks ا yellow at position 4.
    // Row 2 fixes ا at position 2 and marks م yellow at position 4.
    // Both yellow/green pairs refer to the same single copy of each letter.
    const plan = buildGuessPlan(
      [row("مثلا", "gxxy"), row("عالم", "xgxy")],
      base(),
    );

    expect(requiredCount(plan, "م")).toBe(1);
    expect(requiredCount(plan, "ا")).toBe(1);
    expect(includedCount(plan, "م")).toBe(0);
    expect(includedCount(plan, "ا")).toBe(0);
    expect(matchesFilters("مادر", plan.filters)).toBe(true);
    expect(matchesFilters("مامر", plan.filters)).toBe(true);
  });

  it("uses the maximum per-row lower bound across guesses", () => {
    const plan = buildGuessPlan(
      [row("مببب", "yxxx"), row("بمبب", "xyxx")],
      base(),
    );

    expect(requiredCount(plan, "م")).toBe(1);
    expect(matchesFilters("ککمک", plan.filters)).toBe(true);
    expect(matchesFilters("ککمم", plan.filters)).toBe(true);
    expect(matchesFilters("کککک", plan.filters)).toBe(false);
  });

  it("turns gray plus colored copies into an exact count", () => {
    const plan = buildGuessPlan(
      [row("مممبب", "gyxxx")],
      base({ length: { mode: "exact", value: 5 } }),
    );

    expect(requiredCount(plan, "م")).toBe(2);
    expect(plan.exact["م"]).toBe(2);
    expect(matchesFilters("مککمک", plan.filters)).toBe(true);
    expect(matchesFilters("مککمم", plan.filters)).toBe(false);
    expect(matchesFilters("مکککک", plan.filters)).toBe(false);
  });

  it("turns gray plus one green into exactly one copy", () => {
    const plan = buildGuessPlan(
      [row("مممبب", "gxxxx")],
      base({ length: { mode: "exact", value: 5 } }),
    );

    expect(requiredCount(plan, "م")).toBe(1);
    expect(plan.exact["م"]).toBe(1);
    expect(matchesFilters("مکککک", plan.filters)).toBe(true);
    expect(matchesFilters("مککمک", plan.filters)).toBe(false);
  });

  it("detects contradictory exact counts from two guesses", () => {
    const plan = buildGuessPlan(
      [
        row("مممبب", "gyxxx", ),
        row("مممبب", "gxxxx"),
      ],
      base({ length: { mode: "exact", value: 5 } }),
    );

    expect(codes(plan)).toContain("guess-count-conflict");
  });

  it("detects an exact count below the required lower bound", () => {
    const plan = buildGuessPlan(
      [
        row("ببممب", "xxggx"),
        row("مممبب", "gxxxx"),
      ],
      base({ length: { mode: "exact", value: 5 } }),
    );

    expect(codes(plan)).toContain("guess-exact-below-required");
    expect(requiredCount(plan, "م")).toBe(3);
  });

  it("detects two different green letters at one position", () => {
    const plan = buildGuessPlan(
      [row("مککک", "gxxx"), row("بککک", "gxxx")],
      base(),
    );

    expect(codes(plan)).toContain("guess-green-conflict");
    expect(
      applyPlan(["مککک"], plan).matches,
    ).toEqual([]);
  });

  it("detects yellow and green at the same position across rows", () => {
    const plan = buildGuessPlan(
      [row("مککک", "gxxx"), row("ممبب", "yxxx")],
      base(),
    );

    expect(codes(plan)).toContain("yellow-fixed-conflict");
  });

  it("detects gray and green at the same position across rows", () => {
    const plan = buildGuessPlan(
      [row("مککک", "gxxx"), row("ممبب", "xxxx")],
      base(),
    );

    expect(codes(plan)).toContain("gray-fixed-conflict");
  });
});

describe("advanced filters and guesses", () => {
  it("treats required letters as a lower bound, not an extra copy", () => {
    const plan = buildGuessPlan(
      [row("مککک", "gxxx")],
      base({ included: "م" }),
    );

    expect(requiredCount(plan, "م")).toBe(1);
    expect(includedCount(plan, "م")).toBe(0);
  });

  it("adds only the copies that exceed the guessed lower bound", () => {
    const plan = buildGuessPlan(
      [row("مککک", "gxxx")],
      base({ included: "مم" }),
    );

    expect(requiredCount(plan, "م")).toBe(2);
    expect(includedCount(plan, "م")).toBe(1);
  });

  it("reports a user-excluded letter that a guess requires", () => {
    const plan = buildGuessPlan(
      [row("مککک", "gxxx")],
      base({ excluded: ["م"] }),
    );

    expect(codes(plan)).toContain("guess-excluded-conflict");
  });

  it("keeps start/end filters and surfaces their conflicts", () => {
    const plan = buildGuessPlan(
      [row("مککک", "gxxx")],
      base({ startsWith: "ب" }),
    );

    expect(plan.filters.startsWith).toBe("ب");
    expect(
      applyPlan(["بککک"], plan).issues.map((issue) => issue.code),
    ).toContain("pattern-conflict");
  });

  it("folds alef only in same mode", () => {
    const same = buildGuessPlan(
      [row("آب", "gg")],
      base({ length: { mode: "exact", value: 2 }, alefMode: "same" }),
    );
    const distinct = buildGuessPlan(
      [row("آب", "gg")],
      base({ length: { mode: "exact", value: 2 }, alefMode: "distinct" }),
    );

    expect(same.filters.green).toEqual(["ا", "ب"]);
    expect(distinct.filters.green).toEqual(["آ", "ب"]);
    expect(matchesFilters("آب", same.filters)).toBe(true);
    expect(matchesFilters("اب", same.filters)).toBe(true);
    expect(matchesFilters("آب", distinct.filters)).toBe(true);
    expect(matchesFilters("اب", distinct.filters)).toBe(false);
  });
});

describe("plan edge cases", () => {
  it("ignores rows whose length no longer matches the board", () => {
    const plan = buildGuessPlan([row("کتب", "xxx")], base());

    expect(plan.rowsApplied).toBe(0);
    expect(plan.filters.excluded).toEqual([]);
    expect(matchesFilters("کتاب", plan.filters)).toBe(true);
  });

  it("ignores guesses in a true range and keeps advanced filters", () => {
    const plan = buildGuessPlan(
      [row("کتب", "xxx")],
      base({
        length: { mode: "range", min: 3, max: 4 },
        included: "ک",
      }),
    );

    expect(plan.activeLength).toBeNull();
    expect(plan.rowsApplied).toBe(0);
    expect(plan.filters.excluded).toEqual([]);
    expect(applyPlan(["کتب", "کتاب", "سرد"], plan).matches).toEqual([
      "کتب",
      "کتاب",
    ]);
  });

  it("preserves display spelling while matching normalized letters", () => {
    const plan = buildGuessPlan(
      [row("آب", "gg")],
      base({ length: { mode: "exact", value: 2 } }),
    );

    expect(plan.filters.green).toEqual(["ا", "ب"]);
    expect(applyPlan(["آب", "اب"], plan).matches).toEqual(["آب", "اب"]);
  });

  it("does not duplicate identical issues", () => {
    const plan = buildGuessPlan(
      [row("مککک", "gxxx")],
      base({ excluded: ["م"], startsWith: "م" }),
    );
    const keys = plan.issues.map(
      (issue) => `${issue.code}:${JSON.stringify(issue.params ?? {})}`,
    );

    expect(new Set(keys).size).toBe(keys.length);
  });

  it("builds tiles with gray as the default color", () => {
    expect(tiles("مک", "g")).toEqual([
      { letter: "م", color: "green" },
      { letter: "ک", color: "gray" },
    ]);
  });
});
