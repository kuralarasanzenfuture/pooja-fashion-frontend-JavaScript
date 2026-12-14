import { useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Clock, Phone, Loader2, ArrowUpRight } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { ROUTES } from "../../../constants/routes.js";
import { formatCurrency, formatDate } from "../utils/purchaseHelper.js";

const getOverdueClass = (days) => {
  if (days >= 30) {
    return "text-rose-700 bg-rose-500/12 border-rose-500/25 dark:text-rose-300";
  }
  return "text-amber-700 bg-amber-500/10 border-amber-500/20 dark:text-amber-300";
};

export default function OverdueInvoicesCard({
  overdueInvoices = [],
  overdueCount = 0,
  overdueAmount = 0,
  pendingCount = 0,
  pendingAmount = 0,
  loading = false,
  onPayInvoice,
}) {
  const navigate = useNavigate();

  return (
    <div className="bg-base-100 rounded-xl border border-base-300/80 overflow-hidden flex flex-col h-full">
      <div className="px-5 py-4 border-b border-base-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {overdueCount > 0 ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-base-content">
                Overdue &amp; pending bills
              </h3>
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
            </div>
            <p className="text-xs text-base-content/55 tabular-nums mt-0.5">
              <span className={overdueCount > 0 ? "text-rose-600 font-medium" : ""}>
                {overdueCount} overdue ({formatCurrency(overdueAmount, false)})
              </span>{" "}
              · {pendingCount} pending ({formatCurrency(pendingAmount, false)})
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(ROUTES.PURCHASE_INVOICES)}
          className="text-xs font-medium text-primary hover:underline flex items-center gap-1 cursor-pointer"
        >
          View all <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {overdueInvoices.length === 0 ? (
        <div className="p-8 flex-1 flex flex-col items-center justify-center text-center gap-1.5">
          <CheckCircle2 className="w-7 h-7 text-emerald-500" />
          <p className="text-xs font-semibold text-base-content">No overdue invoices</p>
          <p className="text-xs text-base-content/50 max-w-xs">
            {pendingCount > 0
              ? `${pendingCount} open bill(s) are currently within credit terms (${formatCurrency(
                  pendingAmount,
                  false
                )}).`
              : "All posted supplier invoices are settled."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-base-200/75 overflow-y-auto max-h-80 flex-1">
          {overdueInvoices.map((inv) => (
            <div
              key={inv.id}
              className="px-5 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-base-200/35 transition-colors"
            >
              <div
                onClick={() => navigate(`/purchases/invoices/${inv.id}`)}
                className="min-w-0 flex-1 cursor-pointer"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-medium text-base-content/80">
                    {inv.invoice_number}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md border tabular-nums ${getOverdueClass(
                      inv.days_overdue
                    )}`}
                  >
                    <Clock className="w-3 h-3" />
                    {inv.days_overdue}d overdue
                  </span>
                </div>
                <p className="text-xs font-medium text-base-content mt-1 truncate">
                  {inv.supplier_name} · Bill {inv.supplier_invoice_number}
                </p>
                <p className="text-[11px] text-base-content/50 flex flex-wrap items-center gap-2 mt-0.5">
                  <span>Due {formatDate(inv.due_date)}</span>
                  {inv.supplier_phone && (
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      · <Phone className="w-2.5 h-2.5" /> {inv.supplier_phone}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right tabular-nums">
                  <div className="text-sm font-semibold text-rose-600">
                    {formatCurrency(inv.balance_due)}
                  </div>
                  <div className="text-[11px] text-base-content/45">
                    of {formatCurrency(inv.grand_total, false)}
                  </div>
                </div>
                {onPayInvoice && (
                  <Button variant="outline" size="xs" onClick={() => onPayInvoice(inv)}>
                    Pay
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
