import { Layers, Percent, RotateCcw, Shirt } from "lucide-react";
import AnalyticsKpiCard from "../../shared/components/AnalyticsKpiCard.jsx";
import { formatQty } from "../../shared/utils/analyticsFormatters.js";

/**
 * Product catalog health & commercial efficiency KPI cards.
 */
export default function ProductKpiGrid({ kpis = {} }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      <AnalyticsKpiCard
        label="Catalog Footprint"
        value={kpis.active_products ?? 0}
        format="qty"
        tone="primary"
        icon={Shirt}
        subtitle={`${formatQty(kpis.active_variants ?? 0)} variants • ${formatQty(kpis.active_skus ?? 0)} SKUs`}
      />
      <AnalyticsKpiCard
        label="Gross Margin %"
        value={kpis.gross_margin_pct ?? 0}
        format="percent"
        tone="emerald"
        icon={Layers}
        subtitle={`${formatQty(kpis.products_sold_count ?? 0)} styles sold (${formatQty(kpis.units_sold ?? 0)} qty)`}
      />
      <AnalyticsKpiCard
        label="Avg Discount Rate"
        value={kpis.average_discount_rate_pct ?? 0}
        format="percent"
        tone="amber"
        icon={Percent}
        subtitle={`Top Cat: ${kpis.top_category || "—"}`}
      />
      <AnalyticsKpiCard
        label="Unit Return Rate"
        value={kpis.return_rate_pct ?? 0}
        format="percent"
        tone="rose"
        icon={RotateCcw}
        subtitle={`${formatQty(kpis.returned_units ?? 0)} units returned`}
      />
    </div>
  );
}
