/**
 * Shared Utility Functions
 */

// ─────────────────────────────────────────────
// DATE HELPERS
// ─────────────────────────────────────────────

const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export function formatDate(date, opts = {}) {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d)) return "—";
  if (opts.relative) return relativeTime(d);
  return d.toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric", ...opts,
  });
}

export function formatDateTime(date) {
  if (!date) return "—";
  const d = new Date(date);
  return d.toLocaleString("en-US", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export function relativeTime(date) {
  const d    = new Date(date);
  const now  = new Date();
  const diff = Math.floor((now - d) / 1000);

  if (diff < 60)           return "just now";
  if (diff < 3600)         return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400)        return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7)    return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(date);
}

export function monthLabel(month, year) {
  return `${MONTHS_SHORT[month - 1]} ${year}`;
}

export function getCurrentMonthYear() {
  const d = new Date();
  return { month: d.getMonth() + 1, year: d.getFullYear() };
}

// ─────────────────────────────────────────────
// FILE HELPERS
// ─────────────────────────────────────────────

export function formatFileSize(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return `${size.toFixed(unit > 0 ? 1 : 0)} ${units[unit]}`;
}

export function getFileExtension(filename) {
  return filename?.split(".").pop()?.toLowerCase() || "";
}

export function getFileIcon(mimeType) {
  if (!mimeType) return "📎";
  if (mimeType === "application/pdf")                   return "📄";
  if (mimeType.startsWith("image/"))                   return "🖼️";
  if (mimeType.includes("spreadsheet") || mimeType === "text/csv") return "📊";
  if (mimeType.includes("word"))                       return "📝";
  return "📎";
}

// ─────────────────────────────────────────────
// STRING HELPERS
// ─────────────────────────────────────────────

export function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function truncate(str, len = 50) {
  if (!str || str.length <= len) return str;
  return str.slice(0, len) + "…";
}

export function initials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// ─────────────────────────────────────────────
// NUMBER HELPERS
// ─────────────────────────────────────────────

export function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : (plural || singular + "s")}`;
}

export function pct(value, total) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

// ─────────────────────────────────────────────
// CHECKLIST HELPERS
// ─────────────────────────────────────────────

export function getChecklistProgress(checklist) {
  const items = checklist?.items || [];
  const total    = items.length;
  const completed = items.filter((i) =>
    ["UPLOADED", "APPROVED"].includes(i.documentRequest?.status)
  ).length;
  return { total, completed, pct: pct(completed, total) };
}

export function isOverdue(dueDate) {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date();
}
