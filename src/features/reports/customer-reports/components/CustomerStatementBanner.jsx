import { UserCheck } from "lucide-react";
import { formatCurrency } from "../../shared/utils/reportFormatters.js";

/**
 * Customer profile and closing receivable balance banner for /reports/customers/statements.
 */
export default function CustomerStatementBanner({ customer, summary = {} }) {
  if (!customer) return null;

  return (
    <div className="rounded-3xl border border-primary/25 bg-primary/5 p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-primary text-primary-content flex items-center justify-center shrink-0">
          <UserCheck className="w-5 h-5" />
        </div>
        <div>
          <div className="text-sm font-black text-base-content">{customer.display_name}</div>
          <div className="text-xs text-base-content/65 font-mono">
            {customer.customer_code}
            {customer.phone ? ` • ${customer.phone}` : ""}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-5 text-xs tabular-nums">
        <div>
          <span className="text-base-content/55 block">Credit Limit</span>
          <strong className="text-base-content">
            {formatCurrency(customer.credit_limit ?? 0, false)}
          </strong>
        </div>
        <div>
          <span className="text-base-content/55 block">Closing Balance</span>
          <strong className="text-base font-black text-primary">
            {formatCurrency(summary?.closing_balance ?? 0, false)}
          </strong>
        </div>
      </div>
    </div>
  );
}
