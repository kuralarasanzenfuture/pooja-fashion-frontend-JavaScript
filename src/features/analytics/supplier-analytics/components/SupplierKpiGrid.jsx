import { CheckCircle2, Clock, ShoppingBag, Truck } from "lucide-react";
import AnalyticsKpiCard from "../../shared/components/AnalyticsKpiCard.jsx";
import { formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";

/**
 * Procurement volume, quality acceptance, lead time & total AP payable KPIs.
 */
export default function SupplierKpiGrid({ kpis = {} }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      <AnalyticsKpiCard
        label="Net Purchases"
        value={kpis.net_purchases ?? 0}
        format="currency"
        tone="primary"
        icon={ShoppingBag}
        subtitle={`${formatQty(kpis.invoice_count ?? 0)} bills • ${formatQty(kpis.po_count ?? 0)} POs`}
      />
      <AnalyticsKpiCard
        label="GRN Acceptance Rate"
        value={kpis.acceptance_rate_pct ?? 100}
        format="percent"
        tone="emerald"
        icon={CheckCircle2}
        subtitle={`${formatQty(kpis.grn_count ?? 0)} GRNs • ${formatPercent(
          kpis.rejection_rate_pct ?? 0
        )} rejected`}
      />
      <AnalyticsKpiCard
        label="Avg Delivery Lead Time"
        value={
          kpis.avg_lead_time_days !== null && kpis.avg_lead_time_days !== undefined
            ? `${kpis.avg_lead_time_days} days`
            : "—"
        }
        format="text"
        tone="neutral"
        icon={Clock}
        subtitle={`${formatPercent(kpis.on_time_delivery_rate_pct ?? 100)} on-time delivery`}
      />
      <AnalyticsKpiCard
        label="Accounts Payable (Due)"
        value={kpis.total_payable ?? 0}
        format="currency"
        tone="rose"
        icon={Truck}
        subtitle={`${formatQty(kpis.active_buying_suppliers ?? 0)} active vendors`}
      />
    </div>
  );
}
