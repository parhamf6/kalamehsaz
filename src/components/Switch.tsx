"use client";

import { useId } from "react";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}

export default function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled = false,
}: SwitchProps) {
  const generatedId = useId();
  const inputId = `switch-${generatedId.replace(/:/g, "")}`;
  const hintId = `${inputId}-hint`;

  return (
    <div className={`switch-row${disabled ? " is-disabled" : ""}`}>
      <div className="switch-copy">
        <label htmlFor={inputId} className="switch-label">
          {label}
        </label>
        {hint ? (
          <p className="switch-hint" id={hintId}>
            {hint}
          </p>
        ) : null}
      </div>
      <span className="switch">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-describedby={hint ? hintId : undefined}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="switch-track" aria-hidden="true">
          <span className="switch-thumb" />
        </span>
      </span>
    </div>
  );
}
