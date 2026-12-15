import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  normalizeDisplayWord,
  PERSIAN_LETTER_SET,
  persianWordLength,
} from "./persian";
import type { DataManifest } from "./types";

const DATA_DIR = path.join(process.cwd(), "public", "data");
const ZWNJ = "\u200c";

const manifest = JSON.parse(
  readFileSync(path.join(DATA_DIR, "manifest.json"), "utf8"),
) as DataManifest;

const groups = manifest.lengths.map(({ length }) => ({
  length,
  words: JSON.parse(
    readFileSync(path.join(DATA_DIR, `words-${length}.json`), "utf8"),
  ) as string[],
}));

describe("generated Persian lexicon", () => {
  it("covers lengths 2 through 10 and matches the manifest", () => {
    expect(manifest.minLength).toBe(2);
    expect(manifest.maxLength).toBe(10);
    expect(manifest.lengths.map((entry) => entry.length)).toEqual([
      2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);

    for (const { length, words } of groups) {
      const entry = manifest.lengths.find((item) => item.length === length);
      expect(entry).toBeDefined();
      expect(words).toHaveLength(entry?.count ?? -1);
    }

    expect(manifest.total).toBe(
      manifest.lengths.reduce((sum, entry) => sum + entry.count, 0),
    );
    expect(manifest.total).toBeGreaterThan(60_000);
    expect(Number.isNaN(Date.parse(manifest.generatedAt))).toBe(false);
  });

  it("contains only canonical Persian words of the declared length", () => {
    const problems: string[] = [];

    for (const { length, words } of groups) {
      for (const word of words) {
        if (word.length === 0) {
          problems.push(`${length}: empty entry`);
          continue;
        }
        if (word.includes(ZWNJ)) {
          problems.push(`${length}: ${word} contains ZWNJ`);
        }
        if (word.normalize("NFC") !== word) {
          problems.push(`${length}: ${word} is not NFC`);
        }
        if (normalizeDisplayWord(word) !== word) {
          problems.push(`${length}: ${word} is not normalized for display`);
        }
        if (persianWordLength(word) !== length) {
          problems.push(`${length}: ${word} has the wrong length`);
        }
        if (!Array.from(word).every((char) => PERSIAN_LETTER_SET.has(char))) {
          problems.push(`${length}: ${word} has a non-Persian character`);
        }
      }
    }

    expect(problems.slice(0, 20)).toEqual([]);
  });

  it("ships each length group without duplicate entries", () => {
    const problems: string[] = [];

    for (const { length, words } of groups) {
      const seen = new Set<string>();
      for (const word of words) {
        if (seen.has(word)) {
          problems.push(`${length}: duplicate ${word}`);
          continue;
        }
        seen.add(word);
      }
    }

    expect(problems).toEqual([]);
  });

  it("records the data source and its license limitations", () => {
    expect(manifest.source.name).toContain("persian-lexicon");
    expect(manifest.source.url).toContain(
      "github.com/samanvp/persian-lexicon",
    );
    expect(manifest.source.license).toBe("MIT");
    expect(manifest.source.upstream).toMatch(/Uppsala Persian Corpus/);
    expect(manifest.notes.join(" ")).toMatch(/offensive/i);
  });

  it("keeps common words so the list is usable for Wordle", () => {
    const words = new Set(groups.flatMap((group) => group.words));
    expect(words.has("کتاب")).toBe(true);
    expect(words.has("آب")).toBe(true);
    expect(words.has("دنیا")).toBe(true);
  });
});
