import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Calculator,
  Percent,
  IndianRupee,
  RefreshCw,
  Layers,
  Tag,
  CheckCircle2,
  AlertCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import {
  useAllDiscounts,
  useCalculateDiscount,
  useLookupDiscountByCode,
} from "../hooks/useDiscounts.js";
import {
  DISCOUNT_TYPES,
  formatCurrency,
  formatDiscountValue,
  calculateDiscountLocal,
  fromLocalDateTimeInput,
  getDiscountErrorMessage,
} from "../utils/discountHelper.js";

/**
 * DiscountCalculatorModal Component
 * Interactive POS & Billing Discount Simulator supporting:
 * 1) Single campaign / promo code lookup via POST /product-master/discounts/calculate
 * 2) Priority & stackable multi-discount stacking evaluation (`discount_ids[]`)
 * 3) Custom ad-hoc % / ₹ rule testing & schedule (`as_of`) simulation
 */
export default function DiscountCalculatorModal({
  isOpen = false,
  initialDiscount = null,
  companyId = null,
  onClose,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const { data: allResp } = useAllDiscounts(
    companyId ? { company_id: companyId } : {},
    { enabled: isOpen }
  );
  const discountsList = useMemo(() => {
    const raw = allResp?.data || allResp || [];
    return Array.isArray(raw) ? raw : [];
  }, [allResp]);

  const calculateMutation = useCalculateDiscount();
  const lookupCodeMutation = useLookupDiscountByCode();

  const [mode, setMode] = useState("single"); // "single" | "stack" | "custom"
  const [amount, setAmount] = useState("3000");
  const [quantity, setQuantity] = useState("1");
  const [selectedDiscountId, setSelectedDiscountId] = useState("");
  const [selectedStackIds, setSelectedStackIds] = useState([]);
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [customType, setCustomType] = useState(DISCOUNT_TYPES.PERCENTAGE);
  const [customValue, setCustomValue] = useState("15");
  const [customMaxCap, setCustomMaxCap] = useState("");
  const [customMinQty, setCustomMinQty] = useState("1");
  const [asOfLocal, setAsOfLocal] = useState("");
  const [result, setResult] = useState(null);
  const [lookupError, setLookupError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setLookupError("");
    if (initialDiscount) {
      setMode("single");
      setSelectedDiscountId(String(initialDiscount.id));
      setPromoCodeInput(initialDiscount.discount_code || "");
      setSelectedStackIds([String(initialDiscount.id)]);
      if (initialDiscount.minimum_quantity && Number(initialDiscount.minimum_quantity) > 1) {
        setQuantity(String(initialDiscount.minimum_quantity));
      }
    } else if (discountsList.length > 0 && !selectedDiscountId) {
      setSelectedDiscountId(String(discountsList[0].id));
      const stackableDefaults = discountsList
        .filter((d) => d.is_active)
        .slice(0, 2)
        .map((d) => String(d.id));
      setSelectedStackIds(stackableDefaults);
    }
  }, [isOpen, initialDiscount, discountsList]);

  const runCalculation = async () => {
    const numAmount = Number(amount);
    const numQty = Math.max(1, Number(quantity) || 1);
    if (!numAmount || numAmount <= 0) return;

    const asOfIso = fromLocalDateTimeInput(asOfLocal);
    const basePayload = {
      amount: numAmount,
      quantity: numQty,
      ...(asOfIso ? { as_of: asOfIso } : {}),
    };

    try {
      if (mode === "stack") {
        if (selectedStackIds.length === 0) {
          setResult(null);
          return;
        }
        const resp = await calculateMutation.mutateAsync({
          ...basePayload,
          discount_ids: selectedStackIds,
        });
        setResult(resp?.data || resp);
        return;
      }

      if (mode === "single") {
        if (!selectedDiscountId) return;
        const resp = await calculateMutation.mutateAsync({
          ...basePayload,
          discount_id: String(selectedDiscountId),
        });
        setResult(resp?.data || resp);
        return;
      }

      // Custom simulation
      const resp = await calculateMutation.mutateAsync({
        ...basePayload,
        discount_type: customType,
        discount_value: Number(customValue) || 0,
        ...(customMaxCap !== "" ? { maximum_discount: Number(customMaxCap) } : {}),
        ...(customMinQty !== "" ? { minimum_quantity: Number(customMinQty) } : {}),
      });
      setResult(resp?.data || resp);
    } catch (err) {
      // Fallback for offline/validation errors on single/custom preview
      if (mode === "custom") {
        setResult(
          calculateDiscountLocal({
            amount: numAmount,
            quantity: numQty,
            discount_type: customType,
            discount_value: Number(customValue) || 0,
            maximum_discount: customMaxCap !== "" ? Number(customMaxCap) : null,
            minimum_quantity: customMinQty !== "" ? Number(customMinQty) : null,
          })
        );
      } else {
        setLookupError(getDiscountErrorMessage(err, "Unable to calculate discount"));
      }
    }
  };

  // Debounced auto-calculation when inputs change
  useEffect(() => {
    if (!isOpen || !amount || Number(amount) <= 0) return;
    if (mode === "single" && !selectedDiscountId) return;
    if (mode === "stack" && selectedStackIds.length === 0) {
      setResult(null);
      return;
    }

    setLookupError("");
    const timer = setTimeout(() => {
      runCalculation();
    }, 180);
    return () => clearTimeout(timer);
  }, [
    isOpen,
    mode,
    amount,
    quantity,
    selectedDiscountId,
    selectedStackIds,
    customType,
    customValue,
    customMaxCap,
    customMinQty,
    asOfLocal,
  ]);

  const handleLookupPromoCode = async () => {
    const code = promoCodeInput.trim().toUpperCase();
    if (!code) return;
    setLookupError("");
    try {
      const resp = await lookupCodeMutation.mutateAsync({
        discountCode: code,
        companyId: companyId || undefined,
      });
      const found = resp?.data || resp;
      if (found?.id) {
        setMode("single");
        setSelectedDiscountId(String(found.id));
      }
    } catch (err) {
      setLookupError(getDiscountErrorMessage(err, `Promo code "${code}" not found`));
    }
  };

  const toggleStackId = (id) => {
    const sid = String(id);
    setSelectedStackIds((prev) =>
      prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid]
    );
  };

  if (!isRendered) return null;

  return (
    <div
      className={backdropClasses}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-3xl p-0 rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative px-6 py-5 border-b border-base-200 bg-gradient-to-r from-base-200/50 via-base-100 to-base-200/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-base-content tracking-tight">
                POS Discount & Stacking Simulator
              </h3>
              <p className="text-xs text-base-content/60 font-medium">
                Live checkout deduction, cap limits, priority order, and schedule simulation
              </p>
            </div>
          </div>

          <div className="tooltip tooltip-left" data-tip="Close">
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Mode Tabs */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <SlidingTabs
              variant="segmented"
              size="sm"
              activeTab={mode}
              onChange={setMode}
              tabs={[
                { id: "single", label: "Single Campaign", icon: Tag },
                { id: "stack", label: "Multi-Rule Stacking", icon: Layers },
                { id: "custom", label: "Custom What-If Rule", icon: Percent },
              ]}
            />
          </div>

          {/* Bill Amount + Quantity + Quick Amounts */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/70 block mb-1">
                Bill Subtotal (₹)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input input-bordered input-sm w-full rounded-xl font-mono text-sm font-bold pl-7 focus:border-primary"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-base-content/50">
                  ₹
                </span>
              </div>
              <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                {[500, 1500, 3000, 5000, 10000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmount(String(val))}
                    className={`text-[10px] px-2 py-0.5 rounded-md border font-mono font-semibold cursor-pointer transition-colors ${
                      Number(amount) === val
                        ? "bg-primary text-primary-content border-primary"
                        : "bg-base-200/60 hover:bg-base-200 text-base-content/70 border-base-300"
                    }`}
                  >
                    ₹{val.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-3">
              <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/70 block mb-1">
                Cart Qty
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="input input-bordered input-sm w-full rounded-xl font-mono text-sm font-bold focus:border-primary"
              />
              <span className="text-[10px] text-base-content/50 block mt-1">
                For min quantity checks
              </span>
            </div>

            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/70 block mb-1">
                Test As-Of Date (Optional)
              </label>
              <input
                type="datetime-local"
                value={asOfLocal}
                onChange={(e) => setAsOfLocal(e.target.value)}
                className="input input-bordered input-sm w-full rounded-xl font-mono text-xs focus:border-primary"
              />
              <span className="text-[10px] text-base-content/50 block mt-1">
                Leave empty for current time
              </span>
            </div>
          </div>

          {/* Mode-Specific Controls */}
          {mode === "single" && (
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <FormSelect
                  label="Select Registered Discount"
                  value={selectedDiscountId}
                  options={discountsList.map((d) => ({
                    value: String(d.id),
                    label: `${d.discount_name} (${formatDiscountValue(
                      d.discount_type,
                      d.discount_value
                    )})`,
                    sub: d.discount_code,
                  }))}
                  onChange={(val) => setSelectedDiscountId(val)}
                  searchable
                />

                <div>
                  <label className="text-xs font-bold text-base-content/70 block mb-1.5">
                    Or Lookup by Promo Code
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoCodeInput}
                      onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                      placeholder="e.g. FESTIVE15"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleLookupPromoCode();
                        }
                      }}
                      className="input input-bordered input-sm flex-1 rounded-xl font-mono text-xs uppercase"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={Search}
                      onClick={handleLookupPromoCode}
                      loading={lookupCodeMutation.isPending}
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {mode === "stack" && (
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-extrabold text-base-content">
                  Select Campaigns to Stack ({selectedStackIds.length} selected)
                </span>
                <span className="text-[11px] text-base-content/55">
                  Sorted automatically by highest priority first; exclusive rules stop further stacking
                </span>
              </div>

              {discountsList.length === 0 ? (
                <p className="text-xs text-base-content/55">
                  No registered discounts available to stack.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {discountsList.map((d) => {
                    const checked = selectedStackIds.includes(String(d.id));
                    return (
                      <label
                        key={d.id}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 text-xs ${
                          checked
                            ? "bg-primary/10 border-primary text-base-content"
                            : "bg-base-100 border-base-200 hover:border-base-300"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStackId(d.id)}
                            className="checkbox checkbox-primary checkbox-xs"
                          />
                          <div className="min-w-0">
                            <span className="font-bold truncate block">{d.discount_name}</span>
                            <span className="font-mono text-[10px] text-base-content/55 block">
                              {d.discount_code} · P{d.priority ?? 0} ·{" "}
                              {d.is_stackable ? "Stackable" : "Exclusive"}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono font-bold text-primary shrink-0">
                          {formatDiscountValue(d.discount_type, d.discount_value)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {mode === "custom" && (
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-bold text-base-content/75 block mb-1">
                  Rule Type
                </label>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setCustomType(DISCOUNT_TYPES.PERCENTAGE)}
                    className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer flex items-center justify-center gap-1 ${
                      customType === DISCOUNT_TYPES.PERCENTAGE
                        ? "bg-primary text-primary-content border-primary"
                        : "bg-base-100 border-base-300"
                    }`}
                  >
                    <Percent className="w-3 h-3" /> %
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomType(DISCOUNT_TYPES.FIXED_AMOUNT)}
                    className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer flex items-center justify-center gap-1 ${
                      customType === DISCOUNT_TYPES.FIXED_AMOUNT
                        ? "bg-primary text-primary-content border-primary"
                        : "bg-base-100 border-base-300"
                    }`}
                  >
                    <IndianRupee className="w-3 h-3" /> ₹
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-base-content/75 block mb-1">
                  Value
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max={customType === DISCOUNT_TYPES.PERCENTAGE ? "100" : undefined}
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  className="input input-bordered input-sm w-full rounded-xl font-mono text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-base-content/75 block mb-1">
                  Max Cap (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Unlimited"
                  value={customMaxCap}
                  onChange={(e) => setCustomMaxCap(e.target.value)}
                  className="input input-bordered input-sm w-full rounded-xl font-mono text-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-base-content/75 block mb-1">
                  Min Qty
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={customMinQty}
                  onChange={(e) => setCustomMinQty(e.target.value)}
                  className="input input-bordered input-sm w-full rounded-xl font-mono text-xs"
                />
              </div>
            </div>
          )}

          {lookupError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{lookupError}</span>
            </div>
          )}

          {/* Calculation Receipt Output */}
          {result && (
            <div className="p-5 rounded-3xl bg-gradient-to-br from-base-200/80 to-base-100 border border-base-300 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-base-300/80 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-base-content">
                    Checkout Simulation Result
                  </span>
                </div>
                {result.is_applicable ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Eligible · {result.savings_percentage}% Savings
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Not Applicable
                  </span>
                )}
              </div>

              {!result.is_applicable && result.reason_inapplicable && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 font-semibold">
                  Reason: {result.reason_inapplicable}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 rounded-2xl bg-base-100 border border-base-200">
                  <span className="text-[10px] font-sans text-base-content/55 block">
                    Original Amount
                  </span>
                  <span className="text-base font-bold text-base-content">
                    {formatCurrency(result.original_amount)}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                  <span className="text-[10px] font-sans text-emerald-700 dark:text-emerald-300 block font-bold">
                    Total Deduction
                  </span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                    -{formatCurrency(result.applied_discount)}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-primary/10 border border-primary/25">
                  <span className="text-[10px] font-sans text-primary block font-bold">
                    Final Payable
                  </span>
                  <span className="text-lg font-black text-primary">
                    {formatCurrency(result.final_amount)}
                  </span>
                </div>
              </div>

              {result.maximum_discount_cap !== null &&
                result.maximum_discount_cap !== undefined &&
                result.raw_discount > result.applied_discount && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                    Max discount cap applied: raw discount was{" "}
                    <span className="font-mono font-bold">
                      {formatCurrency(result.raw_discount)}
                    </span>
                    , capped at{" "}
                    <span className="font-mono font-bold">
                      {formatCurrency(result.maximum_discount_cap)}
                    </span>
                    .
                  </p>
                )}

              {/* Stacked Multi-Rule Breakdown */}
              {Array.isArray(result.discounts) && result.discounts.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-dashed border-base-300">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-base-content/60 block">
                    Priority Evaluation Order
                  </span>
                  <div className="space-y-1.5">
                    {result.discounts.map((step, idx) => (
                      <div
                        key={`${step.discount_id}-${idx}`}
                        className="p-2.5 rounded-xl bg-base-100 border border-base-200 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-base-200">
                              {step.discount_code}
                            </span>
                            <span className="font-bold text-base-content truncate">
                              {step.discount_name}
                            </span>
                            {step.priority !== undefined && (
                              <span className="text-[10px] font-mono text-base-content/50">
                                P{step.priority}
                              </span>
                            )}
                          </div>
                          {!step.is_applicable && step.reason_inapplicable && (
                            <span className="text-[11px] text-amber-600 block mt-0.5">
                              Skipped: {step.reason_inapplicable}
                            </span>
                          )}
                        </div>
                        <span
                          className={`font-mono font-bold shrink-0 ${
                            step.is_applicable ? "text-emerald-600" : "text-base-content/40"
                          }`}
                        >
                          {step.is_applicable
                            ? `-${formatCurrency(step.applied_discount)}`
                            : "₹0.00"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-base-200/60 border-t border-base-200 flex items-center justify-between gap-3 shrink-0">
          <Button type="button" variant="outline" size="sm" onClick={handleClose}>
            Close
          </Button>
          <Button
            type="button"
            variant="clip-six"
            size="sm"
            onClick={runCalculation}
            loading={calculateMutation.isPending}
            icon={RefreshCw}
          >
            Recalculate
          </Button>
        </div>
      </div>
    </div>
  );
}
