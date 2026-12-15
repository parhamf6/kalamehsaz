"use client";

import { CheckIcon } from "./icons";

export interface ToastState {
  id: number;
  message: string;
}

interface ToastProps {
  toast: ToastState | null;
}

/**
 * Presentational toast. Auto-dismiss timing lives in Solver, so remounting the
 * toast (for example when the results sheet opens) does not restart the clock.
 */
export default function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  return (
    <div key={toast.id} className="toast" role="status" aria-live="polite">
      <span className="toast-icon" aria-hidden="true">
        <CheckIcon />
      </span>
      <span>{toast.message}</span>
    </div>
  );
}
