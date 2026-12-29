import { AlertCircle, TrendingUp } from "lucide-react";
import GroupedComparisonBarChart from "../../shared/components/charts/GroupedComparisonBarChart.jsx";
import InteractiveDonutChart from "../../shared/components/charts/InteractiveDonutChart.jsx";
import { formatCurrency, formatPercent } from "../../shared/utils/analyticsFormatters.js";

/**
 * Dimensional profitability explorer: Category Net Revenue vs Profit bars, Branch profit donut,
 * plus Top Profitable Styles vs Lowest-Margin Alert comparison.
 */
export default function ProfitMarginQuadrantPanel({
  categoryProfitability = [],
  brandProfitability = [],
  branchProfitability = [],
  topProfitProducts = [],
  lowestMarginProducts = [],
}) {
  return (
    <div className="space-y-4">
      <GroupedComparisonBarChart
        title="Category Profitability Comparison"
        subtitle="Net taxable revenue compared with earned gross profit by garment category"
        data={categoryProfitability}
        labelKey="category_name"
        seriesA={{ key: "net_revenue", label: "Net Revenue", color: "var(--color-primary, #4f46e5)" }}
        seriesB={{ key: "gross_profit", label: "Gross Profit", color: "#10b981" }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InteractiveDonutChart
          title="Branch Profit Contribution"
          subtitle="Gross profit earned across store locations"
          segments={branchProfitability}
          labelKey="branch_name"
          valueKey="gross_profit"
          countKey="invoice_count"
          centerLabel="Gross Profit"
        />

        <InteractiveDonutChart
          title="Brand Profit Share"
          subtitle="Top brands ranked by gross margin rupees"
          segments={brandProfitability}
          labelKey="brand_name"
          valueKey="gross_profit"
          centerLabel="Brand Profit"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Margin Winners */}
        <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-600">
            <TrendingUp className="w-4 h-4" />
            <span>Top Profit-Contributing Styles</span>
          </div>
          {topProfitProducts.length === 0 ? (
            <p className="text-xs text-base-content/50 py-6 text-center">No profit leaders yet.</p>
          ) : (
            <div className="space-y-2">
              {topProfitProducts.slice(0, 6).map((p) => (
                <div
                  key={p.product_id}
                  className="rounded-2xl border border-base-300 bg-base-200/30 p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-base-content truncate">{p.product_name}</div>
                    <div className="text-[11px] text-base-content/55 font-mono">
                      {p.product_code} • Markup {formatPercent(p.markup_pct)}
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="font-black text-emerald-600">
                      {formatCurrency(p.gross_profit, false)}
                    </div>
                    <div className="text-[10.5px] font-bold text-base-content/60">
                      {formatPercent(p.margin_pct)} margin
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Lowest Margin Alerts */}
        <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-600">
            <AlertCircle className="w-4 h-4" />
            <span>Lowest-Margin Watchlist SKUs</span>
          </div>
          {lowestMarginProducts.length === 0 ? (
            <p className="text-xs text-base-content/50 py-6 text-center">No low-margin styles flagged.</p>
          ) : (
            <div className="space-y-2">
              {lowestMarginProducts.slice(0, 6).map((p) => (
                <div
                  key={p.product_id}
                  className="rounded-2xl border border-base-300 bg-rose-500/4 p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-base-content truncate">{p.product_name}</div>
                    <div className="text-[11px] text-base-content/55 font-mono">
                      {p.product_code} • Rev {formatCurrency(p.net_revenue, false)}
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="font-black text-rose-600">{formatPercent(p.margin_pct)}</div>
                    <div className="text-[10.5px] text-base-content/60">
                      Profit {formatCurrency(p.gross_profit, false)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
