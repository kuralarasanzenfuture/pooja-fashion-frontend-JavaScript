import { AlertTriangle, Crown, Repeat, Users } from "lucide-react";
import AnalyticsKpiCard from "../../shared/components/AnalyticsKpiCard.jsx";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";

/**
 * Customer base, repeat loyalty rate, registered-vs-walk-in & credit utilization KPIs.
 */
export default function CustomerKpiGrid({ kpis = {} }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      <AnalyticsKpiCard
        label="Customer Directory"
        value={kpis.total_customers ?? 0}
        format="qty"
        tone="primary"
        icon={Users}
        subtitle={`${formatQty(kpis.individual_customers ?? 0)} retail • ${formatQty(
          kpis.business_customers ?? 0
        )} B2B`}
      />
      <AnalyticsKpiCard
        label="Repeat Purchase Rate"
        value={kpis.repeat_purchase_rate_pct ?? 0}
        format="percent"
        tone="emerald"
        icon={Repeat}
        subtitle={`${formatQty(kpis.repeat_customers ?? 0)} repeat / ${formatQty(
          kpis.one_time_customers ?? 0
        )} 1-time`}
      />
      <AnalyticsKpiCard
        label="Registered Buyer Share"
        value={kpis.registered_share_pct ?? 0}
        format="percent"
        tone="neutral"
        icon={Crown}
        subtitle={`Walk-in ${formatCurrency(kpis.walkin_sales_amount ?? 0, false)}`}
      />
      <AnalyticsKpiCard
        label="Receivable / Utilization"
        value={kpis.total_receivable ?? 0}
        format="currency"
        tone="rose"
        icon={AlertTriangle}
        subtitle={`${formatPercent(kpis.credit_utilization_pct ?? 0)} credit limit used`}
      />
    </div>
  );
}
