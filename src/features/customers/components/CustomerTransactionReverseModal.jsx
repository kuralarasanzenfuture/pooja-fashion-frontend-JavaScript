import { useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { formatCurrency } from "../utils/customerHelper.js";

export default function CustomerTransactionReverseModal({
  isOpen = false,
  transaction = null,
  isReversing = false,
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
        <CustomerTransactionReverseBody
          key={transaction.id}
          transaction={transaction}
          isReversing={isReversing}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function CustomerTransactionReverseBody({ transaction, isReversing, handleClose, onConfirm }) {
  const [description, setDescription] = useState(
    () => `Reversal of ${transaction.transaction_no}`
  );
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));

  const isDebit = Number(transaction.debit_amount) > 0;
  const amount = isDebit ? transaction.debit_amount : transaction.credit_amount;

  return (
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-base-content">Reverse Ledger Entry</h3>
                <p className="text-xs text-base-content/60">
                  Posts an immutable offsetting counter-entry.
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

          <div className="p-3.5 rounded-2xl bg-base-200/60 border border-base-300 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-base-content/60">Original Txn:</span>
              <span className="font-mono font-bold text-base-content">
                {transaction.transaction_no}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/60">Original Effect:</span>
              <span className="font-mono font-bold">
                {isDebit ? "Debit" : "Credit"} {formatCurrency(amount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/60">Reversal Entry Will Post:</span>
              <span className="font-mono font-bold text-primary">
                {isDebit ? "Credit" : "Debit"} {formatCurrency(amount)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Reversal Date
            </label>
            <input
              type="date"
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-base-200/40 border border-base-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Reason / Narration
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-base-200/40 border border-base-300 text-sm"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={handleClose} disabled={isReversing}>
              Cancel
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={RotateCcw}
              loading={isReversing}
              onClick={() =>
                onConfirm?.({
                  description: description.trim() || undefined,
                  transaction_date: txDate || undefined,
                })
              }
            >
              Confirm Reversal
            </Button>
          </div>
        </div>
  );
}

