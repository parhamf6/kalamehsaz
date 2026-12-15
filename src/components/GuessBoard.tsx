"use client";

import {
  useEffect,
  useRef,
  type CSSProperties,
  type RefObject,
} from "react";

import type { GuessRow, TileColor } from "@/lib/guesses";
import { toPersianDigits } from "@/lib/persian";

import ColorPalette from "./ColorPalette";
import { EditIcon, PlusIcon, TrashIcon } from "./icons";

interface GuessBoardProps {
  length: number;
  rows: GuessRow[];
  draft: string;
  draftColors: TileColor[];
  paint: TileColor;
  editingId: string | null;
  inputRef: RefObject<HTMLInputElement | null>;
  onDraftChange: (value: string) => void;
  onPaintChange: (color: TileColor) => void;
  onPaintTile: (index: number) => void;
  onCommit: () => void;
  onClearDraft: () => void;
  onEditRow: (id: string) => void;
  onDeleteRow: (id: string) => void;
  onRemoveLast: () => void;
  onCancelEdit: () => void;
}

const COLOR_LABEL: Record<TileColor, string> = {
  gray: "خاکستری",
  yellow: "زرد",
  green: "سبز",
};

function boardFont(length: number): string {
  if (length <= 3) return "1.35rem";
  if (length === 4) return "1.2rem";
  if (length === 5) return "1.05rem";
  if (length === 6) return "0.94rem";
  if (length === 7) return "0.86rem";
  if (length === 8) return "0.78rem";
  if (length === 9) return "0.71rem";
  return "0.65rem";
}

function composerFont(length: number): string {
  if (length <= 3) return "1.7rem";
  if (length === 4) return "1.5rem";
  if (length === 5) return "1.3rem";
  if (length === 6) return "1.12rem";
  if (length === 7) return "0.98rem";
  if (length === 8) return "0.88rem";
  if (length === 9) return "0.8rem";
  return "0.72rem";
}

function tileStyle(length: number, font: string): CSSProperties {
  return {
    "--tiles": length,
    "--tile-font": font,
  } as CSSProperties;
}

function describeRow(row: GuessRow, index: number): string {
  const colors = row.tiles
    .map((tile) => `${tile.letter} ${COLOR_LABEL[tile.color]}`)
    .join("، ");
  return `حدس ${toPersianDigits(index + 1)}: ${colors}`;
}

