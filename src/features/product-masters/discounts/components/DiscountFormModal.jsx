import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import {
  X,
  Tag,
  Percent,
  IndianRupee,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Zap,
  ChevronDown,
  Check,
  Calendar,
  Layers,
  ShieldCheck,
  Calculator,
  Loader2,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import {
  useCheckDiscountCode,
  useCheckDiscountName,
} from "../hooks/useDiscounts.js";
import {
  DISCOUNT_TYPES,
  STANDARD_DISCOUNT_TEMPLATES,
  generateDiscountCodeFromName,
  formatCurrency,
  formatDiscountValue,
  toLocalDateTimeInput,
  fromLocalDateTimeInput,
  calculateDiscountLocal,
} from "../utils/discountHelper.js";

const FORM_PRESETS = [
  ...STANDARD_DISCOUNT_TEMPLATES,
  {
    discount_code: "BRIDAL15",
    discount_name: "Bridal Couture Showcase 15%",
    discount_type: DISCOUNT_TYPES.PERCENTAGE,
    discount_value: 15,
    minimum_quantity: 1,
    maximum_discount: 5000,
    priority: 8,
    is_stackable: false,
    is_active: true,
    usage: "High-value bridal lehengas & trousseau orders (cap ₹5,000)",
  },
];

/**
 * DiscountFormModal Component
 * Luxury 2-column Campaign Builder with live preset auto-fill, duplicate code/name checks,
 * local-timezone schedule inputs, guardrails, and POS bill preview.
 */
export default function DiscountFormModal({
  open,
  isOpen: legacyIsOpen,
  mode = "add",
  initialData = null,
  onClose,
  onSubmit,
  isSubmitting = false,
}) {
  const isModalOpen = open ?? legacyIsOpen ?? false;
  const isEditing = mode === "edit";

  const user = useSelector((state) => state.auth.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id;
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isModalOpen,
    onClose
  );

  const checkCodeMutation = useCheckDiscountCode();
  const checkNameMutation = useCheckDiscountName();

  // Form State
  const [companyId, setCompanyId] = useState(userCompanyId || "");
  const [discountName, setDiscountName] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [discountType, setDiscountType] = useState(DISCOUNT_TYPES.PERCENTAGE);
  const [discountValue, setDiscountValue] = useState("");
  const [minimumQuantity, setMinimumQuantity] = useState("1");
  const [maximumDiscount, setMaximumDiscount] = useState("");
  const [priority, setPriority] = useState("1");
  const [startAtLocal, setStartAtLocal] = useState("");
  const [endAtLocal, setEndAtLocal] = useState("");
  const [isStackable, setIsStackable] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);

  // Presets & Live Uniqueness Checks
  const [showPresetsDropdown, setShowPresetsDropdown] = useState(false);
  const [forceShowPresets, setForceShowPresets] = useState(false);
  const presetDropdownRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [codeCheckState, setCodeCheckState] = useState({ status: "idle", message: "" });
  const [nameCheckState, setNameCheckState] = useState({ status: "idle", message: "" });

  // Outside click for presets dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (presetDropdownRef.current && !presetDropdownRef.current.contains(e.target)) {
        setShowPresetsDropdown(false);
        setForceShowPresets(false);
      }
    };
    if (showPresetsDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showPresetsDropdown]);

  // Populate / Reset Form on open
  useEffect(() => {
    if (!isModalOpen) return;

    if (initialData && isEditing) {
      setCompanyId(initialData.company_id || userCompanyId || "");
      setDiscountName(initialData.discount_name || "");
      setDiscountCode(initialData.discount_code || "");
      setDiscountType(initialData.discount_type || DISCOUNT_TYPES.PERCENTAGE);
      setDiscountValue(
        initialData.discount_value !== undefined && initialData.discount_value !== null
          ? String(initialData.discount_value)
          : ""
      );
      setMinimumQuantity(
        initialData.minimum_quantity !== undefined && initialData.minimum_quantity !== null
          ? String(initialData.minimum_quantity)
          : ""
      );
      setMaximumDiscount(
        initialData.maximum_discount !== undefined && initialData.maximum_discount !== null
          ? String(initialData.maximum_discount)
          : ""
      );
      setPriority(
        initialData.priority !== undefined && initialData.priority !== null
          ? String(initialData.priority)
          : "0"
      );
      setStartAtLocal(toLocalDateTimeInput(initialData.start_at));
      setEndAtLocal(toLocalDateTimeInput(initialData.end_at));
      setIsStackable(Boolean(initialData.is_stackable));
      setIsActive(initialData.is_active !== undefined ? Boolean(initialData.is_active) : true);
      setCodeManuallyEdited(true);
    } else {
      setCompanyId(userCompanyId || "");
      setDiscountName("");
      setDiscountCode("");
      setDiscountType(DISCOUNT_TYPES.PERCENTAGE);
      setDiscountValue("");
      setMinimumQuantity("1");
      setMaximumDiscount("");
      setPriority("1");
      setStartAtLocal("");
      setEndAtLocal("");
      setIsStackable(false);
      setIsActive(true);
      setCodeManuallyEdited(false);
    }
    setErrors({});
    setCodeCheckState({ status: "idle", message: "" });
    setNameCheckState({ status: "idle", message: "" });
    setShowPresetsDropdown(false);
    setForceShowPresets(false);
  }, [isModalOpen, initialData, isEditing, userCompanyId]);

  const effectiveCompanyId = canSelectCompany ? companyId : userCompanyId;
  const excludeId = isEditing ? initialData?.id : undefined;

  // Debounced uniqueness check for discount_code
  useEffect(() => {
    const trimmed = discountCode.trim().toUpperCase();
    if (!isModalOpen || !trimmed || !effectiveCompanyId) {
      setCodeCheckState({ status: "idle", message: "" });
      return;
    }
    if (isEditing && initialData?.discount_code?.toUpperCase() === trimmed) {
      setCodeCheckState({ status: "idle", message: "" });
      return;
    }

    setCodeCheckState({ status: "checking", message: "Checking..." });
    const timer = setTimeout(async () => {
      try {
        const resp = await checkCodeMutation.mutateAsync({
          code: trimmed,
          company_id: Number(effectiveCompanyId),
          ...(excludeId ? { exclude_id: excludeId } : {}),
        });
        const data = resp?.data || resp;
        if (data?.exists) {
          setCodeCheckState({ status: "taken", message: data.message || "Code already exists" });
        } else {
          setCodeCheckState({ status: "available", message: "Promo code available" });
        }
      } catch {
        setCodeCheckState({ status: "idle", message: "" });
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [isModalOpen, discountCode, effectiveCompanyId, excludeId, isEditing, initialData?.discount_code]);

  // Debounced uniqueness check for discount_name
  useEffect(() => {
    const trimmed = discountName.trim();
    if (!isModalOpen || !trimmed || trimmed.length < 2 || !effectiveCompanyId) {
      setNameCheckState({ status: "idle", message: "" });
      return;
    }
    if (isEditing && initialData?.discount_name?.trim().toLowerCase() === trimmed.toLowerCase()) {
      setNameCheckState({ status: "idle", message: "" });
      return;
    }

    setNameCheckState({ status: "checking", message: "" });
    const timer = setTimeout(async () => {
      try {
        const resp = await checkNameMutation.mutateAsync({
          name: trimmed,
          company_id: Number(effectiveCompanyId),
          ...(excludeId ? { exclude_id: excludeId } : {}),
        });
        const data = resp?.data || resp;
        if (data?.exists) {
          setNameCheckState({ status: "taken", message: "Same campaign name already exists" });
        } else {
          setNameCheckState({ status: "available", message: "Name is unique" });
        }
      } catch {
        setNameCheckState({ status: "idle", message: "" });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [isModalOpen, discountName, effectiveCompanyId, excludeId, isEditing, initialData?.discount_name]);

  const trimmedName = discountName.trim();
  const hasTyped = trimmedName.length > 0;
  const matchingPresets = useMemo(() => {
    if (!hasTyped) return [];
    const q = trimmedName.toLowerCase();
    return FORM_PRESETS.filter(
      (p) =>
        p.discount_name.toLowerCase().includes(q) ||
        p.discount_code.toLowerCase().includes(q) ||
        p.usage.toLowerCase().includes(q)
    );
  }, [hasTyped, trimmedName]);

  const isDropdownVisible =
    showPresetsDropdown && (forceShowPresets || !hasTyped || matchingPresets.length > 0);
  const displayPresets =
    forceShowPresets && matchingPresets.length === 0
      ? FORM_PRESETS
      : matchingPresets.length > 0
      ? matchingPresets
      : FORM_PRESETS;

  const handleNameChange = (e) => {
    const val = e.target.value;
    setDiscountName(val);
    if (errors.discountName) setErrors((p) => ({ ...p, discountName: null }));
    if (!codeManuallyEdited) {
      setDiscountCode(generateDiscountCodeFromName(val, discountType, discountValue));
    }
  };

  const handleCodeChange = (e) => {
    const val = e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    setDiscountCode(val);
    setCodeManuallyEdited(true);
    if (errors.discountCode) setErrors((p) => ({ ...p, discountCode: null }));
  };

  const handleAutoCode = () => {
    const nextCode = generateDiscountCodeFromName(discountName, discountType, discountValue);
    if (nextCode) {
      setDiscountCode(nextCode);
      setCodeManuallyEdited(false);
      if (errors.discountCode) setErrors((p) => ({ ...p, discountCode: null }));
    }
  };

  const handleApplyPreset = (preset) => {
    setDiscountName(preset.discount_name);
    setDiscountCode(preset.discount_code);
    setDiscountType(preset.discount_type);
    setDiscountValue(String(preset.discount_value));
    setMinimumQuantity(
      preset.minimum_quantity !== null && preset.minimum_quantity !== undefined
        ? String(preset.minimum_quantity)
        : ""
    );
    setMaximumDiscount(
      preset.maximum_discount !== null && preset.maximum_discount !== undefined
        ? String(preset.maximum_discount)
        : ""
    );
    setPriority(String(preset.priority ?? 1));
    setIsStackable(Boolean(preset.is_stackable));
    setIsActive(Boolean(preset.is_active));
    setCodeManuallyEdited(true);
    setShowPresetsDropdown(false);
    setForceShowPresets(false);
    setErrors({});
  };

  const applyScheduleShortcut = (days) => {
    if (!days) {
      setStartAtLocal("");
      setEndAtLocal("");
      if (errors.endAt) setErrors((p) => ({ ...p, endAt: null }));
      return;
    }
    const start = new Date();
    const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
    setStartAtLocal(toLocalDateTimeInput(start.toISOString()));
    setEndAtLocal(toLocalDateTimeInput(end.toISOString()));
    if (errors.endAt) setErrors((p) => ({ ...p, endAt: null }));
  };

  // Live Bill Preview inside Form
  const previewQty = Math.max(1, Number(minimumQuantity) || 1);
  const previewAmt = 4000;
  const livePreview = useMemo(
    () =>
      calculateDiscountLocal({
        amount: previewAmt,
        quantity: previewQty,
        discount_type: discountType,
        discount_value: discountValue || 0,
        minimum_quantity: minimumQuantity ? Number(minimumQuantity) : null,
        maximum_discount: maximumDiscount !== "" ? Number(maximumDiscount) : null,
        is_active: true,
      }),
    [discountType, discountValue, minimumQuantity, maximumDiscount, previewQty]
  );

  const validateForm = () => {
    const errs = {};
    if (canSelectCompany && !companyId) {
      errs.companyId = "Target company is required.";
    }
    if (!discountName.trim()) {
      errs.discountName = "Campaign name is required.";
    }
    if (codeCheckState.status === "taken") {
      errs.discountCode = codeCheckState.message;
    }
    if (discountValue === "" || Number.isNaN(Number(discountValue))) {
      errs.discountValue = "Valid discount value is required.";
    } else if (Number(discountValue) < 0) {
      errs.discountValue = "Discount value cannot be negative.";
    } else if (discountType === DISCOUNT_TYPES.PERCENTAGE && Number(discountValue) > 100) {
      errs.discountValue = "Percentage discount cannot exceed 100%.";
    }

    if (minimumQuantity !== "" && (Number.isNaN(Number(minimumQuantity)) || Number(minimumQuantity) <= 0)) {
      errs.minimumQuantity = "Minimum quantity must be greater than 0.";
    }
    if (maximumDiscount !== "" && (Number.isNaN(Number(maximumDiscount)) || Number(maximumDiscount) < 0)) {
      errs.maximumDiscount = "Maximum discount cap cannot be negative.";
    }

    const startIso = fromLocalDateTimeInput(startAtLocal);
    const endIso = fromLocalDateTimeInput(endAtLocal);
    if (startIso && endIso && new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      errs.endAt = "End date & time must be after start date & time.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!validateForm()) return;

    const payload = {
      ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
      discount_name: discountName.trim(),
      ...(discountCode.trim() ? { discount_code: discountCode.trim().toUpperCase() } : {}),
      discount_type: discountType,
      discount_value: Number(discountValue),
      minimum_quantity: minimumQuantity !== "" ? Number(minimumQuantity) : null,
      maximum_discount: maximumDiscount !== "" ? Number(maximumDiscount) : null,
      start_at: fromLocalDateTimeInput(startAtLocal),
      end_at: fromLocalDateTimeInput(endAtLocal),
      priority: Number.isFinite(Number(priority)) ? parseInt(priority, 10) : 0,
      is_stackable: Boolean(isStackable),
      is_active: Boolean(isActive),
    };

    onSubmit?.(payload);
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
        className={`relative w-full max-w-5xl p-0 rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative px-6 py-5 border-b border-base-200 bg-gradient-to-r from-base-200/50 via-base-100 to-base-200/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-base-content tracking-tight">
                {isEditing ? "Edit Promotional Discount" : "Create Promotional Discount"}
              </h2>
              <p className="text-xs text-base-content/60">
                Configure retail promo codes, caps, campaign windows, priority & stacking rules.
              </p>
            </div>
          </div>

          <div className="tooltip tooltip-left" data-tip="Close">
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* LEFT COLUMN: Identity, Presets, Offer Type & Priority */}
            <div className="space-y-4">
              {canSelectCompany && (
                <CompanySelect
                  value={companyId}
                  onChange={(id) => {
                    setCompanyId(id);
                    if (errors.companyId) setErrors((p) => ({ ...p, companyId: null }));
                  }}
                  required
                  error={errors.companyId}
                  label="Target Company"
                  placeholder="-- Select Target Company --"
                />
              )}

              {/* Campaign Name + Presets */}
              <div className="relative" ref={presetDropdownRef}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-base-content/80">
                    Campaign Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {nameCheckState.status === "taken" && (
                      <span className="text-[11px] font-semibold text-amber-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {nameCheckState.message}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (isDropdownVisible) {
                          setShowPresetsDropdown(false);
                          setForceShowPresets(false);
                        } else {
                          setShowPresetsDropdown(true);
                          setForceShowPresets(true);
                        }
                      }}
                      className="text-[11px] text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer bg-primary/10 hover:bg-primary/20 px-2 py-0.5 rounded-lg border border-primary/20 transition-colors"
                    >
                      <Zap className="size-3 text-amber-500 fill-amber-500" />
                      <span>{isDropdownVisible ? "Close Presets" : "Presets"}</span>
                      <ChevronDown
                        className={`size-3 transition-transform ${
                          isDropdownVisible ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="e.g. Festive Special 25%"
                  value={discountName}
                  onChange={handleNameChange}
                  onFocus={() => {
                    if (!hasTyped && !isEditing) setShowPresetsDropdown(true);
                  }}
                  disabled={isSubmitting}
                  maxLength={150}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${
                    errors.discountName ? "border-rose-500" : "border-base-300"
                  }`}
                />
                {errors.discountName && (
                  <span className="mt-1 block text-xs text-rose-500 font-medium">
                    {errors.discountName}
                  </span>
                )}

                {/* Quick Chips */}
                {!hasTyped && !isEditing && (
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-base-content/50 font-medium flex items-center gap-1">
                      <Sparkles className="size-3 text-amber-500" /> Quick:
                    </span>
                    {FORM_PRESETS.slice(0, 5).map((preset) => (
                      <button
                        key={preset.discount_code}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className="text-[11px] px-2 py-0.5 rounded-lg border bg-base-200/60 hover:bg-base-200 text-base-content/75 border-base-300 hover:border-primary/40 font-medium transition-all cursor-pointer"
                      >
                        {preset.discount_code} (
                        {formatDiscountValue(preset.discount_type, preset.discount_value)})
                      </button>
                    ))}
                  </div>
                )}

                {isDropdownVisible && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 p-1.5 bg-base-100 border border-base-300 rounded-2xl shadow-xl z-30 max-h-60 overflow-y-auto space-y-1 animate-in fade-in-50 duration-150">
                    <div className="px-2.5 py-1 text-[11px] font-semibold text-base-content/50 uppercase tracking-wider flex items-center justify-between border-b border-base-200 pb-1 mb-1">
                      <span>Retail Campaign Presets ({displayPresets.length})</span>
                      <span className="text-[10px] text-primary font-normal">click to fill</span>
                    </div>
                    {displayPresets.map((preset) => (
                      <button
                        key={preset.discount_code}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-base-200 transition-all flex items-start justify-between gap-3 group cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-xs text-base-content group-hover:text-primary">
                              {preset.discount_name}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-base-200 text-base-content/70 border border-base-300 font-mono">
                              {preset.discount_code}
                            </span>
                          </div>
                          <p className="text-[11px] text-base-content/60 truncate mt-0.5">
                            {preset.usage}
                          </p>
                        </div>
                        <span className="text-xs font-mono font-bold text-primary shrink-0">
                          {formatDiscountValue(preset.discount_type, preset.discount_value)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Promo Code & Availability */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-base-content/80">
                    Promo Code <span className="text-base-content/45 font-normal">(auto if empty)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {codeCheckState.status === "checking" && (
                      <span className="text-[11px] text-base-content/50 flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" /> Checking
                      </span>
                    )}
                    {codeCheckState.status === "available" && (
                      <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Available
                      </span>
                    )}
                    {codeCheckState.status === "taken" && (
                      <span className="text-[11px] text-rose-600 font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Duplicate code
                      </span>
                    )}
                    <div className="tooltip tooltip-left" data-tip="Generate code from campaign name">
                      <button
                        type="button"
                        onClick={handleAutoCode}
                        disabled={(!discountName.trim() && discountValue === "") || isSubmitting}
                        className="text-[11px] text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        <Sparkles className="size-3 text-amber-500" /> Auto
                      </button>
                    </div>
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="e.g. FESTIVE15"
                  value={discountCode}
                  onChange={handleCodeChange}
                  disabled={isSubmitting}
                  maxLength={50}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border text-sm font-mono uppercase text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${
                    errors.discountCode || codeCheckState.status === "taken"
                      ? "border-rose-500 focus:border-rose-500"
                      : "border-base-300"
                  }`}
                />
                {errors.discountCode && (
                  <span className="mt-1 block text-xs text-rose-500 font-medium">
                    {errors.discountCode}
                  </span>
                )}
              </div>

              {/* Offer Type Segmented Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-base-content/80 block">
                  Discount Type <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDiscountType(DISCOUNT_TYPES.PERCENTAGE)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      discountType === DISCOUNT_TYPES.PERCENTAGE
                        ? "bg-primary/10 border-primary ring-1 ring-primary/25 text-primary"
                        : "bg-base-200/40 border-base-300 text-base-content/75 hover:bg-base-200"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        discountType === DISCOUNT_TYPES.PERCENTAGE
                          ? "bg-primary text-primary-content"
                          : "bg-base-100 border border-base-300 text-base-content/60"
                      }`}
                    >
                      <Percent className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-extrabold block">Percentage (%)</span>
                      <span className="text-[10px] opacity-75 block">0% – 100% off total</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDiscountType(DISCOUNT_TYPES.FIXED_AMOUNT)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      discountType === DISCOUNT_TYPES.FIXED_AMOUNT
                        ? "bg-violet-500/15 border-violet-500 ring-1 ring-violet-500/25 text-violet-700 dark:text-violet-300"
                        : "bg-base-200/40 border-base-300 text-base-content/75 hover:bg-base-200"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        discountType === DISCOUNT_TYPES.FIXED_AMOUNT
                          ? "bg-violet-600 text-white"
                          : "bg-base-100 border border-base-300 text-base-content/60"
                      }`}
                    >
                      <IndianRupee className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-extrabold block">Fixed Amount (₹)</span>
                      <span className="text-[10px] opacity-75 block">Flat rupee deduction</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Value & Priority */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-base-content/80 block mb-1.5">
                    {discountType === DISCOUNT_TYPES.PERCENTAGE
                      ? "Discount Percentage (%)"
                      : "Discount Flat Amount (₹)"}{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max={discountType === DISCOUNT_TYPES.PERCENTAGE ? "100" : undefined}
                      placeholder={discountType === DISCOUNT_TYPES.PERCENTAGE ? "e.g. 20" : "e.g. 500"}
                      value={discountValue}
                      onChange={(e) => {
                        setDiscountValue(e.target.value);
                        if (errors.discountValue) {
                          setErrors((p) => ({ ...p, discountValue: null }));
                        }
                      }}
                      disabled={isSubmitting}
                      className={`w-full px-3.5 py-2.5 pr-9 rounded-xl bg-base-200/50 border text-sm font-mono text-base-content focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                        errors.discountValue ? "border-rose-500" : "border-base-300"
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-base-content/45 pointer-events-none">
                      {discountType === DISCOUNT_TYPES.PERCENTAGE ? "%" : "₹"}
                    </span>
                  </div>
                  {errors.discountValue && (
                    <span className="mt-1 block text-xs text-rose-500 font-medium">
                      {errors.discountValue}
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-base-content/80">
                      Evaluation Priority
                    </label>
                    <span className="text-[10px] font-mono text-base-content/50">Higher runs first</span>
                  </div>
                  <input
                    type="number"
                    step="1"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 text-sm font-mono text-base-content focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  <div className="flex items-center gap-1 mt-1.5">
                    {[
                      { label: "Standard (1)", val: "1" },
                      { label: "Promo (5)", val: "5" },
                      { label: "VIP (10)", val: "10" },
                    ].map((p) => (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => setPriority(p.val)}
                        className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold cursor-pointer transition-colors ${
                          String(priority) === p.val
                            ? "bg-primary/15 text-primary border-primary/30"
                            : "bg-base-200/50 text-base-content/65 border-base-300 hover:bg-base-200"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Guardrails, Schedule, Toggles & Live Bill Preview */}
            <div className="space-y-4">
              {/* Guardrails & Live Preview Box */}
              <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-3">
                <div className="flex items-center justify-between border-b border-base-300/70 pb-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70 flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5 text-primary" />
                    Eligibility & Guardrails
                  </span>
                  <span className="text-[10px] font-bold text-primary px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20">
                    POS Checkout Protection
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-base-content/75 block mb-1">
                      Minimum Quantity
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      placeholder="1 (No minimum)"
                      value={minimumQuantity}
                      onChange={(e) => {
                        setMinimumQuantity(e.target.value);
                        if (errors.minimumQuantity) {
                          setErrors((p) => ({ ...p, minimumQuantity: null }));
                        }
                      }}
                      disabled={isSubmitting}
                      className={`w-full px-3 py-2 rounded-xl bg-base-100 border text-xs font-mono focus:outline-none focus:border-primary ${
                        errors.minimumQuantity ? "border-rose-500" : "border-base-300"
                      }`}
                    />
                    {errors.minimumQuantity && (
                      <span className="text-[11px] text-rose-500 block mt-0.5">
                        {errors.minimumQuantity}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-base-content/75 block mb-1">
                      Max Discount Cap (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Leave blank for no limit"
                      value={maximumDiscount}
                      onChange={(e) => {
                        setMaximumDiscount(e.target.value);
                        if (errors.maximumDiscount) {
                          setErrors((p) => ({ ...p, maximumDiscount: null }));
                        }
                      }}
                      disabled={isSubmitting}
                      className={`w-full px-3 py-2 rounded-xl bg-base-100 border text-xs font-mono focus:outline-none focus:border-primary ${
                        errors.maximumDiscount ? "border-rose-500" : "border-base-300"
                      }`}
                    />
                    {errors.maximumDiscount && (
                      <span className="text-[11px] text-rose-500 block mt-0.5">
                        {errors.maximumDiscount}
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Mini Preview */}
                <div className="p-3 rounded-xl bg-base-100 border border-base-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-base-content/50 block">
                      Example on ₹4,000 × {previewQty} qty
                    </span>
                    <span className="font-mono font-bold text-emerald-600">
                      -{formatCurrency(livePreview.applied_discount)} saved ({livePreview.savings_percentage}%)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-base-content/50 block">Customer Pays</span>
                    <span className="font-mono font-black text-primary text-sm">
                      {formatCurrency(livePreview.final_amount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Campaign Schedule Window */}
              <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2 border-b border-base-300/70 pb-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    Schedule Window (Optional)
                  </span>
                  <div className="flex items-center gap-1">
                    {[
                      { label: "Always", days: 0 },
                      { label: "7 Days", days: 7 },
                      { label: "30 Days", days: 30 },
                    ].map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => applyScheduleShortcut(s.days)}
                        className="text-[10px] px-2 py-0.5 rounded-md border border-base-300 bg-base-100 hover:bg-primary/10 hover:text-primary hover:border-primary/30 font-semibold cursor-pointer transition-colors"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-base-content/75 block mb-1">
                      Start Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={startAtLocal}
                      onChange={(e) => {
                        setStartAtLocal(e.target.value);
                        if (errors.endAt) setErrors((p) => ({ ...p, endAt: null }));
                      }}
                      disabled={isSubmitting}
                      className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 text-xs font-mono focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-base-content/75 block mb-1">
                      End Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={endAtLocal}
                      onChange={(e) => {
                        setEndAtLocal(e.target.value);
                        if (errors.endAt) setErrors((p) => ({ ...p, endAt: null }));
                      }}
                      disabled={isSubmitting}
                      className={`w-full px-3 py-2 rounded-xl bg-base-100 border text-xs font-mono focus:outline-none focus:border-primary ${
                        errors.endAt ? "border-rose-500" : "border-base-300"
                      }`}
                    />
                  </div>
                </div>
                {errors.endAt && (
                  <span className="text-xs text-rose-500 font-medium block">{errors.endAt}</span>
                )}
              </div>

              {/* Stackability & Active Status Toggles */}
              <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-base-content block leading-tight">
                        Allow Stacking (<code className="font-mono text-primary">is_stackable</code>)
                      </span>
                      <span className="text-[11px] text-base-content/60 block mt-0.5">
                        Permit combining this promotion with other active discounts in POS checkout.
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={isStackable}
                    onChange={(e) => setIsStackable(e.target.checked)}
                    disabled={isSubmitting}
                    className="toggle toggle-primary toggle-sm shrink-0 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-base-200">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-base-content block leading-tight">
                        Active in POS & Catalog (<code className="font-mono text-emerald-600">is_active</code>)
                      </span>
                      <span className="text-[11px] text-base-content/60 block mt-0.5">
                        Available for counter billing and automated campaign evaluation.
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    disabled={isSubmitting}
                    className="toggle toggle-success toggle-sm shrink-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 bg-base-200/50 border-t border-base-200 flex items-center justify-end gap-3 shrink-0">
          <Button type="button" variant="outline" size="sm" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="clip-six"
            size="sm"
            onClick={handleSubmit}
            loading={isSubmitting}
            icon={Check}
          >
            {isEditing ? "Save Changes" : "Create Discount"}
          </Button>
        </div>
      </div>
    </div>
  );
}
