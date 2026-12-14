import { useMemo } from "react";
import { Tags, Loader2 } from "lucide-react";
import { formatCurrency, formatQty } from "../../pos/utils/posHelper.js";

const getHeatmapColorClass = (relativeRatio) => {
  if (relativeRatio >= 0.8) return "bg-violet-700 text-white";
  if (relativeRatio >= 0.55) return "bg-violet-600 text-white";
  if (relativeRatio >= 0.35) return "bg-violet-500 text-white";
  if (relativeRatio >= 0.18) return "bg-violet-400 text-white";
  if (relativeRatio > 0) return "bg-violet-200 text-violet-950";
  return "bg-base-200 text-base-content/55";
};

export default function CategorySalesCard({
  categoryData = {},
  includeEmpty = false,
  onToggleIncludeEmpty,
  loading = false,
}) {
  const totalSales = Number(categoryData?.total_category_sales || 0);
  const categories = useMemo(
    () => (Array.isArray(categoryData?.categories) ? categoryData.categories : []),
    [categoryData]
  );

  const peakCategorySales = useMemo(() => {
    let maxVal = 0;
    for (const c of categories) {
      maxVal = Math.max(maxVal, Number(c.total_sales || 0));
    }
    return maxVal || 1;
  }, [categories]);

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-base-content/75">
            <Tags className="w-4 h-4 text-base-content/55" />
            <span>Category Sales Matrix</span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-600" />}
          </div>

          {onToggleIncludeEmpty && (
            <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-base-300 bg-base-100 cursor-pointer text-[11px] font-semibold text-base-content/65">
              <input
                type="checkbox"
                checked={includeEmpty}
                onChange={(e) => onToggleIncludeEmpty(e.target.checked)}
                className="checkbox checkbox-primary checkbox-xs"
              />
              <span>Show 0-Sales</span>
            </label>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2 mb-4">
          <div className="text-3xl font-bold tracking-tight text-base-content font-display tabular-nums">
            {formatCurrency(totalSales, false)}
          </div>
          <span className="text-xs font-medium text-base-content/55">
            {categories.length} apparel categories
          </span>
        </div>
      </div>

      {/* Stepped Violet Matrix inspired cleanly by Image 2 Cohort grid */}
      <div className="flex-1">
        {categories.length === 0 ? (
          <div className="py-12 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
            No category sales recorded in the selected date window.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-64 overflow-y-auto pr-0.5">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-base-200 text-[10px] font-bold uppercase tracking-wider text-base-content/45">
                  <th className="pb-2 text-left">Category</th>
                  <th className="pb-2 text-center">Qty</th>
                  <th className="pb-2 text-center">Share Heat</th>
                  <th className="pb-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200/70">
                {categories.map((cat, idx) => {
                  const pct = Math.min(100, Math.max(0, Number(cat.percentage_share || 0)));
                  const relRatio = Number(cat.total_sales || 0) / peakCategorySales;
                  const heatClass = getHeatmapColorClass(relRatio);

                  return (
                    <tr key={cat.category_id || cat.category_code || idx} className="group">
                      <td className="py-2.5 pr-2">
                        <div className="font-bold text-base-content truncate max-w-[155px]">
                          {cat.category_name}
                        </div>
                        <div className="text-[10px] text-base-content/45 font-mono">
                          {cat.category_code} • {formatQty(cat.invoice_count)} bills
                        </div>
                      </td>
                      <td className="py-2.5 text-center font-semibold text-base-content/75 tabular-nums">
                        {formatQty(cat.quantity_sold)}
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center justify-center">
                          <span
                            className={`inline-flex items-center justify-center min-w-[54px] px-2.5 py-1 rounded-md text-[11px] font-bold tabular-nums shadow-2xs transition-transform group-hover:scale-105 ${heatClass}`}
                          >
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right font-extrabold text-base-content tabular-nums">
                        {formatCurrency(cat.total_sales, false)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
