import { toPersianDigits } from "./persian";
import type { FilterIssue } from "./types";

function text(
  issue: FilterIssue,
  key: string,
  fallback = "",
): string {
  const value = issue.params?.[key];
  return value === undefined ? fallback : String(value);
}

function num(issue: FilterIssue, key: string): string {
  const value = issue.params?.[key];
  return typeof value === "number" ? toPersianDigits(value) : String(value ?? "");
}

export function issueMessage(issue: FilterIssue): string {
  switch (issue.code) {
    case "invalid-range":
      return `کمینه طول (${num(issue, "min")}) نباید از بیشینه (${num(issue, "max")}) بیشتر باشد.`;
    case "required-exceeds-length":
      return `دست‌کم ${num(issue, "minCopies")} حرف لازم است، ولی طول واژه ${num(issue, "length")} است.`;
    case "pattern-conflict":
      return `در جایگاه ${num(issue, "position")} دو حرف متفاوت («${text(issue, "first")}» و «${text(issue, "second")}») تعیین شده است.`;
    case "yellow-fixed-conflict":
      return `حرف «${text(issue, "letter")}» برای جایگاه ${num(issue, "position")} هم سبز و هم زرد است.`;
    case "gray-fixed-conflict":
      return `حرف «${text(issue, "letter")}» برای جایگاه ${num(issue, "position")} هم ثابت و هم خاکستری است.`;
    case "affix-too-long":
      return text(issue, "side") === "ends"
        ? "طول «پایان واژه» از طول واژه بیشتر است."
        : "طول «شروع واژه» از طول واژه بیشتر است.";
    case "required-not-allowed":
      return `حرف «${text(issue, "letter")}» الزامی است ولی در فهرست حروف مجاز نیست.`;
    case "pattern-not-allowed":
      return `حرف «${text(issue, "letter")}» در شروع یا پایان آمده ولی در فهرست حروف مجاز نیست.`;
    case "pattern-excluded":
      return `حرف «${text(issue, "letter")}» هم در شروع یا پایان آمده و هم کنار گذاشته شده است.`;
    case "pattern-exceeds-required":
      return `حرف «${text(issue, "letter")}» ${num(issue, "pattern")} بار در جایگاه‌های ثابت آمده، ولی فقط ${num(issue, "required")} نسخه از آن مجاز است.`;
    case "allowed-empty":
      return "برای حالت «فقط از حروف مجاز»، دست‌کم یک حرف وارد کنید.";
    case "allowed-no-repetition":
      return `حرف «${text(issue, "letter")}» ${num(issue, "count")} بار لازم شده است، ولی تکرار در حالت حروف مجاز خاموش است.`;
    case "allowed-too-small":
      return `طول ${num(issue, "length")} حرفی از تعداد حروف مجاز (${num(issue, "allowed")}) بیشتر است و تکرار هم مجاز نیست.`;
    case "guess-green-conflict":
      return `در جایگاه ${num(issue, "position")} دو حدس متفاوت «${text(issue, "first")}» و «${text(issue, "second")}» را سبز کرده‌اند.`;
    case "guess-count-conflict":
      return `حدس‌ها دربارهٔ تعداد «${text(issue, "letter")}» هم‌نظر نیستند: یکی ${num(issue, "first")} نسخه و دیگری ${num(issue, "second")} نسخه می‌گوید.`;
    case "guess-exact-below-required":
      return `«${text(issue, "letter")}» دست‌کم ${num(issue, "required")} نسخه لازم دارد، ولی حدس‌ها فقط ${num(issue, "exact")} نسخه را تأیید می‌کنند.`;
    case "guess-excluded-conflict":
      return `«${text(issue, "letter")}» هم کنار گذاشته شده و هم در حدس‌ها لازم شده است.`;
    default:
      return "این ترکیب فیلترها با هم سازگار نیست.";
  }
}
