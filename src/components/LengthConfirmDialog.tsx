"use client";

import { formatLengthLabel, toPersianDigits } from "@/lib/persian";

import Dialog from "./Dialog";
import { AlertIcon, CloseIcon } from "./icons";

interface LengthConfirmDialogProps {
  open: boolean;
  currentLength: number;
  nextLength: number | null;
  guessCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function LengthConfirmDialog({
  open,
  currentLength,
  nextLength,
  guessCount,
  onCancel,
  onConfirm,
}: LengthConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      className="modal confirm-modal"
      labelledBy="length-confirm-title"
      describedBy="length-confirm-desc"
    >
      <div className="modal-head">
        <div>
          <p className="modal-kicker">تغییر طول واژه</p>
          <h2 id="length-confirm-title">حدس‌های فعلی پاک می‌شوند</h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="بستن"
          onClick={onCancel}
        >
          <CloseIcon />
        </button>
      </div>

      <div className="modal-body">
        <div className="confirm-illustration" aria-hidden="true">
          <AlertIcon />
        </div>
        <p id="length-confirm-desc" className="confirm-text">
          طول واژه از {formatLengthLabel(currentLength)} به{" "}
          <strong>{nextLength === null ? "" : formatLengthLabel(nextLength)}</strong>{" "}
          تغییر می‌کند و {toPersianDigits(guessCount)} حدس ثبت‌شده پاک می‌شود.
          حدس‌ها فقط برای طول دقیق فعلی معنا دارند.
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onCancel}
            data-autofocus
          >
            انصراف
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            تغییر طول و پاک کردن حدس‌ها
          </button>
        </div>
      </div>
    </Dialog>
  );
}
