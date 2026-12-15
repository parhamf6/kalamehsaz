"use client";

import { SUPPORTED_LENGTHS } from "@/lib/defaults";
import { formatLengthLabel, toPersianDigits } from "@/lib/persian";

import { RangeIcon } from "./icons";

interface LengthBarProps {
  exactLength: number;
  rangeMode: boolean;
  range: { min: number; max: number };
  onSelectLength: (length: number) => void;
  onExitRange: () => void;
}

export default function LengthBar({
  exactLength,
  rangeMode,
  range,
  onSelectLength,
  onExitRange,
}: LengthBarProps) {
  if (rangeMode) {
    return (
      <section className="card length-card is-range" aria-label="طول واژه">
        <div className="length-head">
          <div>
            <span className="field-label">طول واژه</span>
            <strong className="length-value">
              {toPersianDigits(range.min)} تا {toPersianDigits(range.max)} حرف
            </strong>
          </div>
          <button type="button" className="text-btn" onClick={onExitRange}>
            بازگشت به طول دقیق
          </button>
        </div>
        <p className="length-range-note">
          <RangeIcon />
          حالت بازه فعال است. حدس‌های ثبت‌شده در این حالت اعمال نمی‌شوند.
        </p>
      </section>
    );
  }

  return (
    <section className="card length-card" aria-labelledby="length-label">
      <div className="length-head">
        <div>
          <span className="field-label" id="length-label">
            طول واژه
          </span>
          <strong className="length-value">{formatLengthLabel(exactLength)}</strong>
        </div>
        <span className="length-hint">برای وردل معمولاً ۵</span>
      </div>

      <div
        className="length-options"
        role="group"
        aria-label="انتخاب طول واژه"
      >
        {SUPPORTED_LENGTHS.map((length) => {
          const selected = length === exactLength;
          return (
            <button
              key={length}
              type="button"
              className={`length-choice${selected ? " is-selected" : ""}`}
              aria-pressed={selected}
              onClick={() => onSelectLength(length)}
            >
              {toPersianDigits(length)}
            </button>
          );
        })}
      </div>
    </section>
  );
}
