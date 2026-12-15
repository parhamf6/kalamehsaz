"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  DEFAULT_LENGTH,
  MAX_SUPPORTED_LENGTH,
  MIN_SUPPORTED_LENGTH,
  PAGE_SIZE,
  createDefaultFilters,
  getActiveLengths,
} from "@/lib/defaults";
import {
  applyPlan,
  buildGuessPlan,
  makeGuessTiles,
  type GuessRow,
  type TileColor,
} from "@/lib/guesses";
import {
  formatNumber,
  sanitizeLetterInput,
  toPersianDigits,
} from "@/lib/persian";
import type { WordFilters } from "@/lib/types";
import { useWordList } from "@/lib/use-word-list";

import AdvancedFilters from "./AdvancedFilters";
import GuessBoard from "./GuessBoard";
import LengthBar from "./LengthBar";
import LengthConfirmDialog from "./LengthConfirmDialog";
import MobileResultBar from "./MobileResultBar";
import ResultsSheet from "./ResultsSheet";
import ResultsSidebar from "./ResultsSidebar";
import Toast, { type ToastState } from "./Toast";

import { SparkIcon } from "./icons";

const EMPTY_ROWS: GuessRow[] = [];

function countAdvancedFilters(filters: WordFilters): number {
  let count = 0;
  if (filters.length.mode === "range") count += 1;
  if (filters.startsWith) count += 1;
  if (filters.endsWith) count += 1;
  if (filters.included) count += 1;
  if (filters.excluded.length > 0) count += 1;
  if (filters.allowedMode) {
    count += 1;
    if (!filters.allowRepetition) count += 1;
  }
  if (filters.alefMode === "distinct") count += 1;
  return count;
}

function grayColors(length: number): TileColor[] {
  return Array.from({ length }, () => "gray");
}

