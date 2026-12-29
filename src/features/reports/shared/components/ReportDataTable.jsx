import { BarChart3, Loader2 } from "lucide-react";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import ReportCellRenderer from "./ReportCellRenderer.jsx";

/**
 * Reusable theme-matched data table card with header hint, empty state, and optional pagination.
 */
export default function ReportDataTable({
  title = "Report Records",
  rightHint = "",
  rows = [],
  columns = [],
  meta = { page: 1, limit: 50, total: 0, totalPages: 1 },
  supportsPagination = false,
  isFetching = false,
  emptyTitle = "No records for this selection",
  emptySubtitle = "Try widening your date range or resetting active filters to inspect more records.",
  onChangePage,
  onChangeLimit,
  onRowClick,
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-base-300/90 bg-base-100 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-base-200 flex flex-wrap items-center justify-between gap-2 bg-base-200/35">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
            <span>
              {title} ({rows.length})
            </span>
            {isFetching && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
          </div>
          {rightHint && <span className="text-[11px] font-medium text-base-content/50">{rightHint}</span>}
        </div>

        {rows.length === 0 ? (
          <div className="p-12 text-center">
            <BarChart3 className="w-10 h-10 text-base-content/25 mx-auto mb-2" />
            <p className="text-sm font-bold text-base-content">{emptyTitle}</p>
            <p className="text-xs text-base-content/55 mt-1 max-w-md mx-auto">{emptySubtitle}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/45 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-4 py-3 whitespace-nowrap ${
                        col.align === "right" ? "text-right" : "text-left"
                      }`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200/80">
                {rows.map((row, rIdx) => (
                  <tr
                    key={
                      row.id ||
                      row.product_id ||
                      row.customer_id ||
                      row.supplier_id ||
                      row.month_key ||
                      row.date ||
                      rIdx
                    }
                    onClick={onRowClick ? () => onRowClick(row, rIdx) : undefined}
                    className={`transition-colors ${
                      onRowClick ? "cursor-pointer hover:bg-primary/5" : "hover:bg-base-200/30"
                    }`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 ${col.align === "right" ? "text-right" : "text-left"}`}
                      >
                        <ReportCellRenderer value={row?.[col.key]} col={col} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {supportsPagination && (
        <Pagination
          page={meta.page}
          limit={meta.limit}
          total={meta.total}
          totalPages={meta.totalPages}
          onPageChange={onChangePage}
          onLimitChange={onChangeLimit}
        />
      )}
    </div>
  );
}
