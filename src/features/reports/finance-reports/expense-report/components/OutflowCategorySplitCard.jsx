import { ArrowUpRight } from "lucide-react";
import { formatCurrency } from "../../../shared/utils/reportFormatters.js";

/**
 * Expense category split cards comparing procurement disbursements, freight charges & payroll.
 */
export default function OutflowCategorySplitCard({ summary = {} }) {
  const buckets = [
    { label: "Procurement Cost", value: Number(summary?.net_purchases_cost || 0), tone: "text-primary" },
    { label: "Freight & Charges", value: Number(summary?.purchase_freight_and_charges || 0), tone: "text-base-content" },
    { label: "Vendor Payouts", value: Number(summary?.supplier_payments_disbursed || 0), tone: "text-rose-600" },
    { label: "Active Staff Payroll", value: Number(summary?.active_monthly_payroll_net || 0), tone: "text-amber-600" },
  ];

  if (buckets.every((b) => b.value === 0)) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
        <ArrowUpRight className="w-4 h-4 text-rose-500" />
        <span>Operating &amp; Procurement Outflow Drivers</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {buckets.map((b) => (
          <div key={b.label} className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 text-xs">
            <div className="text-base-content/60 font-semibold">{b.label}</div>
            <div className={`text-base font-black tabular-nums mt-1 ${b.tone}`}>
              {formatCurrency(b.value, false)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
