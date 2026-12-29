import { BarChart3, ChevronLeft, ChevronRight, Eye, Loader2 } from "lucide-react";
import {
  formatCurrency,
  formatQty,
  formatShortReportDate,
} from "../../../shared/utils/reportFormatters.js";

/**
 * Interactive Daily Sales Register table where clicking a day focuses the intraday 1H/1D chart.
 */
export default function DailySalesRegisterTable({
  rows = [],
  meta = { total: 0, page: 1, limit: 50, totalPages: 1 },
  selectedDate,
  onSelectDate,
  onChangePage,
  onChangeLimit,
  isFetching = false,
}) {
  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 shadow-2xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-base-200 flex flex-wrap items-center justify-between gap-2 bg-base-200/35">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/70">
          <span>Daily Sales Register ({rows.length})</span>
          {isFetching && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
        </div>
        <span className="text-[11px] font-medium text-base-content/50">
          Click any row to inspect its 24h intraday curve
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="p-12 text-center">
          <BarChart3 className="w-10 h-10 text-base-content/25 mx-auto mb-2" />
          <p className="text-sm font-bold text-base-content">No daily sales records found</p>
          <p className="text-xs text-base-content/55 mt-1 max-w-md mx-auto">
            Try widening your date range or clearing branch filters to inspect billing days.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-base-200/45 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              <tr>
                <th className="px-4 py-3 text-left whitespace-nowrap">Date</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Bills (POS / Inv)</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Qty</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Gross Sales</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Returns</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Net Sales</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Paid</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/70">
              {rows.map((row) => {
                const isFocused = selectedDate === row.date;
                return (
                  <tr
                    key={row.date}
                    onClick={() => onSelectDate?.(row.date)}
                    className={`cursor-pointer transition-colors ${
                      isFocused ? "bg-primary/6 hover:bg-primary/10" : "hover:bg-base-200/35"
                    }`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-base-content">
                          {formatShortReportDate(row.date)}
                        </span>
                        {isFocused && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/12 text-primary text-[10px] font-bold">
                            <Eye className="w-2.5 h-2.5" /> Inspecting
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                      <span className="font-bold text-base-content">{formatQty(row.invoice_count)}</span>
                      <span className="text-[11px] text-base-content/50 ml-1.5">
                        ({formatQty(row.pos_bill_count)}/{formatQty(row.tax_invoice_count)})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                      {formatQty(row.total_quantity)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                      {formatCurrency(row.gross_sales, false)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums text-rose-600">
                      {formatCurrency(row.returns_amount, false)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums font-extrabold text-base-content">
                      {formatCurrency(row.net_sales, false)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums font-semibold text-emerald-600">
                      {formatCurrency(row.paid_amount, false)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums font-semibold text-rose-600">
                      {formatCurrency(row.due_amount, false)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {meta.total > 0 && (
        <div className="px-5 py-3 border-t border-base-200 flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/60">
          <span>
            Showing{" "}
            <strong className="text-base-content">
              {(meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)}
            </strong>{" "}
            of <strong className="text-base-content">{meta.total}</strong> days
          </span>
          <div className="flex items-center gap-2">
            <select
              value={meta.limit}
              onChange={(e) => onChangeLimit?.(Number(e.target.value))}
              className="h-8 px-2 rounded-lg border border-base-300 bg-base-100 text-xs font-semibold outline-none"
            >
              {[25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={meta.page <= 1}
              onClick={() => onChangePage?.(Math.max(1, meta.page - 1))}
              className="h-8 px-2.5 rounded-lg border border-base-300 disabled:opacity-40 cursor-pointer flex items-center gap-1 hover:bg-base-200"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <span className="font-bold tabular-nums px-1">
              {meta.page} / {meta.totalPages}
            </span>
            <button
              type="button"
              disabled={meta.page >= meta.totalPages}
              onClick={() => onChangePage?.(meta.page + 1)}
              className="h-8 px-2.5 rounded-lg border border-base-300 disabled:opacity-40 cursor-pointer flex items-center gap-1 hover:bg-base-200"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
