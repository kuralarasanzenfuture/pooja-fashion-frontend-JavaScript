import { useState, useMemo } from "react";
import { X, Wallet, Plus, Trash2, Save, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { StockNumberInput, StockTextInput } from "../../stock/components/StockFormInput.jsx";
import PaymentModeSelector from "./PaymentModeSelector.jsx";
import { useAllPaymentMethods } from "../hooks/usePaymentMethods.js";
import { POS_CODE_BADGE_CLASS, extractList, formatCurrency } from "../utils/posHelper.js";

let splitUid = 1;

export default function SalePaymentModal({
  isOpen = false,
  sale = null,
  activeSessionId = "",
  saving = false,
  onClose,
  onSubmit,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );
  if (!isRendered || !sale?.id) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <SalePaymentBody
          key={`pay-sale-${sale.id}-${sale.due_amount || 0}`}
          sale={sale}
          activeSessionId={activeSessionId}
          saving={saving}
          handleClose={handleClose}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

function SalePaymentBody({ sale, activeSessionId, saving, handleClose, onSubmit }) {
  const { data: pmResp } = useAllPaymentMethods({
    is_active: true,
    ...(sale.company_id ? { company_id: Number(sale.company_id) } : {}),
  });
  const methods = useMemo(
    () =>
      extractList(pmResp, ["payment_methods"]).filter(
        (m) => m.method_type !== "customer_credit"
      ),
    [pmResp]
  );

  const [lines, setLines] = useState([
    {
      key: "split-0",
      payment_method_id: "",
      amount: String(Number(sale.due_amount || sale.grand_total || 0)),
      reference_number: "",
      notes: "",
    },
  ]);
  const [error, setError] = useState("");

  const totalPaying = useMemo(
    () => lines.reduce((sum, l) => sum + Math.max(0, Number(l.amount || 0)), 0),
    [lines]
  );
  const dueRemaining = Math.max(0, Number((Number(sale.due_amount || 0) - totalPaying).toFixed(2)));

  const handleAddLine = () => {
    const id = `split-${splitUid++}`;
    setLines((prev) => [
      ...prev,
      {
        key: id,
        payment_method_id: "",
        amount: dueRemaining > 0 ? String(dueRemaining) : "0",
        reference_number: "",
        notes: "",
      },
    ]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const validPayments = [];
    for (let i = 0; i < lines.length; i += 1) {
      const l = lines[i];
      const chosenObj =
        methods.find((m) => String(m.id) === String(l.payment_method_id)) || methods[0];
      const amt = Number(l.amount || 0);
      if (!chosenObj) {
        setError("Configure or select a Payment Method before collecting.");
        return;
      }
      if (!(amt > 0)) {
        setError(`Split line #${i + 1}: Amount must be greater than 0.`);
        return;
      }
      if (chosenObj.requires_reference && !l.reference_number.trim()) {
        setError(`${chosenObj.method_name} requires a transaction reference / UTR.`);
        return;
      }
      validPayments.push({
        payment_method_id: Number(chosenObj.id),
        amount: amt,
        ...(l.reference_number.trim() ? { reference_number: l.reference_number.trim() } : {}),
        ...(l.notes.trim() ? { notes: l.notes.trim() } : {}),
      });
    }

    await onSubmit?.(
      {
        id: sale.id,
        data: {
          ...(activeSessionId ? { pos_session_id: Number(activeSessionId) } : {}),
          payments: validPayments,
        },
      },
      handleClose
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-emerald-600/15 text-emerald-600 border border-emerald-500/20">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-base-content">Collect Due Payment</h3>
              <span className={POS_CODE_BADGE_CLASS}>{sale.sale_number}</span>
            </div>
            <p className="text-xs text-base-content/60">
              {sale.customer_name_snapshot || "Customer"} • Balance Due:{" "}
              <span className="font-bold text-rose-600">{formatCurrency(sale.due_amount)}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-2 rounded-xl hover:bg-base-200 text-base-content/60"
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
          <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/60">
            Tender Splits
          </span>
          <Button type="button" variant="outline" size="xs" icon={Plus} onClick={handleAddLine}>
            Add Split
          </Button>
        </div>

        <div className="space-y-3">
          {lines.map((line, idx) => {
            const activeId = line.payment_method_id || (methods[0]?.id ? String(methods[0].id) : "");
            const chosenMethod = methods.find((m) => String(m.id) === String(activeId)) || methods[0] || null;
            return (
              <div
                key={line.key}
                className="p-4 rounded-2xl border border-base-300 bg-base-200/30 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <PaymentModeSelector
                      label={lines.length > 1 ? `Payment Mode #${idx + 1}` : "Payment Mode"}
                      methods={methods}
                      selectedId={activeId}
                      compact
                      onSelect={(m) =>
                        setLines((p) =>
                          p.map((r, i) => (i === idx ? { ...r, payment_method_id: String(m.id) } : r))
                        )
                      }
                    />
                  </div>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLines((p) => p.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <StockNumberInput
                    label={`${chosenMethod?.method_type === "cash" ? "Cash" : chosenMethod?.method_name || "Tender"} amount`}
                    required
                    prefix="₹"
                    min={0.01}
                    step="0.01"
                    tone="emerald"
                    size="sm"
                    value={line.amount}
                    onChange={(val) =>
                      setLines((p) => p.map((r, i) => (i === idx ? { ...r, amount: val } : r)))
                    }
                  />
                  {chosenMethod?.requires_reference && (
                    <StockTextInput
                      label="Ref / UTR #"
                      required
                      size="sm"
                      value={line.reference_number}
                      onChange={(val) =>
                        setLines((p) =>
                          p.map((r, i) => (i === idx ? { ...r, reference_number: val } : r))
                        )
                      }
                      placeholder="Transaction reference..."
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between text-xs font-bold">
          <span>Collecting Total: {formatCurrency(totalPaying)}</span>
          <span className={dueRemaining === 0 ? "text-emerald-600" : "text-amber-600"}>
            Remaining Due: {formatCurrency(dueRemaining)}
          </span>
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          Record Payment
        </Button>
      </div>
    </form>
  );
}