export default function Solver({ total }: { total: number }) {
  const [filters, setFilters] = useState<WordFilters>(createDefaultFilters);
  const [rows, setRows] = useState<GuessRow[]>([]);
  const [draft, setDraft] = useState("");
  const [draftColors, setDraftColors] = useState<TileColor[]>(() =>
    grayColors(DEFAULT_LENGTH),
  );
  const [paint, setPaint] = useState<TileColor>("gray");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pendingLength, setPendingLength] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const guessIdRef = useRef(0);
  const toastIdRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [lastExact, setLastExact] = useState(DEFAULT_LENGTH);

  const rangeMode = filters.length.mode === "range";
  const activeLengths = getActiveLengths(filters);
  const { words, loading, error, retry } = useWordList(activeLengths);

  const plan = useMemo(
    () => buildGuessPlan(rangeMode ? EMPTY_ROWS : rows, filters),
    [rangeMode, rows, filters],
  );
  const result = useMemo(() => applyPlan(words, plan), [words, plan]);

  const totalPages = Math.max(1, Math.ceil(result.matches.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageWords = useMemo(
    () =>
      result.matches.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE,
      ),
    [result.matches, currentPage],
  );

  const advancedCount = countAdvancedFilters(filters);
  const hasFilters = rows.length > 0 || advancedCount > 0;

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1080px)");
    const handleChange = () => {
      if (query.matches) setSheetOpen(false);
    };
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const { id } = toast;
    const timer = window.setTimeout(() => {
      setToast((current) => (current && current.id === id ? null : current));
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleCopy = useCallback(async (word: string) => {
    const showToast = (message: string) => {
      toastIdRef.current += 1;
      setToast({ id: toastIdRef.current, message });
    };

    const fallbackCopy = () => {
      const textarea = document.createElement("textarea");
      textarea.value = word;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-1000px";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      if (!copied) throw new Error("copy failed");
    };

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(word);
      } else {
        fallbackCopy();
      }
      showToast(`«${word}» کپی شد`);
    } catch {
      try {
        fallbackCopy();
        showToast(`«${word}» کپی شد`);
      } catch {
        showToast("کپی خودکار انجام نشد؛ واژه را دستی انتخاب کن.");
      }
    }
  }, []);

  const resetComposer = (length: number) => {
    setDraft("");
    setDraftColors(grayColors(length));
    setPaint("gray");
    setEditingId(null);
  };

  const applyExactLength = (length: number) => {
    setLastExact(length);
    setFilters((previous) => ({
      ...previous,
      length: { mode: "exact", value: length },
    }));
    setRows([]);
    resetComposer(length);
    setPage(1);
  };

  const handleSelectLength = (length: number) => {
    if (filters.length.mode === "exact" && filters.length.value === length) {
      return;
    }
    if (rows.length > 0) {
      setPendingLength(length);
      return;
    }
    applyExactLength(length);
  };

  const handleConfirmLength = () => {
    if (pendingLength === null) return;
    const next = pendingLength;
    setPendingLength(null);
    applyExactLength(next);
  };

  const handleToggleRange = (checked: boolean) => {
    setPendingLength(null);
    resetComposer(
      filters.length.mode === "exact" ? filters.length.value : lastExact,
    );

    if (checked) {
      const base =
        filters.length.mode === "exact" ? filters.length.value : lastExact;
      setFilters((previous) => ({
        ...previous,
        length: {
          mode: "range",
          min: Math.max(MIN_SUPPORTED_LENGTH, base - 2),
          max: Math.min(MAX_SUPPORTED_LENGTH, base + 2),
        },
      }));
    } else {
      const value =
        filters.length.mode === "range" &&
        filters.length.min === filters.length.max
          ? filters.length.min
          : lastExact;
      setLastExact(value);
      setFilters((previous) => ({
        ...previous,
        length: { mode: "exact", value },
      }));
    }
    setPage(1);
  };

  const handleRangeChange = (min: number, max: number) => {
    setFilters((previous) => ({
      ...previous,
      length: { mode: "range", min, max },
    }));
    setPage(1);
  };

  const handleUpdateFilters = (patch: Partial<WordFilters>) => {
    setFilters((previous) => ({ ...previous, ...patch }));
    setPage(1);
  };

  const handleClearAdvanced = () => {
    setFilters((previous) => ({
      ...createDefaultFilters(),
      length: previous.length,
    }));
    setPage(1);
  };

  const handleClearAll = () => {
    setLastExact(DEFAULT_LENGTH);
    setFilters(createDefaultFilters());
    setRows([]);
    resetComposer(DEFAULT_LENGTH);
    setPendingLength(null);
    setPage(1);
    setSheetOpen(false);
  };

  const handleDraftChange = (value: string) => {
    if (filters.length.mode !== "exact") return;
    const length = filters.length.value;
    const clean = Array.from(sanitizeLetterInput(value))
      .slice(0, length)
      .join("");

    setDraftColors((previous) =>
      Array.from({ length }, (_, index) => {
        const letter = clean[index];
        if (!letter) return "gray";
        return draft[index] === letter ? (previous[index] ?? "gray") : "gray";
      }),
    );
    setDraft(clean);
  };

  const handlePaintTile = (index: number) => {
    setDraftColors((previous) =>
      previous.map((color, position) =>
        position === index ? paint : color,
      ),
    );
  };

  const handleCommit = () => {
    if (filters.length.mode !== "exact") return;
    const length = filters.length.value;
    if (draft.length !== length) return;

    const tiles = makeGuessTiles(draft, draftColors);

    if (editingId) {
      setRows((previous) =>
        previous.map((row) =>
          row.id === editingId ? { ...row, tiles } : row,
        ),
      );
    } else {
      guessIdRef.current += 1;
      const id = `guess-${guessIdRef.current}`;
      setRows((previous) => [...previous, { id, tiles }]);
    }

    resetComposer(length);
    setPage(1);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleEditRow = (id: string) => {
    if (filters.length.mode !== "exact") return;
    const row = rows.find((item) => item.id === id);
    if (!row) return;

    setEditingId(id);
    setDraft(row.tiles.map((tile) => tile.letter).join(""));
    setDraftColors(row.tiles.map((tile) => tile.color));
    setPaint("gray");

    window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
      inputRef.current?.scrollIntoView({
        block: "center",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    });
  };

  const handleDeleteRow = (id: string) => {
    setRows((previous) => previous.filter((row) => row.id !== id));
    if (editingId === id) {
      resetComposer(
        filters.length.mode === "exact"
          ? filters.length.value
          : DEFAULT_LENGTH,
      );
    }
    setPage(1);
  };

  const handleRemoveLast = () => {
    if (rows.length === 0) return;
    const last = rows[rows.length - 1];
    setRows((previous) => previous.slice(0, -1));
    if (editingId === last.id) {
      resetComposer(
        filters.length.mode === "exact"
          ? filters.length.value
          : DEFAULT_LENGTH,
      );
    }
    setPage(1);
  };

  const handleCancelEdit = () => {
    resetComposer(
      filters.length.mode === "exact"
        ? filters.length.value
        : DEFAULT_LENGTH,
    );
  };

  const resultsProps = {
    words: pageWords,
    totalMatches: result.matches.length,
    page: currentPage,
    totalPages,
    pageSize: PAGE_SIZE,
    loading,
    error,
    issues: result.issues,
    hasFilters,
    showLength: rangeMode,
    onPageChange: setPage,
    onClear: handleClearAll,
    onRetry: retry,
    onCopy: handleCopy,
  };

  const exactLength =
    filters.length.mode === "exact" ? filters.length.value : lastExact;

  return (
    <main>
      <div className="shell solver-shell" id="solver">
        <section className="solver-intro" aria-labelledby="solver-title">
          <div className="solver-intro-copy">
            <p className="eyebrow">
              <SparkIcon />
              کلمه‌ساز · حل‌کنندهٔ وردل فارسی
            </p>
            <h1 id="solver-title">حدس‌هایت را رنگ کن، واژه را پیدا کن.</h1>
            <p>
              هر حدس را مثل وردل وارد کن؛ سبز، زرد و خاکستری را بزن و فهرست
              واژه‌های ممکن را همان لحظه ببین.
            </p>
          </div>
          <div className="solver-intro-aside">
            <span className="intro-badge">{formatNumber(total)} واژه</span>
            <span className="intro-note">بدون ثبت‌نام · همه‌چیز در مرورگر</span>
          </div>
        </section>

        <div className="solver-grid">
          <div className="solver-main">
            <LengthBar
              exactLength={exactLength}
              rangeMode={filters.length.mode === "range"}
              range={
                filters.length.mode === "range"
                  ? { min: filters.length.min, max: filters.length.max }
                  : { min: exactLength, max: exactLength }
              }
              onSelectLength={handleSelectLength}
              onExitRange={() => handleToggleRange(false)}
            />

            {rangeMode ? (
              <section className="card range-notice" aria-label="حدس‌ها">
                <p>
                  در حالت بازه، حدس‌ها اعمال نمی‌شوند تا بتوانی واژه‌های
                  چند طول را کنار هم ببینی. حدس‌های ثبت‌شده پاک نشده‌اند.
                </p>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => handleToggleRange(false)}
                >
                  برگشت به طول {toPersianDigits(exactLength)} و نمایش حدس‌ها
                </button>
              </section>
            ) : (
              <GuessBoard
                length={exactLength}
                rows={rows}
                draft={draft}
                draftColors={draftColors}
                paint={paint}
                editingId={editingId}
                inputRef={inputRef}
                onDraftChange={handleDraftChange}
                onPaintChange={setPaint}
                onPaintTile={handlePaintTile}
                onCommit={handleCommit}
                onClearDraft={handleCancelEdit}
                onEditRow={handleEditRow}
                onDeleteRow={handleDeleteRow}
                onRemoveLast={handleRemoveLast}
                onCancelEdit={handleCancelEdit}
              />
            )}

            <AdvancedFilters
              filters={filters}
              rangeMode={filters.length.mode === "range"}
              range={
                filters.length.mode === "range"
                  ? { min: filters.length.min, max: filters.length.max }
                  : { min: exactLength, max: exactLength }
              }
              activeCount={advancedCount}
              maxAffixLength={
                filters.length.mode === "range"
                  ? filters.length.max
                  : exactLength
              }
              onToggleRange={handleToggleRange}
              onRangeChange={handleRangeChange}
              onUpdate={handleUpdateFilters}
              onClearAdvanced={handleClearAdvanced}
              onClearAll={handleClearAll}
            />
          </div>

          <ResultsSidebar {...resultsProps} />
        </div>
      </div>

      <MobileResultBar
        totalMatches={result.matches.length}
        loading={loading}
        onOpen={() => setSheetOpen(true)}
      />

      <ResultsSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        {...resultsProps}
        toast={toast}
      />

      <LengthConfirmDialog
        open={pendingLength !== null}
        currentLength={exactLength}
        nextLength={pendingLength}
        guessCount={rows.length}
        onCancel={() => setPendingLength(null)}
        onConfirm={handleConfirmLength}
      />

      {!sheetOpen ? <Toast toast={toast} /> : null}
    </main>
  );
}
