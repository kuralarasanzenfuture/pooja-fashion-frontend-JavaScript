import {
  POS_CODE_BADGE_CLASS,
  formatCurrency,
  formatDateTime,
  formatPercent,
  formatQty,
  formatShortReportDate,
} from "../utils/reportFormatters.js";

/**
 * Unified formatted table cell renderer for all report columns.
 */
export default function ReportCellRenderer({ value, col }) {
  if (col.format === "code") {
    return value ? <span className={POS_CODE_BADGE_CLASS}>{value}</span> : "—";
  }
  if (col.format === "mono") {
    return <span className="font-mono text-xs text-base-content/80">{value || "—"}</span>;
  }
  if (col.format === "strongText") {
    return <span className="font-bold text-base-content">{value || "—"}</span>;
  }
  if (col.format === "date") {
    return (
      <span className="text-xs text-base-content/80 whitespace-nowrap">
        {formatShortReportDate(value)}
      </span>
    );
  }
  if (col.format === "dateTime") {
    return (
      <span className="text-xs text-base-content/75 whitespace-nowrap">
        {formatDateTime(value)}
      </span>
    );
  }
  if (col.format === "qty") {
    return <span className="tabular-nums font-medium">{formatQty(value ?? 0)}</span>;
  }
  if (col.format === "qtyStrong") {
    return <span className="tabular-nums font-extrabold text-base-content">{formatQty(value ?? 0)}</span>;
  }
  if (col.format === "qtyEmerald") {
    return <span className="tabular-nums font-bold text-emerald-600">{formatQty(value ?? 0)}</span>;
  }
  if (col.format === "qtyRose") {
    return <span className="tabular-nums font-bold text-rose-600">{formatQty(value ?? 0)}</span>;
  }
  if (col.format === "currency") {
    return (
      <span className="tabular-nums font-medium text-base-content/85">
        {formatCurrency(value ?? 0, false)}
      </span>
    );
  }
  if (col.format === "currencyStrong") {
    return (
      <span className="tabular-nums font-black text-base-content">
        {formatCurrency(value ?? 0, false)}
      </span>
    );
  }
  if (col.format === "currencyEmerald") {
    return (
      <span className="tabular-nums font-bold text-emerald-600">
        {formatCurrency(value ?? 0, false)}
      </span>
    );
  }
  if (col.format === "currencyRose") {
    return (
      <span
        className={`tabular-nums font-bold ${
          Number(value || 0) > 0 ? "text-rose-600" : "text-base-content/45"
        }`}
      >
        {formatCurrency(value ?? 0, false)}
      </span>
    );
  }
  if (col.format === "percent") {
    return (
      <span className="inline-flex px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold tabular-nums">
        {formatPercent(value)}
      </span>
    );
  }
  if (col.format === "booleanFlag") {
    return value ? (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/12 text-rose-600 border border-rose-500/20">
        Yes
      </span>
    ) : (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-base-200 text-base-content/60">
        No
      </span>
    );
  }
  if (col.format === "badge") {
    const raw = String(value || "").toLowerCase();
    const label = String(value || "—").replace(/_/g, " ");
    const tone =
      raw === "inflow" || raw === "posted" || raw === "paid" || raw === "b2b"
        ? "bg-emerald-500/12 text-emerald-700 border-emerald-500/25"
        : raw === "outflow" || raw === "cancelled" || raw === "out_of_stock" || raw === "critical"
        ? "bg-rose-500/12 text-rose-600 border-rose-500/25"
        : raw === "low" || raw === "draft"
        ? "bg-amber-500/12 text-amber-700 border-amber-500/25"
        : "bg-base-200 text-base-content/80 border-base-300";
    return (
      <span
        className={`inline-flex px-2 py-0.5 rounded-full text-[10.5px] font-bold capitalize border whitespace-nowrap ${tone}`}
      >
        {label}
      </span>
    );
  }
  return <span className="text-xs text-base-content/80">{value || "—"}</span>;
}
