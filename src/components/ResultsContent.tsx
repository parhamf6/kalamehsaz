"use client";

import { useId, useRef } from "react";

import { issueMessage } from "@/lib/messages";
import { formatNumber, toPersianDigits } from "@/lib/persian";
import type { FilterIssue } from "@/lib/types";
import { getPageItems } from "@/lib/ui";

import {
  AlertIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  SparkIcon,
} from "./icons";

interface ResultsContentProps {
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

function SkeletonGrid() {
  return (
    <div className="word-list is-skeleton" aria-hidden="true">
      {Array.from({ length: 10 }, (_, index) => (
        <span key={index} className="word-card is-skeleton">
          <span className="skeleton-line skeleton-rank" />
          <span className="skeleton-line skeleton-word" />
        </span>
      ))}
    </div>
  );
}

export default function ResultsContent({
  words,
  totalMatches,
  page,
  totalPages,
  pageSize,
  loading,
  error,
  issues,
  hasFilters,
  showLength,
  onPageChange,
  onClear,
  onRetry,
  onCopy,
}: ResultsContentProps) {
  const headingId = useId();
  const topRef = useRef<HTMLDivElement>(null);

  const goToPage = (next: number) => {
    onPageChange(next);
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.requestAnimationFrame(() => {
      topRef.current?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "nearest",
      });
    });
  };

  const heading = (
    <h2 id={headingId} className="sr-only">
      واژه‌های ممکن
    </h2>
  );

  if (loading) {
    return (
      <section className="results-panel" aria-labelledby={headingId} aria-busy="true">
        <div ref={topRef} />
        {heading}
        <p className="results-loading-note">
          <SparkIcon />
          در حال آماده‌سازی واژه‌ها…
        </p>
        <SkeletonGrid />
      </section>
    );
  }

  if (error) {
    return (
      <section className="results-panel" aria-labelledby={headingId}>
        <div ref={topRef} />
        {heading}
        <div className="state-card is-error" role="alert">
          <span className="state-icon" aria-hidden="true">
            <AlertIcon />
          </span>
          <h3>واژه‌ها بارگیری نشدند</h3>
          <p>
            فایل داده‌ها از سرور دریافت نشد. اتصال را بررسی کن و دوباره تلاش کن.
          </p>
          <button type="button" className="btn btn-soft" onClick={onRetry}>
            تلاش دوباره
          </button>
        </div>
      </section>
    );
  }

  if (issues.length > 0) {
    return (
      <section className="results-panel" aria-labelledby={headingId}>
        <div ref={topRef} />
        {heading}
        <div className="state-card is-warning" role="alert">
          <span className="state-icon" aria-hidden="true">
            <AlertIcon />
          </span>
          <h3>این ترکیب با هم جور نیست</h3>
          <p>تا وقتی تناقض برطرف نشود، واژه‌ای نمایش داده نمی‌شود:</p>
          <ul className="issue-list">
            {issues.map((issue, index) => (
              <li key={`${issue.code}-${index}`}>{issueMessage(issue)}</li>
            ))}
          </ul>
          {hasFilters ? (
            <button type="button" className="btn btn-soft" onClick={onClear}>
              پاک کردن همهٔ حدس‌ها و فیلترها
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  if (totalMatches === 0) {
    return (
      <section className="results-panel" aria-labelledby={headingId}>
        <div ref={topRef} />
        {heading}
        <div className="state-card">
          <div className="empty-tiles" aria-hidden="true">
            <span>؟</span>
            <span className="is-green">؟</span>
            <span className="is-yellow">؟</span>
            <span>؟</span>
            <span className="is-gray">؟</span>
          </div>
          <h3>واژه‌ای پیدا نشد</h3>
          <p>
            شاید یک حرف را اشتباه رنگ کرده‌ای. یک رنگ را عوض کن یا یک فیلتر را
            بردار و دوباره امتحان کن.
          </p>
          {hasFilters ? (
            <button type="button" className="btn btn-soft" onClick={onClear}>
              پاک کردن همهٔ حدس‌ها و فیلترها
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalMatches);
  const pageItems = getPageItems(page, totalPages);

  return (
    <section className="results-panel" aria-labelledby={headingId}>
      <div ref={topRef} />
      {heading}

      <div className="results-meta">
        <p>
          نمایش{" "}
          <strong>{formatNumber(from)}</strong> تا{" "}
          <strong>{formatNumber(to)}</strong> از{" "}
          <strong>{formatNumber(totalMatches)}</strong> واژه
        </p>
        <span className="results-order">
          {showLength ? "طول، سپس الفبا" : "ترتیب الفبا"}
        </span>
      </div>

      <ol className="word-list" start={from}>
        {words.map((word, index) => (
          <li key={`${word}-${from + index}`}>
            <button
              type="button"
              className="word-card"
              onClick={() => onCopy(word)}
              aria-label={
                showLength
                  ? `کپی «${word}»، ${toPersianDigits(Array.from(word).length)} حرف`
                  : `کپی «${word}»`
              }
              title="برای کپی بزن"
            >
              <span className="word-rank" aria-hidden="true">
                {toPersianDigits(from + index)}
              </span>
              <span className="word-text" lang="fa">
                {word}
              </span>
              {showLength ? (
                <span
                  className="word-length"
                  aria-hidden="true"
                  title={`${toPersianDigits(Array.from(word).length)} حرف`}
                >
                  {toPersianDigits(Array.from(word).length)}
                </span>
              ) : null}
              <span className="word-copy" aria-hidden="true">
                <CopyIcon />
              </span>
            </button>
          </li>
        ))}
      </ol>

      {totalPages > 1 ? (
        <nav className="pagination" aria-label="صفحه‌بندی نتیجه‌ها">
          <button
            type="button"
            className="page-button is-nav"
            disabled={page === 1}
            onClick={() => goToPage(page - 1)}
            aria-label="صفحهٔ قبلی"
          >
            <ChevronRightIcon />
            <span>قبلی</span>
          </button>

          <div className="page-numbers">
            {pageItems.map((item, index) =>
              item === "ellipsis" ? (
                <span key={`ellipsis-${index}`} className="page-ellipsis">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`page-button${item === page ? " is-current" : ""}`}
                  aria-current={item === page ? "page" : undefined}
                  aria-label={`صفحهٔ ${toPersianDigits(item)}`}
                  onClick={() => goToPage(item)}
                >
                  {toPersianDigits(item)}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            className="page-button is-nav"
            disabled={page === totalPages}
            onClick={() => goToPage(page + 1)}
            aria-label="صفحهٔ بعدی"
          >
            <span>بعدی</span>
            <ChevronLeftIcon />
          </button>

          <span className="page-status">
            صفحهٔ {toPersianDigits(page)} از {toPersianDigits(totalPages)}
          </span>
        </nav>
      ) : null}
    </section>
  );
}