export default function GuessBoard({
  length,
  rows,
  draft,
  draftColors,
  paint,
  editingId,
  inputRef,
  onDraftChange,
  onPaintChange,
  onPaintTile,
  onCommit,
  onClearDraft,
  onEditRow,
  onDeleteRow,
  onRemoveLast,
  onCancelEdit,
}: GuessBoardProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const remaining = Math.max(0, length - draft.length);
  const isComplete = draft.length === length;
  const editingIndex = rows.findIndex((row) => row.id === editingId);
  const allGray =
    isComplete &&
    Array.from({ length }, (_, index) => draftColors[index] ?? "gray").every(
      (color) => color === "gray",
    );

  useEffect(() => {
    const list = listRef.current;
    if (!list || rows.length === 0) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    list.scrollTo({
      top: list.scrollHeight,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [rows.length]);

  let hint =
    "واژهٔ حدس را بنویس؛ رنگ پیش‌فرض خاکستری است. اول رنگ را انتخاب کن، بعد روی حرف بزن.";
  if (draft.length > 0 && remaining > 0) {
    hint = `${toPersianDigits(remaining)} حرف دیگر وارد کن.`;
  } else if (allGray) {
    hint =
      "همهٔ حروف خاکستری‌اند؛ اگر حدس کاملاً غلط است، همین‌طور اضافه کن.";
  } else if (isComplete) {
    hint = "رنگ‌ها را بررسی کن و حدس را اضافه کن.";
  }

  return (
    <section className="card guess-card" aria-labelledby="guesses-title">
      <div className="guess-head">
        <div>
          <h2 id="guesses-title">حدس‌ها</h2>
          <p>هر حدس، جست‌وجو را دقیق‌تر می‌کند.</p>
        </div>
        <div className="guess-head-actions">
          {rows.length > 0 ? (
            <>
              <span className="guess-count">
                {toPersianDigits(rows.length)} حدس
              </span>
              <button
                type="button"
                className="text-btn text-btn-danger"
                onClick={onRemoveLast}
              >
                <TrashIcon />
                حذف آخری
              </button>
            </>
          ) : null}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="board-hint">
          <span className="board-hint-tiles" aria-hidden="true">
            <span className="tile is-green">س</span>
            <span className="tile is-yellow">ل</span>
            <span className="tile is-gray">ا</span>
          </span>
          <span>
            <strong>سبز</strong> جای درست، <strong>زرد</strong> جای دیگر،{" "}
            <strong>خاکستری</strong> یعنی در واژه نیست.
          </span>
        </div>
      ) : (
        <ol className="guess-list" ref={listRef} aria-label="حدس‌های ثبت‌شده">
          {rows.map((row, index) => (
            <li
              key={row.id}
              className={`guess-row${row.id === editingId ? " is-editing" : ""}`}
            >
              <span className="guess-index" aria-hidden="true">
                {toPersianDigits(index + 1)}
              </span>
              <div
                className="guess-tiles"
                style={tileStyle(length, boardFont(length))}
                role="img"
                aria-label={describeRow(row, index)}
              >
                {row.tiles.map((tile, tileIndex) => (
                  <span
                    key={`${row.id}-${tileIndex}`}
                    className={`tile is-${tile.color}`}
                  >
                    {tile.letter}
                  </span>
                ))}
              </div>
              <div className="guess-actions">
                <button
                  type="button"
                  className="icon-btn-xs"
                  title="ویرایش حدس"
                  aria-label={`ویرایش حدس ${toPersianDigits(index + 1)}`}
                  onClick={() => onEditRow(row.id)}
                >
                  <EditIcon />
                </button>
                <button
                  type="button"
                  className="icon-btn-xs icon-btn-danger"
                  title="حذف حدس"
                  aria-label={`حذف حدس ${toPersianDigits(index + 1)}`}
                  onClick={() => onDeleteRow(row.id)}
                >
                  <TrashIcon />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          onCommit();
        }}
      >
        {editingId ? (
          <div className="editing-note" role="status">
            <span>
              در حال ویرایش حدس {toPersianDigits(editingIndex + 1)}؛ نتیجه‌ها تا
              ذخیره با نسخهٔ قبلی محاسبه می‌شوند.
            </span>
            <button type="button" className="text-btn" onClick={onCancelEdit}>
              انصراف از ویرایش
            </button>
          </div>
        ) : null}

        <label className="sr-only" htmlFor="guess-input">
          واژهٔ حدس
        </label>
        <input
          ref={inputRef}
          id="guess-input"
          className="guess-input"
          type="text"
          value={draft}
          dir="rtl"
          lang="fa"
          inputMode="text"
          enterKeyHint="done"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={length}
          placeholder="واژهٔ حدس را بنویس"
          aria-describedby="composer-hint"
          onChange={(event) => onDraftChange(event.target.value)}
        />

        <ColorPalette value={paint} onChange={onPaintChange} />

        <div
          className="draft-tiles"
          style={tileStyle(length, composerFont(length))}
          aria-label="حروف حدس برای رنگ‌آمیزی"
        >
          {Array.from({ length }, (_, index) => {
            const letter = draft[index];
            const color = draftColors[index] ?? "gray";

            if (!letter) {
              return (
                <span
                  key={`empty-${index}`}
                  className="tile is-empty"
                  aria-hidden="true"
                />
              );
            }

            return (
              <button
                key={`${letter}-${index}`}
                type="button"
                className={`tile is-${color} is-paintable`}
                aria-label={`${letter}، رنگ ${COLOR_LABEL[color]}؛ با رنگ انتخاب‌شده عوض می‌شود`}
                onClick={() => onPaintTile(index)}
              >
                {letter}
              </button>
            );
          })}
        </div>

        <div className="composer-meta">
          <p className="composer-hint" id="composer-hint">
            {hint}
          </p>
          {draft.length > 0 ? (
            <button
              type="button"
              className="text-btn"
              onClick={onClearDraft}
            >
              پاک کردن
            </button>
          ) : null}
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-add"
          disabled={!isComplete}
        >
          <PlusIcon />
          {editingId ? "ذخیرهٔ تغییرات" : "افزودن حدس"}
        </button>
      </form>
    </section>
  );
}
