"use client";

import { formatNumber } from "@/lib/persian";
import type { FilterIssue } from "@/lib/types";

import ResultsContent from "./ResultsContent";

interface ResultsSidebarProps {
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
}

export default function ResultsSidebar(props: ResultsSidebarProps) {
  const { totalMatches, loading } = props;

  return (
    <aside className="results-sidebar" aria-label="نتیجهٔ زنده">
      <header className="results-sidebar-head">
        <div>
          <p className="results-kicker">
            <span className="live-dot" aria-hidden="true" />
            نتیجهٔ زنده
          </p>
          <p className="results-count">
            <strong>{loading ? "…" : formatNumber(totalMatches)}</strong>
            <span>واژهٔ ممکن</span>
          </p>
        </div>
        <span className="results-sidebar-note">با هر حدس به‌روز می‌شود</span>
      </header>

      <div className="results-sidebar-body">
        <ResultsContent {...props} />
      </div>
    </aside>
  );
}
