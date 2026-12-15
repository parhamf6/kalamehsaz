"use client";

import { formatNumber } from "@/lib/persian";
import type { FilterIssue } from "@/lib/types";

import Dialog from "./Dialog";
import ResultsContent from "./ResultsContent";
import Toast, { type ToastState } from "./Toast";
import { CloseIcon } from "./icons";

interface ResultsSheetProps {
  open: boolean;
  onClose: () => void;
  words: readonly string[];
  totalMatches: number;
  page: number;
  totalPages: number;
  pageSize: number;
  loading: boolean;
  error: string | null;
  issues: readonly FilterIssue[];
  hasFilters: boolean;
  showLength: boolean;
  onPageChange: (page: number) => void;
  onClear: () => void;
  onRetry: () => void;
  onCopy: (word: string) => void;
  toast: ToastState | null;
}

export default function ResultsSheet({
  open,
  onClose,
  totalMatches,
  loading,
  toast,
  ...contentProps
}: ResultsSheetProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="results-sheet"
      labelledBy="results-sheet-title"
    >
      <div className="sheet-grabber" aria-hidden="true" />

      <header className="sheet-head">
        <div>
          <p className="results-kicker">
            <span className="live-dot" aria-hidden="true" />
            نتیجهٔ زنده
          </p>
          <h2 id="results-sheet-title" className="sheet-title">
            <strong>{loading ? "…" : formatNumber(totalMatches)}</strong>
            <span>واژهٔ ممکن</span>
          </h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="بستن فهرست واژه‌ها"
          data-autofocus
        >
          <CloseIcon />
        </button>
      </header>

      <div className="sheet-body">
        <ResultsContent {...contentProps} totalMatches={totalMatches} loading={loading} />
      </div>

      <Toast toast={toast} />
    </Dialog>
  );
}
