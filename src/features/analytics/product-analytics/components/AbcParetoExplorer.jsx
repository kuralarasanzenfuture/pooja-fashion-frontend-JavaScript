import ParetoComboChart from "../../shared/components/charts/ParetoComboChart.jsx";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";
import { formatAbcBadgeClass } from "../utils/productAnalyticsHelpers.js";

const ABC_CLASSES = [
  { id: "all", label: "All Classes" },
  { id: "A", label: "Class A (Top 80%)" },
  { id: "B", label: "Class B (Next 15%)" },
  { id: "C", label: "Class C (Long Tail)" },
];

/**
 * Interactive Pareto A/B/C Explorer with combo curve and SKU contribution ranking table.
 */
export default function AbcParetoExplorer({
  summary = [],
  items = [],
  abcClass = "all",
  onChangeAbcClass,
}) {
  return (
    <div className="space-y-4">
      {Array.isArray(summary) && summary.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {summary.map((tier) => (
            <div
              key={tier.abc_class}
              className="rounded-3xl border border-base-300/90 bg-base-100 p-4 shadow-2xs flex items-center justify-between gap-3"
            >
              <div>
                <span
                  className={`inline-block px-2 py-0.5 rounded-lg border text-[11px] font-extrabold ${formatAbcBadgeClass(
                    tier.abc_class
                  )}`}
                >
                  Class {tier.abc_class}
                </span>
                <div className="text-lg font-black text-base-content tabular-nums mt-1.5">
                  {formatCurrency(tier.net_revenue, false)}
                </div>
                <div className="text-[11px] text-base-content/55 tabular-nums">
                  {formatQty(tier.product_count)} styles • {formatQty(tier.units_sold)} units
                </div>
              </div>
              <div className="text-right text-xs tabular-nums">
                <span className="text-base-content/50 block text-[10px] font-bold uppercase">Profit</span>
                <strong className="text-emerald-600 font-black">
                  {formatCurrency(tier.gross_profit, false)}
                </strong>
              </div>
            </div>
          ))}
        </div>
      )}

      <ParetoComboChart items={items} title="Product Pareto ABC Revenue Curve" />

      <div className="rounded-3xl border border-base-300/90 bg-base-100 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-base-200 flex flex-wrap items-center justify-between gap-2 bg-base-200/35">
          <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/65">
            ABC Classification Ranking ({items.length})
          </span>
          <div className="inline-flex flex-wrap items-center gap-1">
            {ABC_CLASSES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onChangeAbcClass?.(c.id)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                  abcClass === c.id
                    ? "bg-primary text-primary-content border-primary"
                    : "bg-base-100 border-base-300 text-base-content/70 hover:border-primary/40"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="p-10 text-center text-xs text-base-content/55">
            No products matched this ABC tier filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/45 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
                <tr>
                  <th className="px-4 py-3 text-left">ABC</th>
                  <th className="px-4 py-3 text-left">Style / Product</th>
                  <th className="px-4 py-3 text-left">Category / Brand</th>
                  <th className="px-4 py-3 text-right">Sold Qty</th>
                  <th className="px-4 py-3 text-right">Net Revenue</th>
                  <th className="px-4 py-3 text-right">Gross Profit</th>
                  <th className="px-4 py-3 text-right">Margin %</th>
                  <th className="px-4 py-3 text-right">Cum Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200/70">
                {items.map((item) => (
                  <tr key={item.product_id} className="hover:bg-base-200/30 transition-colors">
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[11px] font-black ${formatAbcBadgeClass(
                          item.abc_class
                        )}`}
                      >
                        {item.abc_class}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-base-content text-xs">{item.product_name}</div>
                      <div className="font-mono text-[10.5px] text-base-content/55">{item.product_code}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-base-content/70">
                      {[item.category_name, item.brand_name].filter(Boolean).join(" • ") || "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">{formatQty(item.units_sold)}</td>
                    <td className="px-4 py-3 text-right text-xs font-extrabold tabular-nums">
                      {formatCurrency(item.net_revenue, false)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-emerald-600 tabular-nums">
                      {formatCurrency(item.gross_profit, false)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      {formatPercent(item.margin_pct)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-primary tabular-nums">
                      {formatPercent(item.cumulative_share_pct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
