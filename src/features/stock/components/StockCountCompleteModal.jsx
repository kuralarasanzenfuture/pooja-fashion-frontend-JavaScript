import { useState, useMemo } from "react";
import { X, CheckSquare, Save, AlertCircle, Sparkles, Loader2 } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { useStockCount } from "../hooks/useStockCounts.js";
import StockStatusBadge from "./StockStatusBadge.jsx";
import { extractEntity, formatQty, formatDate, STOCK_CODE_BADGE_CLASS } from "../utils/stockHelper.js";

export default function StockCountCompleteModal({
  isOpen = false,
  countId = null,
  initialCount = null,
  saving = false,
  onClose,
  onSubmit,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  const targetId = countId || initialCount?.id;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-5xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <StockCountCompleteBody
          key={`complete-cnt-${targetId || "none"}`}
          targetId={targetId}
          initialCount={initialCount}
          saving={saving}
          handleClose={handleClose}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

function StockCountCompleteBody({
  targetId,
  initialCount,
  saving,
  handleClose,
  onSubmit,
}) {
  const { data: res, isLoading } = useStockCount(targetId, { enabled: Boolean(targetId) });
  const countDoc = useMemo(
    () => extractEntity(res) || initialCount || {},
    [res, initialCount]
  );
  const items = useMemo(() => (Array.isArray(countDoc?.items) ? countDoc.items : []), [countDoc]);

  // Lazy per-item edits so async query hydration requires zero setState inside useEffect
  const [edits, setEdits] = useState({});
  const [error, setError] = useState("");

  const getCountedValue = (item) => {
    const edited = edits[item.id]?.counted_quantity;
    if (edited !== undefined) return edited;
    if (item.counted_quantity !== null && item.counted_quantity !== undefined) {
      return String(item.counted_quantity);
    }
    return String(item.system_quantity ?? 0);
  };

  const getRemarksValue = (item) => {
    const edited = edits[item.id]?.remarks;
    if (edited !== undefined) return edited;
    return item.remarks || "";
  };

  const setItemField = (itemId, field, value) => {
    setEdits((prev) => ({
      ...prev,
      [itemId]: {
        ...(prev[itemId] || {}),
        [field]: value,
      },
    }));
  };

  const fillMatchSystemQty = () => {
    const next = {};
    for (const item of items) {
      next[item.id] = {
        ...(edits[item.id] || {}),
        counted_quantity: String(item.system_quantity ?? 0),
      };
    }
    setEdits(next);
  };

  const summary = useMemo(() => {
    let sysTotal = 0;
    let cntTotal = 0;
    let discrepancyRows = 0;
    for (const item of items) {
      const sys = Number(item.system_quantity ?? 0);
      const cnt = Number(
        edits[item.id]?.counted_quantity ?? item.counted_quantity ?? item.system_quantity ?? 0
      );
      sysTotal += sys;
      cntTotal += Number.isNaN(cnt) ? 0 : cnt;
      if (!Number.isNaN(cnt) && Math.abs(cnt - sys) > 0.0001) {
        discrepancyRows += 1;
      }
    }
    return {
      skuCount: items.length,
      sysTotal,
      cntTotal,
      variance: cntTotal - sysTotal,
      discrepancyRows,
    };
  }, [items, edits]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (items.length === 0) {
      setError("No line items found on this stock count sheet.");
      return;
    }

    const payloadItems = [];
    for (const item of items) {
      const rawQty = getCountedValue(item);
      const parsed = Number(rawQty);
      if (rawQty === "" || Number.isNaN(parsed) || parsed < 0) {
        setError(
          `Invalid counted quantity for ${item.product_name || "SKU"} (${item.variant_name || item.variant_code || item.variant_id}).`
        );
        return;
      }
      const rem = getRemarksValue(item).trim();
      payloadItems.push({
        item_id: Number(item.id),
        variant_id: Number(item.variant_id),
        counted_quantity: parsed,
        ...(rem ? { remarks: rem } : {}),
      });
    }

    onSubmit?.(
      {
        id: countDoc.id,
        data: { items: payloadItems },
      },
      handleClose
    );
  };

  return (
    <>
      <div className="px-6 py-4 bg-gradient-to-r from-violet-600/10 via-indigo-500/5 to-transparent border-b border-base-300 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-violet-600/15 text-violet-600 dark:text-violet-300 flex items-center justify-center border border-violet-500/20">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-extrabold text-base-content">Enter Counted Quantities</h3>
              {countDoc?.count_number && (
                <span className={STOCK_CODE_BADGE_CLASS}>{countDoc.count_number}</span>
              )}
              {countDoc?.status && <StockStatusBadge status={countDoc.status} />}
            </div>
            <p className="text-xs text-base-content/60 mt-0.5">
              Location: <span className="font-semibold text-base-content">{countDoc?.location_name || "—"}</span>
              {" • "}Count Date: <span className="font-semibold text-base-content">{formatDate(countDoc?.count_date)}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-2 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 space-y-4">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* KPI summary strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-base-200/40 border border-base-300">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-base-content/50">Total SKUs</p>
              <p className="text-base font-extrabold text-base-content tabular-nums">{summary.skuCount}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-base-content/50">System Total</p>
              <p className="text-base font-extrabold text-base-content tabular-nums">{formatQty(summary.sysTotal)}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-base-content/50">Counted Total</p>
              <p className="text-base font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {formatQty(summary.cntTotal)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-base-content/50">Net Variance</p>
              <p
                className={`text-base font-extrabold tabular-nums ${
                  summary.variance > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : summary.variance < 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-base-content/70"
                }`}
              >
                {summary.variance > 0 ? `+${formatQty(summary.variance)}` : formatQty(summary.variance)}
                <span className="text-xs font-semibold text-base-content/50 ml-1.5">
                  ({summary.discrepancyRows} diff)
                </span>
              </p>
            </div>
          </div>

          <Button type="button" variant="secondary" size="sm" onClick={fillMatchSystemQty} disabled={items.length === 0}>
            <Sparkles className="w-3.5 h-3.5" />
            Match System Qty
          </Button>
        </div>

        {isLoading && items.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-base-content/60 text-sm">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <span>Loading count lines...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-sm text-base-content/60 border border-dashed border-base-300 rounded-2xl">
            This count sheet has no line items yet.
          </div>
        ) : (
          <div className="rounded-2xl border border-base-300 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                  <tr>
                    <th className="px-4 py-3 text-left">Product / Variant</th>
                    <th className="px-4 py-3 text-right w-28">System Qty</th>
                    <th className="px-4 py-3 text-right w-36">Counted Qty *</th>
                    <th className="px-4 py-3 text-right w-28">Variance</th>
                    <th className="px-4 py-3 text-left min-w-[180px]">Audit Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {items.map((item) => {
                    const sysQty = Number(item.system_quantity ?? 0);
                    const rawVal = getCountedValue(item);
                    const numVal = Number(rawVal);
                    const variance = Number.isNaN(numVal) ? 0 : numVal - sysQty;
                    return (
                      <tr key={item.id} className="hover:bg-base-200/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-bold text-base-content">{item.product_name || "Product"}</div>
                          <div className="text-xs text-base-content/60 flex items-center gap-2 flex-wrap">
                            <span>{item.variant_name || `Variant #${item.variant_id}`}</span>
                            {item.variant_code && (
                              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-base-200 text-base-content/70">
                                {item.variant_code}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-base-content/70 tabular-nums">
                          {formatQty(sysQty)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <input
                            type="number"
                            min="0"
                            step="0.001"
                            value={rawVal}
                            onChange={(e) => setItemField(item.id, "counted_quantity", e.target.value)}
                            className="w-28 h-9 px-2.5 text-right rounded-xl bg-base-100 border border-base-300 font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums ${
                              variance > 0
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : variance < 0
                                ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                                : "bg-base-200 text-base-content/60"
                            }`}
                          >
                            {variance > 0 ? `+${formatQty(variance)}` : variance === 0 ? "Match" : formatQty(variance)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={getRemarksValue(item)}
                            onChange={(e) => setItemField(item.id, "remarks", e.target.value)}
                            placeholder="Optional variance note..."
                            className="w-full h-9 px-3 rounded-xl bg-base-100 border border-base-300 text-xs"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-base-300 flex items-center justify-end gap-3">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" disabled={saving || items.length === 0}>
            <Save className="w-4 h-4" />
            {saving ? "Completing..." : "Save & Mark Count Completed"}
          </Button>
        </div>
      </form>
    </>
  );
}
