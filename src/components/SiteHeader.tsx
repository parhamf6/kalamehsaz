"use client";

import { useState, type MouseEvent } from "react";

import { formatNumber } from "@/lib/persian";

import BrandMark from "./BrandMark";
import HelpDialog from "./HelpDialog";
import { HelpIcon } from "./icons";

export default function SiteHeader({ total }: { total: number }) {
  const [helpOpen, setHelpOpen] = useState(false);

  const handleFiltersClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const details = document.getElementById("filters");
    if (!(details instanceof HTMLDetailsElement)) return;
    event.preventDefault();
    details.open = true;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    details.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
    window.history.replaceState(null, "", "#filters");
  };

  return (
    <>
      <header className="site-header" id="top">
        <div className="shell header-inner">
          <a className="brand" href="#solver" aria-label="کلمه‌ساز، رفتن به حل‌کننده">
            <BrandMark />
            <span className="brand-copy">
              <span className="brand-name">کلمه‌ساز</span>
              <span className="brand-sub">واژه‌ساز · حل وردل فارسی</span>
            </span>
          </a>

          <nav className="header-nav" aria-label="پیوندهای اصلی">
            <a href="#filters" onClick={handleFiltersClick}>
              فیلترها
            </a>
          </nav>

          <div className="header-actions">
            <span className="header-count">
              <span className="header-count-dot" aria-hidden="true" />
              {formatNumber(total)} واژه
            </span>
            <button
              type="button"
              className="header-help"
              onClick={() => setHelpOpen(true)}
              aria-haspopup="dialog"
              aria-label="راهنما"
            >
              <HelpIcon />
              <span className="header-help-label">راهنما</span>
            </button>
          </div>
        </div>
      </header>

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
