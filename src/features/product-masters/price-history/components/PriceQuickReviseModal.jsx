import React, { useState, useEffect } from "react";
import { X, DollarSign, Check, AlertCircle } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { useProductPriceRecord, useReviseProductPrice } from "../hooks/usePriceHistory.js";
import { toast } from "../../../../common/components/toast/index.js";
import {
  formatCurrency,
  getPriceHistoryErrorMessage,
} from "../utils/priceHistoryHelper.js";

/**
 * PriceQuickReviseModal Component
 * Allows authorized admins to update the linked product_prices row and automatically log a new audit entry.
 */
export default function PriceQuickReviseModal({
  isOpen = false,
  entry = null,
  onClose,
  onRevised,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const priceId = entry?.product_price_id || null;
  const { data: priceResp, isLoading } = useProductPriceRecord(priceId, {
    enabled: Boolean(isOpen && priceId),
  });
  const reviseMutation = useReviseProductPrice();

  const livePrice = priceResp?.data || priceResp || null;

  const [form, setForm] = useState({
    mrp: "",
    selling_price: "",
    min_selling_price: "",
    cost_price: "",
    purchase_price: "",
    reason: "",
  });
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg("");
    if (livePrice) {
      setForm({
        mrp: livePrice.mrp ?? "",
        selling_price: livePrice.selling_price ?? "",
        min_selling_price: livePrice.min_selling_price ?? "",
        cost_price: livePrice.cost_price ?? "",
        purchase_price: livePrice.purchase_price ?? "",
        reason: "",
      });
    } else if (entry) {
      setForm({
        mrp: entry.new_mrp ?? "",
        selling_price: entry.new_selling_price ?? "",
        min_selling_price: "",
        cost_price: entry.new_cost_price ?? "",
        purchase_price: entry.new_purchase_price ?? "",
        reason: "",
      });
    }
  }, [isOpen, livePrice, entry]);

  const toNullableNum = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!priceId) return;
    setErrorMsg("");

    const mrp = toNullableNum(form.mrp);
    const selling = toNullableNum(form.selling_price);
    const minSelling = toNullableNum(form.min_selling_price);
    const cost = toNullableNum(form.cost_price);
    const purchase = toNullableNum(form.purchase_price);

    if (mrp !== null && selling !== null && selling > mrp) {
      setErrorMsg("Selling price cannot exceed MRP.");
      return;
    }
    if (selling !== null && minSelling !== null && minSelling > selling) {
      setErrorMsg("Minimum selling price floor cannot exceed selling price.");
      return;
    }

    try {
      await reviseMutation.mutateAsync({
        id: priceId,
        mrp,
        selling_price: selling,
        min_selling_price: minSelling,
        cost_price: cost,
        purchase_price: purchase,
        reason: form.reason.trim() || "Price revision from Price History ledger",
      });
      toast.success("Price updated and new audit history entry recorded.");
      handleClose();
      onRevised?.();
    } catch (err) {
      const msg = getPriceHistoryErrorMessage(err, "Failed to update product price");
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  if (!isRendered || !entry) return null;

  return (
    <div
      className={backdropClasses}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-lg rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-base-200/50 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-base-content truncate">
                Revise Price Record #{priceId}
              </h3>
              <p className="text-[11px] text-base-content/60 truncate">
                {entry.product_name} · {entry.variant_name} ({entry.price_type})
              </p>
            </div>
          </div>

          <div className="tooltip tooltip-left" data-tip="Close">
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {isLoading ? (
            <div className="h-32 rounded-2xl bg-base-200/60 animate-pulse" />
          ) : (
            <>
              {livePrice && (
                <div className="p-3 rounded-xl bg-base-200/50 border border-base-200 text-[11px] font-mono text-base-content/75">
                  Current Active Values: Sell {formatCurrency(livePrice.selling_price)} · MRP{" "}
                  {formatCurrency(livePrice.mrp)} · Cost {formatCurrency(livePrice.cost_price)}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-base-content/75 block mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.selling_price}
                    onChange={(e) => setForm((p) => ({ ...p, selling_price: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-base-200/50 border border-base-300 font-mono text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-base-content/75 block mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.mrp}
                    onChange={(e) => setForm((p) => ({ ...p, mrp: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-base-200/50 border border-base-300 font-mono text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-base-content/75 block mb-1">
                    Cost Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.cost_price}
                    onChange={(e) => setForm((p) => ({ ...p, cost_price: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-base-200/50 border border-base-300 font-mono text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-base-content/75 block mb-1">
                    Purchase Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.purchase_price}
                    onChange={(e) => setForm((p) => ({ ...p, purchase_price: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-base-200/50 border border-base-300 font-mono text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-base-content/75 block mb-1">
                    Min Selling Floor (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.min_selling_price}
                    onChange={(e) => setForm((p) => ({ ...p, min_selling_price: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-base-200/50 border border-base-300 font-mono text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-base-content/75 block mb-1">
                    Audit Reason
                  </label>
                  <input
                    type="text"
                    maxLength={255}
                    placeholder="e.g. Festive Season Markdown, Supplier Silk Rate Change..."
                    value={form.reason}
                    onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-base-200/50 border border-base-300 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={reviseMutation.isPending}
              disabled={isLoading}
              icon={Check}
            >
              Save Price & Log Audit
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
