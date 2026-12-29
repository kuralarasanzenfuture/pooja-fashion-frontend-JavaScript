import { Receipt, RotateCcw, ShoppingBag, TrendingUp } from "lucide-react";
import AnalyticsKpiCard from "../../shared/components/AnalyticsKpiCard.jsx";
import { formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";

/**
 * Period-over-period sales comparison KPI grid plus billing efficiency ribbon.
 */
export default function SalesComparisonKpis({ kpis = {} }) {
  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <AnalyticsKpiCard
          label="Net Sales"
          comparison={kpis.net_sales}
          format="currency"
          tone="primary"
          icon={TrendingUp}
        />
        <AnalyticsKpiCard
          label="Gross Billing"
          comparison={kpis.gross_sales}
          format="currency"
          icon={Receipt}
        />
        <AnalyticsKpiCard
          label="Avg Order Value"
          comparison={kpis.average_order_value}
          format="currency"
          tone="emerald"
          icon={ShoppingBag}
        />
        <AnalyticsKpiCard
          label="Returns Value"
          comparison={kpis.returns_amount}
          format="currency"
          tone="rose"
          invertGrowthTone
          icon={RotateCcw}
        />
      </div>

      <div className="rounded-2xl border border-base-300/80 bg-base-100 px-4 py-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs tabular-nums">
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Bills (POS / Inv)</span>
          <strong className="text-base-content font-black">
            {formatQty(kpis.pos_invoices ?? 0)} / {formatQty(kpis.tax_invoices ?? 0)}
          </strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Units Sold</span>
          <strong className="text-base-content font-black">{formatQty(kpis.units_sold?.current ?? 0)}</strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Items / Bill</span>
          <strong className="text-base-content font-black">{kpis.items_per_bill ?? 0}</strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Discount Rate</span>
          <strong className="text-amber-600 font-black">{formatPercent(kpis.discount_rate_pct)}</strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Return Rate</span>
          <strong className="text-rose-600 font-black">{formatPercent(kpis.return_rate_pct)}</strong>
        </div>
        <div>
          <span className="text-base-content/55 block text-[10.5px] font-bold uppercase">Collection Rate</span>
          <strong className="text-emerald-600 font-black">{formatPercent(kpis.collection_rate_pct)}</strong>
        </div>
      </div>
    </div>
  );
}
