"use client";

import { formatNumber } from "@/lib/persian";

import { ResultsIcon } from "./icons";

interface MobileResultBarProps {
  totalMatches: number;
  loading: boolean;
  onOpen: () => void;
}

export default function MobileResultBar({
  totalMatches,
  loading,
  onOpen,
}: MobileResultBarProps) {
  return (
    <div className="mobile-result-bar" role="region" aria-label="نتیجهٔ جست‌وجو">
      <div className="mobile-result-count">
        <span className="live-dot" aria-hidden="true" />
        <strong>{loading ? "…" : formatNumber(totalMatches)}</strong>
        <span>واژهٔ ممکن</span>
      </div>
      <button
        type="button"
        className="btn btn-primary mobile-result-button"
        onClick={onOpen}
        disabled={loading}
        aria-haspopup="dialog"
      >
        <ResultsIcon />
        دیدن فهرست
      </button>
    </div>
  );
}
