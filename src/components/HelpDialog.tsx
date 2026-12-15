"use client";

import Dialog from "./Dialog";
import { CloseIcon } from "./icons";

interface HelpDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function HelpDialog({ open, onClose }: HelpDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="modal help-modal"
      labelledBy="help-title"
    >
      <div className="modal-head">
        <div>
          <p className="modal-kicker">راهنمای سریع</p>
          <h2 id="help-title">مثل وردل فکر کن</h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="بستن راهنما"
          onClick={onClose}
          data-autofocus
        >
          <CloseIcon />
        </button>
      </div>

      <div className="modal-body">
        <p className="help-lead">
          هر حدسی که در وردل زده‌ای را اینجا وارد کن، رنگ هر حرف را مشخص کن و
          واژه‌های ممکن را همان لحظه ببین.
        </p>

        <div className="help-legend" role="group" aria-label="معنی رنگ‌ها">
          <div className="help-legend-item">
            <span className="tile is-green">س</span>
            <span>
              <strong>سبز</strong>
              <small>جای درست</small>
            </span>
          </div>
          <div className="help-legend-item">
            <span className="tile is-yellow">ل</span>
            <span>
              <strong>زرد</strong>
              <small>جای دیگر</small>
            </span>
          </div>
          <div className="help-legend-item">
            <span className="tile is-gray">ا</span>
            <span>
              <strong>خاکستری</strong>
              <small>در واژه نیست</small>
            </span>
          </div>
        </div>

        <ol className="help-steps">
          <li>
            <span className="help-step-number">۱</span>
            <div>
              <h3>واژهٔ حدس را بنویس</h3>
              <p>
                طول حدس باید با طولی که بالای صفحه انتخاب کرده‌ای یکی باشد.
                کادر حدس، حروف غیرفارسی و فاصله‌ها را خودش پاک می‌کند.
              </p>
            </div>
          </li>
          <li>
            <span className="help-step-number">۲</span>
            <div>
              <h3>رنگ هر حرف را انتخاب کن</h3>
              <p>
                اول یکی از سه رنگ را از نوار رنگ‌ها انتخاب کن، بعد روی حرف بزن.
                رنگ پیش‌فرض خاکستری است؛ اگر حدست کاملاً غلط است، همان را نگه
                دار.
              </p>
            </div>
          </li>
          <li>
            <span className="help-step-number">۳</span>
            <div>
              <h3>حدس را اضافه کن</h3>
              <p>
                دکمهٔ «افزودن حدس» را بزن. هر حدس جدید روی حدس‌های قبلی اعمال
                می‌شود و فهرست واژه‌های ممکن را دقیق‌تر می‌کند. با دکمهٔ ویرایش
                می‌توانی رنگ‌های یک حدس را عوض کنی.
              </p>
            </div>
          </li>
        </ol>

        <div className="help-note">
          <h3>تکرار حروف، دقیقاً مثل وردل</h3>
          <p>
            اگر حرفی در یک حدس دو بار زرد شود، واژه دست‌کم دو نسخه از آن را دارد.
            اگر همان حرف یک نسخهٔ سبز و یک نسخهٔ خاکستری داشته باشد، واژه دقیقاً
            یک نسخه دارد. سبز و زردهای چند حدس هم با هم ترکیب می‌شوند؛ ممکن است
            یک نسخه در یک حدس سبز و در حدس دیگر زرد دیده شود.
          </p>
        </div>

        <div className="help-note">
          <h3>وقتی نتیجه صفر شد</h3>
          <p>
            اگر ترکیب رنگ‌ها با هم جور نباشد، به‌جای یک صفر بی‌توضیح، پیام دقیق
            می‌بینی. آخرین حدس را حذف کن، رنگ یک حرف را عوض کن یا از فیلترهای
            پیشرفته کمک بگیر.
          </p>
        </div>

        <p className="help-foot">
          روی هر واژه در فهرست نتیجه بزن تا در کلیپ‌بورد کپی شود. همهٔ محاسبه‌ها
          در مرورگر انجام می‌شوند و هیچ حدسی به سرور فرستاده نمی‌شود.
        </p>
      </div>
    </Dialog>
  );
}
