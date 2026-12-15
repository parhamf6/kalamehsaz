import { formatNumber } from "@/lib/persian";
import { SITE_AUTHOR } from "@/lib/site";

import BrandMark from "./BrandMark";

export default function SiteFooter({ total }: { total: number }) {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <a
              className="brand brand-footer"
              href="#top"
              aria-label="کلمه‌ساز، بازگشت به بالای صفحه"
            >
              <BrandMark />
              <span className="brand-name">کلمه‌ساز</span>
            </a>
            <p>
              کلمه‌ساز، واژه‌ساز رایگان و حل‌کنندهٔ وردل فارسی. حدس‌هایت را رنگ
              کن، فهرست واژه‌های ممکن را ببین و روی هر واژه بزن تا کپی شود.
              بدون حساب کاربری و بدون فرستادن حدس‌ها به سرور.
            </p>
          </div>

          <div className="footer-col">
            <h3>داده‌ها و مجوز</h3>
            <ul>
              <li>
                فهرست واژه‌ها از{" "}
                <a
                  href="https://github.com/samanvp/persian-lexicon"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  مخزن persian-lexicon
                </a>{" "}
                با مجوز MIT گرفته شده است.
              </li>
              <li>
                فونت وزیرمتن با مجوز OFL 1.1 استفاده شده است (
                <a href="/fonts/OFL-Vazirmatn.txt" target="_blank" rel="noreferrer">
                  متن مجوز
                </a>
                ).
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>یادآوری</h3>
            <p>
              این واژه‌نامه ممکن است واژه‌های توهین‌آمیز داشته باشد؛ فیلتر
              محتوایی روی داده اعمال نشده است.
            </p>
            <p>
              همهٔ محاسبه‌ها در مرورگر انجام می‌شوند. از حدس‌هایت چیزی روی سرور
              ذخیره یا ارسال نمی‌شود.
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>کلمه‌ساز · {formatNumber(total)} واژهٔ فارسی</span>
          <span className="footer-credit">
            ساخته‌شده توسط{" "}
            <a
              href="https://github.com/parhamf6"
              target="_blank"
              rel="noreferrer noopener"
            >
              {SITE_AUTHOR.name}
            </a>{" "}
            با کمک هوش مصنوعی
          </span>
        </div>
      </div>
    </footer>
  );
}
