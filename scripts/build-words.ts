import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  isCleanPersianWord,
  normalizeDisplayWord,
} from "../src/lib/persian";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SOURCE_DIR = path.join(ROOT, "data", "source");
const MAIN_SOURCE_PATH = path.join(SOURCE_DIR, "persian-words.txt");
const OUT_DIR = path.join(ROOT, "public", "data");
const SOURCE_BASE_URL =
  "https://raw.githubusercontent.com/samanvp/persian-lexicon/main/data";

const MIN_LENGTH = 2;
const MAX_LENGTH = 10;

interface SourceFile {
  path: string;
  url: string;
  label: string;
}

/**
 * The repository ships one liberal lexicon plus one conservative file per word
 * length. The fixed-length files are normalized subsets of the main list, but
 * ingesting both keeps the build correct if either family is updated upstream.
 */
const SOURCE_FILES: SourceFile[] = [
  {
    path: MAIN_SOURCE_PATH,
    url: `${SOURCE_BASE_URL}/persian-words.txt`,
    label: "persian-words.txt",
  },
  ...Array.from({ length: MAX_LENGTH - MIN_LENGTH + 1 }, (_, index) => {
    const length = MIN_LENGTH + index;
    const name = `persian-words-${length}letter.txt`;
    return {
      path: path.join(SOURCE_DIR, name),
      url: `${SOURCE_BASE_URL}/${name}`,
      label: name,
    };
  }),
];

interface DropCounts {
  empty: number;
  nonPersian: number;
  malformedAlef: number;
  tooShort: number;
  tooLong: number;
  duplicate: number;
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function ensureSource(): Promise<void> {
  const shouldRefresh = process.argv.includes("--refresh");

  for (const source of SOURCE_FILES) {
    if (!shouldRefresh && (await exists(source.path))) continue;

    console.log(`Downloading ${source.label} from ${source.url}`);
    const response = await fetch(source.url);
    if (!response.ok) {
      throw new Error(
        `Could not download ${source.label} (HTTP ${response.status}). ` +
          `Place it manually at ${source.path}.`,
      );
    }
    const text = await response.text();
    await mkdir(path.dirname(source.path), { recursive: true });
    await writeFile(source.path, text, "utf8");
    console.log(`Saved ${path.relative(ROOT, source.path)}`);
  }
}

function persianCollator(): Intl.Collator {
  return new Intl.Collator("fa", { sensitivity: "base" });
}

async function main(): Promise<void> {
  await ensureSource();
  await mkdir(OUT_DIR, { recursive: true });

  const lines: string[] = [];
  const sourceStats: Array<{ label: string; lines: number }> = [];
  for (const source of SOURCE_FILES) {
    const raw = await readFile(source.path, "utf8");
    const fileLines = raw.split(/\r?\n/);
    sourceStats.push({ label: source.label, lines: fileLines.length });
    lines.push(...fileLines);
  }

  const groups = new Map<number, Map<string, string>>();
  const dropped: DropCounts = {
    empty: 0,
    nonPersian: 0,
    malformedAlef: 0,
    tooShort: 0,
    tooLong: 0,
    duplicate: 0,
  };
  let kept = 0;

  for (const line of lines) {
    const display = normalizeDisplayWord(line);

    if (!display) {
      dropped.empty += 1;
      continue;
    }

    if (!isCleanPersianWord(display)) {
      dropped.nonPersian += 1;
      continue;
    }

    // A handful of source entries duplicate the leading alef ("آا..."), which
    // is not a valid Persian spelling and would pollute 5+ letter results.
    if (display.startsWith("آا")) {
      dropped.malformedAlef += 1;
      continue;
    }

    const key = display;
    const length = Array.from(key).length;

    if (length < MIN_LENGTH) {
      dropped.tooShort += 1;
      continue;
    }
    if (length > MAX_LENGTH) {
      dropped.tooLong += 1;
      continue;
    }

    let group = groups.get(length);
    if (!group) {
      group = new Map<string, string>();
      groups.set(length, group);
    }

    const existing = group.get(key);
    if (existing !== undefined) {
      dropped.duplicate += 1;
      continue;
    }

    group.set(key, display);
    kept += 1;
  }

  const collator = persianCollator();
  const lengths: Array<{ length: number; count: number }> = [];
  let total = 0;

  for (let length = MIN_LENGTH; length <= MAX_LENGTH; length += 1) {
    const group = groups.get(length);
    const words = group
      ? Array.from(group.values()).sort((a, b) => collator.compare(a, b))
      : [];

    total += words.length;
    lengths.push({ length, count: words.length });

    const outputPath = path.join(OUT_DIR, `words-${length}.json`);
    await writeFile(outputPath, `${JSON.stringify(words)}\n`, "utf8");
  }

  if (total !== kept) {
    throw new Error(`Internal count mismatch: kept=${kept}, total=${total}`);
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    source: {
      name: "samanvp/persian-lexicon",
      url: "https://github.com/samanvp/persian-lexicon",
      license: "MIT",
      upstream:
        "Uppsala Persian Corpus (UPC), a modified Bijankhan corpus; upstream corpus terms are not stated in the repository",
    },
    sources: SOURCE_FILES.map((source) => source.label),
    minLength: MIN_LENGTH,
    maxLength: MAX_LENGTH,
    total,
    lengths,
    notes: [
      "Both the main lexicon and the nine fixed-length files are ingested; overlapping entries are deduplicated.",
      "Arabic yeh/kaf are normalized to Persian yeh/kaf; diacritics, tatweel and ZWNJ are removed.",
      "The source contains many misplaced ZWNJs (e.g. بزر‌گ، آ‌ن), so half-spaces are stripped rather than shown.",
      "Words containing characters outside the Persian alphabet, including hamza forms, are excluded.",
      "Malformed entries that duplicate a leading alef (e.g. آاورت) are excluded.",
      "آ and ا are both stored so the original spelling can be displayed; folding happens at query time.",
      "The source warns that it may contain offensive words. No profanity filtering is applied, by request.",
    ],
  };

  await writeFile(
    path.join(OUT_DIR, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );

  console.log("\nPersian lexicon build complete");
  console.log(`  source files:       ${SOURCE_FILES.length}`);
  for (const stat of sourceStats) {
    console.log(`    ${stat.label}: ${stat.lines} lines`);
  }
  console.log(`  source lines:       ${lines.length}`);
  console.log(`  kept unique words:  ${kept}`);
  console.log(`  dropped (empty):    ${dropped.empty}`);
  console.log(`  dropped (non-fa):   ${dropped.nonPersian}`);
  console.log(`  dropped (آا):       ${dropped.malformedAlef}`);
  console.log(`  dropped (<${MIN_LENGTH}):     ${dropped.tooShort}`);
  console.log(`  dropped (>${MAX_LENGTH}):     ${dropped.tooLong}`);
  console.log(`  dropped (duplicate):${dropped.duplicate}`);
  console.log("  per length:");
  for (const { length, count } of lengths) {
    console.log(`    ${String(length).padStart(2)} → ${count}`);
  }
  console.log(`\nWrote ${lengths.length} JSON files + manifest to ${path.relative(ROOT, OUT_DIR)}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
