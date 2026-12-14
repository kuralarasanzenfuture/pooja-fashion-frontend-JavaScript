import { useState, useMemo } from "react";
import { X, GitMerge, Sparkles, Save, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { useUnpaidPurchaseInvoices } from "../hooks/usePurchaseInvoices.js";
import {
  extractList,
  formatCurrency,
  formatDate,
  roundMoney,
} from "../utils/purchaseHelper.js";

export default function PaymentAllocateModal({
  isOpen = false,
  payment = null,
  saving = false,
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered || !payment) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-3xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <PaymentAllocateBody
          key={`alloc-${payment.id}-${payment.unallocated_amount}`}
          payment={payment}
          saving={saving}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function PaymentAllocateBody({ payment, saving, handleClose, onConfirm }) {
  const [allocMap, setAllocMap] = useState({});
  const [error, setError] = useState("");

  const maxUnallocated = Number(payment.unallocated_amount || 0);

  const { data: unpaidResp, isLoading } = useUnpaidPurchaseInvoices({
    limit: 50,
    supplier_id: Number(payment.supplier_id),
    ...(payment.company_id ? { company_id: Number(payment.company_id) } : {}),
  });
  const unpaidInvoices = useMemo(
    () => extractList(unpaidResp, ["purchase_invoices"]),
    [unpaidResp]
  );

  const selectedTotal = useMemo(
    () =>
      roundMoney(
        Object.values(allocMap).reduce((sum, val) => sum + (Number(val) > 0 ? Number(val) : 0), 0)
      ),
    [allocMap]
  );

  const handleAutoFill = () => {
    let rem = maxUnallocated;
    const next = {};
    for (const inv of unpaidInvoices) {
      if (rem <= 0) break;
      const due = Number(inv.balance_due || 0);
      if (due <= 0) continue;
      const take = roundMoney(Math.min(rem, due));
      next[String(inv.id)] = String(take);
      rem = roundMoney(rem - take);
    }
    setAllocMap(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const allocations = Object.entries(allocMap)
      .filter(([, amt]) => Number(amt) > 0)
      .map(([invoiceId, amt]) => ({
        purchase_invoice_id: Number(invoiceId),
        allocated_amount: roundMoney(amt),
      }));

    if (allocations.length === 0) {
      setError("Enter at least one allocation amount greater than 0.");
      return;
    }
    if (selectedTotal > maxUnallocated) {
      setError(
        `Total allocated (${formatCurrency(selectedTotal)}) exceeds unallocated balance (${formatCurrency(maxUnallocated)}).`
      );
      return;
    }

    await onConfirm?.(
      {
        purchase_payment_id: Number(payment.id),
        allocations,
      },
      handleClose
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
            <GitMerge className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              Allocate {payment.payment_number}
            </h3>
            <p className="text-xs text-base-content/60">
              {payment.supplier_name} • Available:{" "}
              <span className="font-bold text-emerald-600">{formatCurrency(maxUnallocated)}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="btn btn-ghost btn-sm btn-circle text-base-content/60"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6 overflow-y-auto space-y-4 flex-1">
        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-base-content/70">
            Allocating Now:{" "}
            <span className="text-primary">{formatCurrency(selectedTotal)}</span> /{" "}
            {formatCurrency(maxUnallocated)}
          </span>
          {unpaidInvoices.length > 0 && (
            <Button type="button" variant="outline" size="xs" icon={Sparkles} onClick={handleAutoFill}>
              Auto-Fill FIFO
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-xs text-base-content/50">
            Loading unpaid invoices...
          </div>
        ) : unpaidInvoices.length === 0 ? (
          <div className="py-10 text-center text-sm text-base-content/55 border border-dashed border-base-300 rounded-2xl">
            No pending invoices remain for {payment.supplier_name}.
          </div>
        ) : (
          <div className="rounded-2xl border border-base-300 overflow-x-auto">
            <table className="table table-sm w-full">
              <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
                <tr>
                  <th>Voucher</th>
                  <th>Vendor Bill #</th>
                  <th>Date</th>
                  <th className="text-right">Balance Due</th>
                  <th className="text-right w-40">Allocate (₹)</th>
                </tr>
              </thead>
              <tbody>
                {unpaidInvoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-base-200/50">
                    <td className="font-mono text-xs font-bold text-primary">
                      {inv.invoice_number}
                    </td>
                    <td className="text-xs">{inv.supplier_invoice_number}</td>
                    <td className="text-xs text-base-content/65">{formatDate(inv.invoice_date)}</td>
                    <td className="text-right text-xs font-black text-rose-600 tabular-nums">
                      {formatCurrency(inv.balance_due)}
                    </td>
                    <td className="text-right">
                      <input
                        type="number"
                        min="0"
                        max={Number(inv.balance_due || 0)}
                        step="0.01"
                        value={allocMap[String(inv.id)] ?? ""}
                        onChange={(e) =>
                          setAllocMap((p) => ({ ...p, [String(inv.id)]: e.target.value }))
                        }
                        placeholder="0.00"
                        className="input input-bordered input-xs w-32 rounded-lg text-left tabular-nums font-bold"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          Apply Allocations
        </Button>
      </div>
    </form>
  );
}
