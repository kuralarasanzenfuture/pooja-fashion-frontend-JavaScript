import { AlertTriangle, Boxes, Clock, RefreshCw } from "lucide-react";
import AnalyticsKpiCard from "../../shared/components/AnalyticsKpiCard.jsx";
import { formatCurrency, formatQty } from "../../shared/utils/analyticsFormatters.js";

/**
 * Inventory valuation, annualized turnover rate, dead capital & alert variant KPIs.
 */
export default function InventoryKpiGrid({ kpis = {} }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      <AnalyticsKpiCard
        label="Stock Cost Value"
        value={kpis.stock_cost_value ?? 0}
        format="currency"
        tone="primary"
        icon={Boxes}
        subtitle={`Retail MRP ${formatCurrency(kpis.stock_retail_value ?? 0, false)}`}
      />
      <AnalyticsKpiCard
        label="Annualized Turnover"
        value={`${kpis.annualized_turnover_ratio ?? 0}x`}
        format="text"
        tone="emerald"
        icon={RefreshCw}
        subtitle={
          kpis.days_of_inventory_on_hand !== null && kpis.days_of_inventory_on_hand !== undefined
            ? `~${kpis.days_of_inventory_on_hand} days on hand`
            : `${formatQty(kpis.period_units_sold ?? 0)} units sold`
        }
      />
      <AnalyticsKpiCard
        label="Dead Stock Capital"
        value={kpis.dead_stock_value ?? 0}
        format="currency"
        tone="rose"
        icon={Clock}
        subtitle={`${formatQty(kpis.dead_variant_count ?? 0)} dormant variants`}
      />
      <AnalyticsKpiCard
        label="Stockout / Low Alerts"
        value={(kpis.out_of_stock_variants ?? 0) + (kpis.low_stock_variants ?? 0)}
        format="qty"
        tone="amber"
        icon={AlertTriangle}
        subtitle={`${formatQty(kpis.out_of_stock_variants ?? 0)} OOS • ${formatQty(kpis.low_stock_variants ?? 0)} low`}
      />
    </div>
  );
}
