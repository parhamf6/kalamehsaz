"use client";

import { SUPPORTED_LENGTHS } from "@/lib/defaults";
import { sanitizeLetterInput, toPersianDigits } from "@/lib/persian";
import type { WordFilters } from "@/lib/types";

import {
  ChevronDownIcon,
  SlidersIcon,
} from "./icons";
import Switch from "./Switch";

interface AdvancedFiltersProps {
  filters: WordFilters;
  rangeMode: boolean;
  range: { min: number; max: number };
  activeCount: number;
  maxAffixLength: number;
  onToggleRange: (checked: boolean) => void;
  onRangeChange: (min: number, max: number) => void;
  onUpdate: (patch: Partial<WordFilters>) => void;
  onClearAdvanced: () => void;
  onClearAll: () => void;
}

export default function AdvancedFilters({
  filters,
  rangeMode,
  range,
  activeCount,
  maxAffixLength,
  onToggleRange,
  onRangeChange,
  onUpdate,
  onClearAdvanced,
  onClearAll,
}: AdvancedFiltersProps) {
  return (
    <details className="advanced" id="filters">
      <summary className="advanced-summary">
        <span className="advanced-icon" aria-hidden="true">
          <SlidersIcon />
        </span>
        <span className="advanced-title">فیلترهای پیشرفته</span>
        {activeCount > 0 ? (
          <span className="advanced-badge">
            {toPersianDigits(activeCount)} فعال
          </span>
        ) : null}
        <ChevronDownIcon className="advanced-chevron" />
      </summary>

      <div className="advanced-body">
        <div className="advanced-block">
          <Switch
            checked={rangeMode}
            onChange={onToggleRange}
            label="جست‌وجو در بازهٔ طول"
            hint="حدس‌ها فقط در طول دقیق اعمال می‌شوند."
          />
          {rangeMode ? (
            <div className="range-controls">
              <div className="range-field">
                <label htmlFor="range-min">از طول</label>
                <select
                  id="range-min"
                  className="select-input"
                  value={range.min}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    onRangeChange(next, Math.max(next, range.max));
                  }}
                >
                  {SUPPORTED_LENGTHS.map((length) => (
                    <option key={length} value={length}>
                      {toPersianDigits(length)} حرف
                    </option>
                  ))}
                </select>
              </div>
              <div className="range-field">
                <label htmlFor="range-max">تا طول</label>
                <select
                  id="range-max"
                  className="select-input"
                  value={range.max}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    onRangeChange(Math.min(range.min, next), next);
                  }}
                >
                  {SUPPORTED_LENGTHS.map((length) => (
                    <option key={length} value={length}>
                      {toPersianDigits(length)} حرف
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}
        </div>

        <div className="field-grid">
          <div className="field">
            <label className="field-label" htmlFor="starts-with">
              شروع واژه
            </label>
            <input
              id="starts-with"
              className="text-input"
              type="text"
              value={filters.startsWith}
              dir="rtl"
              lang="fa"
              autoComplete="off"
              spellCheck={false}
              maxLength={maxAffixLength}
              placeholder="مثلاً کت"
              onChange={(event) =>
                onUpdate({
                  startsWith: sanitizeLetterInput(event.target.value),
                })
              }
            />
            <p className="field-hint">فقط واژه‌هایی که با این حروف شروع شوند.</p>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="ends-with">
              پایان واژه
            </label>
            <input
              id="ends-with"
              className="text-input"
              type="text"
              value={filters.endsWith}
              dir="rtl"
              lang="fa"
              autoComplete="off"
              spellCheck={false}
              maxLength={maxAffixLength}
              placeholder="مثلاً اب"
              onChange={(event) =>
                onUpdate({
                  endsWith: sanitizeLetterInput(event.target.value),
                })
              }
            />
            <p className="field-hint">فقط واژه‌هایی که با این حروف تمام شوند.</p>
          </div>
        </div>

        <div className="field-grid">
          <div className="field">
            <label className="field-label" htmlFor="included-letters">
              حروف الزامی
            </label>
            <input
              id="included-letters"
              className="text-input"
              type="text"
              value={filters.included}
              dir="rtl"
              lang="fa"
              autoComplete="off"
              spellCheck={false}
              maxLength={10}
              placeholder="مثلاً بم"
              onChange={(event) =>
                onUpdate({ included: sanitizeLetterInput(event.target.value) })
              }
            />
            <p className="field-hint">
              هر تکرار، یک نسخهٔ بیشتر. جای حروف آزاد است.
            </p>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="excluded-letters">
              حروف کنارگذاشته
            </label>
            <input
              id="excluded-letters"
              className="text-input"
              type="text"
              value={filters.excluded.join("")}
              dir="rtl"
              lang="fa"
              autoComplete="off"
              spellCheck={false}
              maxLength={33}
              placeholder="مثلاً صضط"
              onChange={(event) =>
                onUpdate({
                  excluded: Array.from(
                    new Set(sanitizeLetterInput(event.target.value)),
                  ),
                })
              }
            />
            <p className="field-hint">
              این حروف در واژه نمی‌آیند؛ اگر حدس‌ها لازمشان کنند، تناقض است.
            </p>
          </div>
        </div>

        <div className="advanced-block">
          <Switch
            checked={filters.allowedMode}
            onChange={(checked) => onUpdate({ allowedMode: checked })}
            label="فقط از حروف مجاز"
            hint="واژه فقط از حروف زیر ساخته می‌شود."
          />
          {filters.allowedMode ? (
            <div className="field">
              <label className="field-label" htmlFor="allowed-letters">
                حروف مجاز
              </label>
              <input
                id="allowed-letters"
                className="text-input"
                type="text"
                value={filters.allowedLetters}
                dir="rtl"
                lang="fa"
                autoComplete="off"
                spellCheck={false}
                maxLength={33}
                placeholder="مثلاً کتاب"
                onChange={(event) =>
                  onUpdate({
                    allowedLetters: sanitizeLetterInput(event.target.value),
                  })
                }
              />
            </div>
          ) : null}
          <Switch
            checked={filters.allowRepetition}
            onChange={(checked) => onUpdate({ allowRepetition: checked })}
            disabled={!filters.allowedMode}
            label="اجازهٔ تکرار حروف"
            hint={
              filters.allowedMode
                ? "اگر خاموش باشد، هر حرف حداکثر یک بار می‌آید."
                : "وقتی «فقط از حروف مجاز» روشن باشد اثر دارد."
            }
          />
        </div>

        <Switch
          checked={filters.alefMode === "distinct"}
          onChange={(checked) =>
            onUpdate({ alefMode: checked ? "distinct" : "same" })
          }
          label="آ و ا جدا باشند"
          hint="اگر روشن باشد، «آب» با «اب» یکی نیست."
        />

        <div className="advanced-actions">
          <button
            type="button"
            className="text-btn"
            onClick={onClearAdvanced}
          >
            پاک کردن فیلترهای پیشرفته
          </button>
          <button
            type="button"
            className="text-btn text-btn-danger"
            onClick={onClearAll}
            title="پاک کردن حدس‌ها و همهٔ فیلترها و بازگشت به طول ۵"
          >
            پاک کردن همه
          </button>
        </div>
      </div>
    </details>
  );
}
