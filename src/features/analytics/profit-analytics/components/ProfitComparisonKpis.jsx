import { Percent, Scale, TrendingDown, TrendingUp } from "lucide-react";
import AnalyticsKpiCard from "../../shared/components/AnalyticsKpiCard.jsx";
import { formatCurrency, formatPercent } from "../../shared/utils/analyticsFormatters.js";

/**
 * Profit & margin comparison cards (Net Ex-GST Revenue, COGS, Gross Profit, Net Profit).
 */
export default function ProfitComparisonKpis({ kpis = {} }) {
  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <AnalyticsKpiCard
          label="Net Sales (Ex-GST)"
          comparison={kpis.net_sales_revenue}
          format="currency"
          tone="primary"
          icon={TrendingUp}
        />
        <AnalyticsKpiCard
          label="Return-Adjusted COGS"
          comparison={kpis.net_cogs}
          format="currency"
          invertGrowthTone
          icon={TrendingDown}
        />
        <AnalyticsKpiCard
          label="Gross Profit"
          comparison={kpis.gross_profit}
          format="currency"
          tone="emerald"
          icon={Scale}
        />
        <AnalyticsKpiCard
          label="Net Profit"
          comparison={kpis.net_profit}
          format="currency"
          tone={Number(kpis.net_profit?.current || 0) >= 0 ? "emerald" : "rose"}
          icon={Percent}
        />
      </div>

      <div className="rounded-2xl border border-base-300/80 bg-base-100 px-4 py-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs tabular-nums">
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Gross Margin %</span>
          <strong className="text-emerald-600 font-black">{formatPercent(kpis.gross_margin_pct)}</strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Net Margin %</span>
          <strong className="text-primary font-black">{formatPercent(kpis.net_margin_pct)}</strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Avg Markup %</span>
          <strong className="text-base-content font-black">{formatPercent(kpis.markup_pct)}</strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Discounts Given</span>
          <strong className="text-amber-600 font-black">
            {formatCurrency(kpis.discounts_given ?? 0, false)}
          </strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Discount Erosion</span>
          <strong className="text-rose-600 font-black">
            {formatPercent(kpis.discount_erosion_pct)}
          </strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Period Purchases</span>
          <strong className="text-base-content font-black">
            {formatCurrency(kpis.purchases_taxable_in_period ?? 0, false)}
          </strong>
        </div>
      </div>
    </div>
  );
}
