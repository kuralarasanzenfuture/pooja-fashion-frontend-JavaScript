import { useState } from "react";
import { RotateCcw, X, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { formatCurrency } from "../utils/supplierHelper.js";

export default function SupplierTransactionReverseModal({
  isOpen = false,
  transaction = null,
  reversing = false,
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(transaction),
    onClose
  );

  if (!isRendered || !transaction) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-md bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
      >
        <ReverseBody
          key={transaction.id}
          transaction={transaction}
          reversing={reversing}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function ReverseBody({ transaction, reversing, handleClose, onConfirm }) {
  const [reason, setReason] = useState("");
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please enter a reversal reason for audit compliance.");
      return;
    }
    onConfirm?.({
      description: reason.trim(),
      transaction_date: txDate || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">Reverse Ledger Entry</h3>
            <p className="text-xs text-base-content/60 font-mono">
              {transaction.transaction_no} •{" "}
              {formatCurrency(
                Number(transaction.credit_amount || transaction.debit_amount || 0)
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <p className="text-xs text-base-content/70 leading-relaxed">
        Posted supplier ledger entries are immutable. Submitting this creates an offsetting
        reversal adjustment entry to neutralize the payable balance cleanly.
      </p>

      <div>
        <label className="block text-xs font-bold text-base-content/75 mb-1">Reversal Date</label>
        <input
          type="date"
          value={txDate}
          onChange={(e) => setTxDate(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-base-content/75 mb-1">
          Reversal Reason <span className="text-rose-500">*</span>
        </label>
        <textarea
          rows={2}
          placeholder="e.g. Incorrect purchase bill amount posted / duplicate UTR..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" size="sm" onClick={handleClose} disabled={reversing}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="clip-six"
          size="sm"
          icon={RotateCcw}
          loading={reversing}
        >
          Confirm Reversal
        </Button>
      </div>
    </form>
  );
}

