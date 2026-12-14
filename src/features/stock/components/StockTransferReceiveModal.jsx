import { useState } from "react";
import { X, PackageCheck, Save, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";

export default function StockTransferReceiveModal({
  isOpen = false,
  transfer = null,
  saving = false,
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(transfer),
    onClose
  );

  if (!isRendered || !transfer) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[88vh] ${cardClasses}`}
      >
        <ReceiveBody
          key={`recv-${transfer.id}`}
          transfer={transfer}
          saving={saving}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function ReceiveBody({ transfer, saving, handleClose, onConfirm }) {
  const pendingItems = (transfer.items || []).filter(
    (it) => Number(it.pending_quantity ?? it.transfer_quantity - (it.received_quantity || 0)) > 0
  );
  const [qtyMap, setQtyMap] = useState(() => {
    const m = {};
    pendingItems.forEach((it) => {
      const rem = Number(it.pending_quantity ?? it.transfer_quantity - (it.received_quantity || 0));
      m[String(it.id)] = String(rem);
    });
    return m;
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const items = [];
    for (const it of pendingItems) {
      const q = Number(qtyMap[String(it.id)] || 0);
      const maxRem = Number(
        it.pending_quantity ?? it.transfer_quantity - (it.received_quantity || 0)
      );
      if (q < 0 || q > maxRem) {
        setError(`Receive qty for ${it.product_name || "item"} cannot exceed ${maxRem}.`);
        return;
      }
      if (q > 0) {
        items.push({ item_id: Number(it.id), receive_quantity: q });
      }
    }
    if (items.length === 0) {
      setError("Enter at least one positive quantity to receive.");
      return;
    }
    await onConfirm?.({ id: transfer.id, data: { items } }, handleClose);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              Receive Transfer {transfer.transfer_number}
            </h3>
            <p className="text-xs text-base-content/60">
              {transfer.from_location_name} &rarr; {transfer.to_location_name}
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

        <div className="rounded-2xl border border-base-300 overflow-hidden">
          <table className="table table-sm w-full">
            <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
              <tr>
                <th>Item / SKU</th>
                <th className="text-right">Shipped</th>
                <th className="text-right">Already Recv</th>
                <th className="text-right w-36">Receive Now</th>
              </tr>
            </thead>
            <tbody>
              {pendingItems.map((it) => {
                const maxRem = Number(
                  it.pending_quantity ?? it.transfer_quantity - (it.received_quantity || 0)
                );
                return (
                  <tr key={it.id} className="border-b border-base-200/50">
                    <td>
                      <div className="font-bold text-xs">{it.product_name}</div>
                      <div className="text-[11px] font-mono text-base-content/55">
                        {it.variant_name || it.variant_code}
                      </div>
                    </td>
                    <td className="text-right text-xs font-semibold tabular-nums">
                      {it.transfer_quantity}
                    </td>
                    <td className="text-right text-xs text-base-content/60 tabular-nums">
                      {it.received_quantity || 0}
                    </td>
                    <td className="text-right">
                      <input
                        type="number"
                        min="0"
                        max={maxRem}
                        step="any"
                        value={qtyMap[String(it.id)] ?? ""}
                        onChange={(e) =>
                          setQtyMap((p) => ({ ...p, [String(it.id)]: e.target.value }))
                        }
                        className="input input-bordered input-xs w-28 rounded-lg text-left tabular-nums font-bold"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          Confirm Receive to Stock
        </Button>
      </div>
    </form>
  );
}
