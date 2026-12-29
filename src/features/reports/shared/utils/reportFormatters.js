import {
  POS_CODE_BADGE_CLASS,
  buildCompanyFilterOptions,
  extractEntity,
  extractList,
  extractMeta,
  extractPosError,
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatQty,
} from "../../../pos/utils/posHelper.js";

export {
  POS_CODE_BADGE_CLASS,
  buildCompanyFilterOptions,
  extractEntity,
  extractList,
  extractMeta,
  extractPosError,
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatQty,
};

export const formatShortReportDate = (value) => {
  if (!value) return "—";
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split("-").map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
    return dt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  return formatDateTime(str);
};

export const formatPercent = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "0.0%";
  return `${num.toFixed(1)}%`;
};

export const toLocalIsoDate = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const getQuickPresetDates = (preset) => {
  const today = new Date();
  const todayStr = toLocalIsoDate(today);
  if (preset === "today") {
    return { fromDate: todayStr, toDate: todayStr };
  }
  if (preset === "7d") {
    const s = new Date(today);
    s.setDate(today.getDate() - 6);
    return { fromDate: toLocalIsoDate(s), toDate: todayStr };
  }
  if (preset === "month") {
    const s = new Date(today.getFullYear(), today.getMonth(), 1);
    return { fromDate: toLocalIsoDate(s), toDate: todayStr };
  }
  return { fromDate: "", toDate: "" };
};

export const exportReportCsv = ({ filename = "report", columns = [], rows = [] }) => {
  const escapeCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const headerLine = columns.map((c) => escapeCell(c.label)).join(",");
  const dataLines = rows.map((row) =>
    columns
      .map((c) => {
        const raw = typeof c.exportValue === "function" ? c.exportValue(row) : row?.[c.key];
        return escapeCell(raw);
      })
      .join(",")
  );
  const csv = [headerLine, ...dataLines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
