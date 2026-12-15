"use client";

import type { TileColor } from "@/lib/guesses";

interface ColorPaletteProps {
  value: TileColor;
  onChange: (color: TileColor) => void;
}

const COLORS: Array<{ color: TileColor; label: string }> = [
  { color: "gray", label: "خاکستری" },
  { color: "yellow", label: "زرد" },
  { color: "green", label: "سبز" },
];

export default function ColorPalette({ value, onChange }: ColorPaletteProps) {
  return (
    <div className="palette" role="group" aria-label="انتخاب رنگ حروف">
      {COLORS.map(({ color, label }) => (
        <button
          key={color}
          type="button"
          className={`paint paint-${color}${value === color ? " is-active" : ""}`}
          aria-pressed={value === color}
          onClick={() => onChange(color)}
        >
          <span className={`paint-swatch is-${color}`} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
