import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  X,
  ClipboardList,
  Plus,
  Trash2,
  Lock,
  Save,
  AlertCircle,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllSuppliers } from "../../suppliers/hooks/useSuppliers.js";
import { useProductVariants } from "../../product-masters/product-variants/hooks/useProductVariants.js";
import { useBranchesByCompany } from "../hooks/usePurchaseLookups.js";
import {
  PURCHASE_ORDER_STATUSES,
  computePurchaseOrderLine,
  computePurchaseOrderTotals,
  extractList,
  formatCurrency,
  formatSupplierOption,
  todayIsoDate,
} from "../utils/purchaseHelper.js";

const createEmptyLine = () => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  product_id: "",
  variant_id: "",
  unit_id: "",
  sku: "",
  product_name: "",
  variant_name: "",
  ordered_quantity: "1",
  unit_cost: "0",
  discount_amount: "0",
  tax_rate: "0",
  remarks: "",
});

export default function PurchaseOrderModal(props) {
  const { isOpen = false, initialData = null, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-5xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[94vh] ${cardClasses}`}
      >
        <PurchaseOrderFormBody
          key={initialData?.id ? `edit-po-${initialData.id}` : `new-po-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

export function PurchaseOrderFormBody({
  initialData = null,
  defaultCompanyId = "",
  defaultSupplierId = "",
  saving = false,
  isEmbeddedPage = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const isEdit = Boolean(initialData?.id);

  const [form, setForm] = useState(() => {
    if (isEdit && initialData) {
      return {
        company_id: String(initialData.company_id || userCompanyId || defaultCompanyId || ""),
        branch_id: initialData.branch_id ? String(initialData.branch_id) : "",
        supplier_id: String(initialData.supplier_id || ""),
        order_date: initialData.order_date || todayIsoDate(),
        expected_delivery_date: initialData.expected_delivery_date || "",
        supplier_reference: initialData.supplier_reference || "",
        order_status: initialData.order_status || PURCHASE_ORDER_STATUSES.DRAFT,
        discount_amount: "",
        notes: initialData.notes || "",
      };
    }
    return {
      company_id: String(defaultCompanyId || userCompanyId || ""),
      branch_id: "",
      supplier_id: defaultSupplierId ? String(defaultSupplierId) : "",
      order_date: todayIsoDate(),
      expected_delivery_date: "",
      supplier_reference: "",
      order_status: PURCHASE_ORDER_STATUSES.DRAFT,
      discount_amount: "",
      notes: "",
    };
  });

  const [lines, setLines] = useState(() => {
    if (isEdit && Array.isArray(initialData?.items) && initialData.items.length > 0) {
      return initialData.items.map((it, idx) => ({
        key: `edit-${it.id || idx}`,
        product_id: String(it.product_id),
        variant_id: String(it.variant_id),
        unit_id: it.unit_id ? String(it.unit_id) : "",
        sku: it.sku || "",
        product_name: it.product_name || "",
        variant_name: it.variant_name || "",
        ordered_quantity: String(it.ordered_quantity ?? 1),
        unit_cost: String(it.unit_cost ?? 0),
        discount_amount: String(it.discount_amount ?? 0),
        tax_rate: String(it.tax_rate ?? 0),
        remarks: it.remarks || "",
      }));
    }
    return [createEmptyLine()];
  });

  const [error, setError] = useState("");

  const activeCompanyId = form.company_id || userCompanyId || defaultCompanyId || "";

  const { data: branchesResp } = useBranchesByCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);
  const branchOptions = useMemo(
    () => [
      { value: "", label: "Default Main Branch" },
      ...branches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branch_code,
        sub: b.branch_code || "",
      })),
    ],
    [branches]
  );

  const { data: supResp } = useAllSuppliers(
    activeCompanyId ? { company_id: Number(activeCompanyId), status: "active" } : { status: "active" }
  );
  const suppliers = useMemo(() => extractList(supResp, ["suppliers"]), [supResp]);
  const supplierOptions = useMemo(
    () => suppliers.map((s) => formatSupplierOption(s)),
    [suppliers]
  );
  const selectedSupplier = useMemo(
    () => suppliers.find((s) => String(s.id) === String(form.supplier_id)) || null,
    [suppliers, form.supplier_id]
  );

  const { data: varResp } = useProductVariants(
    {
      limit: 100,
      is_active: true,
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
    },
    { enabled: true }
  );
  const variants = useMemo(
    () => extractList(varResp, ["product_variants", "variants"]),
    [varResp]
  );
  const variantOptions = useMemo(
    () =>
      variants.map((v) => ({
        value: String(v.id),
        color: v.color_hex_code || undefined,
        label: `${v.product_name || "Product"} — ${v.variant_name || v.sku || `#${v.id}`}`,
        sub: [
          v.sku ? `SKU: ${v.sku}` : null,
          v.unit_code || v.unit_name ? `Unit: ${v.unit_code || v.unit_name}` : null,
          v.active_purchase_price != null ? `Cost: ₹${v.active_purchase_price}` : null,
          v.primary_tax_rate != null ? `GST: ${v.primary_tax_rate}%` : null,
        ]
          .filter(Boolean)
          .join(" • "),
      })),
    [variants]
  );

  const totals = useMemo(
    () => computePurchaseOrderTotals(lines, form.discount_amount),
    [lines, form.discount_amount]
  );

  const handleVariantSelect = (index, variantIdStr) => {
    const picked = variants.find((v) => String(v.id) === String(variantIdStr));
    setLines((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (!picked) {
          return { ...row, variant_id: "", product_id: "", unit_id: "" };
        }
        const defaultCost =
          picked.active_purchase_price ?? picked.active_cost_price ?? Number(row.unit_cost || 0);
        const defaultTax = picked.primary_tax_rate ?? Number(row.tax_rate || 0);
        return {
          ...row,
          product_id: String(picked.product_id),
          variant_id: String(picked.id),
          unit_id: picked.unit_id ? String(picked.unit_id) : "",
          sku: picked.sku || picked.variant_code || "",
          product_name: picked.product_name || "",
          variant_name: picked.variant_name || "",
          unit_cost: String(defaultCost),
          tax_rate: String(defaultTax),
        };
      })
    );
  };

  const handleLineChange = (index, field, val) => {
    setLines((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: val } : row))
    );
  };

  const handleAddLine = () => setLines((prev) => [...prev, createEmptyLine()]);
  const handleRemoveLine = (index) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.supplier_id) {
      setError("Please select a supplier for this purchase order.");
      return;
    }

    const validItems = lines.filter((l) => l.product_id && l.variant_id && Number(l.ordered_quantity) > 0);
    if (validItems.length === 0) {
      setError("Add at least one valid product variant line with positive quantity.");
      return;
    }

    const mappedItems = validItems.map((l) => {
      const calc = computePurchaseOrderLine(l);
      return {
        product_id: Number(l.product_id),
        variant_id: Number(l.variant_id),
        ...(l.unit_id ? { unit_id: Number(l.unit_id) } : {}),
        ...(l.sku ? { sku: l.sku } : {}),
        ...(l.product_name ? { product_name: l.product_name } : {}),
        variant_name: l.variant_name || null,
        ordered_quantity: Number(l.ordered_quantity),
        unit_cost: Number(l.unit_cost || 0),
        discount_amount: Number(l.discount_amount || 0),
        tax_rate: Number(l.tax_rate || 0),
        tax_amount: calc.taxAmount,
        line_total: calc.lineTotal,
        remarks: l.remarks?.trim() || null,
      };
    });

    const payload = isEdit
      ? {
          supplier_id: Number(form.supplier_id),
          order_date: form.order_date || undefined,
          expected_delivery_date: form.expected_delivery_date || undefined,
          supplier_reference: form.supplier_reference?.trim() || null,
          ...(form.discount_amount !== ""
            ? { discount_amount: Number(form.discount_amount) }
            : {}),
          notes: form.notes?.trim() || null,
          items: mappedItems,
        }
      : {
          ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
          ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
          supplier_id: Number(form.supplier_id),
          order_date: form.order_date || undefined,
          expected_delivery_date: form.expected_delivery_date || undefined,
          supplier_reference: form.supplier_reference?.trim() || null,
          order_status: form.order_status,
          ...(form.discount_amount !== ""
            ? { discount_amount: Number(form.discount_amount) }
            : {}),
          notes: form.notes?.trim() || null,
          items: mappedItems,
        };

    await onSubmit?.(payload, () => {
      if (handleClose) handleClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      {!isEmbeddedPage && (
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-500/10 via-violet-500/5 to-transparent border-b border-base-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-base-content">
                  {isEdit ? "Edit Purchase Order" : "Create Purchase Order"}
                </h3>
                {isEdit && initialData?.order_no ? (
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                    {initialData.order_no}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200/60">
                    <Lock className="w-3 h-3" /> Auto PO Number
                  </span>
                )}
              </div>
              <p className="text-xs text-base-content/60">
                Raise purchase requisition with supplier rate, GST & delivery schedule
              </p>
            </div>
          </div>
          {handleClose && (
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-ghost btn-sm btn-circle text-base-content/60"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <div className="p-6 overflow-y-auto space-y-6 flex-1">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Header Fields */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {canSelectCompany && !isEdit && (
            <CompanySelect
              value={form.company_id}
              onChange={(val) => setForm((p) => ({ ...p, company_id: val, supplier_id: "", branch_id: "" }))}
              label="Company"
            />
          )}

          {!isEdit && (
            <div>
              <FormSelect
                label="Receiving Branch"
                value={form.branch_id}
                onChange={(val) => setForm((p) => ({ ...p, branch_id: val }))}
                options={branchOptions}
                placeholder="Default Main Branch"
                size="sm"
              />
            </div>
          )}

          <div className={!canSelectCompany || isEdit ? "md:col-span-2" : ""}>
            <FormSelect
              label="Supplier / Vendor"
              value={form.supplier_id}
              onChange={(val) => setForm((p) => ({ ...p, supplier_id: val }))}
              options={supplierOptions}
              placeholder="Select active supplier..."
              searchPlaceholder="Search name, code or phone..."
              searchable
              required
              size="sm"
            />
            {selectedSupplier && (
              <p className="text-[11px] text-base-content/60 font-mono mt-1 px-1 truncate">
                {selectedSupplier.supplier_code}
                {selectedSupplier.phone ? ` • Ph: ${selectedSupplier.phone}` : ""}
                {selectedSupplier.gstin ? ` • GSTIN: ${selectedSupplier.gstin}` : ""}
              </p>
            )}
          </div>

          <DatePicker
            label="Order Date"
            value={form.order_date}
            onChange={(val) => setForm((p) => ({ ...p, order_date: val }))}
            size="sm"
          />

          <DatePicker
            label="Expected Delivery"
            value={form.expected_delivery_date}
            onChange={(val) => setForm((p) => ({ ...p, expected_delivery_date: val }))}
            placeholder="Optional ETA..."
            size="sm"
          />

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Supplier Reference / Quote #
            </label>
            <input
              type="text"
              value={form.supplier_reference}
              onChange={(e) => setForm((p) => ({ ...p, supplier_reference: e.target.value }))}
              placeholder="e.g. QT-2026-884"
              className="input input-bordered input-sm w-full rounded-xl"
            />
          </div>

          {!isEdit && (
            <div>
              <FormSelect
                label="Initial Status"
                value={form.order_status}
                onChange={(val) => setForm((p) => ({ ...p, order_status: val }))}
                options={[
                  { value: PURCHASE_ORDER_STATUSES.DRAFT, label: "Save as Draft" },
                  { value: PURCHASE_ORDER_STATUSES.SENT, label: "Mark as Sent to Vendor" },
                  { value: PURCHASE_ORDER_STATUSES.APPROVED, label: "Approve Immediately" },
                ]}
                size="sm"
              />
            </div>
          )}

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Header Discount Override (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.discount_amount}
              onChange={(e) => setForm((p) => ({ ...p, discount_amount: e.target.value }))}
              placeholder="Auto-sum from lines"
              className="input input-bordered input-sm w-full rounded-xl"
            />
          </div>

          <div className="md:col-span-3">
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Notes / Mill Instructions
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Dyeing specs, packing notes, freight terms..."
              className="textarea textarea-bordered w-full rounded-xl text-sm"
            />
          </div>
        </div>

        {/* Order Line Items (Spacious Card-Rows) */}
        <div className="rounded-2xl border border-base-300 bg-base-200/25">
          <div className="px-4 py-3 bg-base-200/60 border-b border-base-200 rounded-t-2xl flex items-center justify-between">
            <div>
              <h4 className="text-sm font-extrabold text-base-content">
                Order Line Items ({lines.length})
              </h4>
              <p className="text-[11px] text-base-content/55">
                Pick SKU variants; purchase cost & GST % auto-populate from Variant Master
              </p>
            </div>
            <Button type="button" variant="outline" size="xs" icon={Plus} onClick={handleAddLine}>
              Add Line
            </Button>
          </div>

          <div className="p-3 sm:p-4 space-y-3">
            {lines.map((line, index) => {
              const calc = computePurchaseOrderLine(line);
              return (
                <div
                  key={line.key}
                  className="rounded-2xl border border-base-300 bg-base-100 p-3.5 sm:p-4 shadow-2xs space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="shrink-0 w-7 h-7 rounded-xl bg-primary/10 text-primary font-mono text-xs font-black flex items-center justify-center">
                        #{index + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <FormSelect
                          value={line.variant_id}
                          onChange={(val) => handleVariantSelect(index, val)}
                          options={variantOptions}
                          placeholder="Search & select product / SKU variant..."
                          searchPlaceholder="Search by product, variant, or SKU..."
                          searchable
                          size="sm"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
                          Line Total (Tax {formatCurrency(calc.taxAmount)})
                        </span>
                        <span className="text-sm font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                          {formatCurrency(calc.lineTotal)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(index)}
                        disabled={lines.length <= 1}
                        className="btn btn-ghost btn-xs btn-circle text-rose-500 disabled:opacity-30"
                        title="Remove line"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-base-200/70">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        Qty *
                      </label>
                      <input
                        type="number"
                        min="0.001"
                        step="any"
                        value={line.ordered_quantity}
                        onChange={(e) =>
                          handleLineChange(index, "ordered_quantity", e.target.value)
                        }
                        className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums font-semibold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        Unit Cost (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.unit_cost}
                        onChange={(e) => handleLineChange(index, "unit_cost", e.target.value)}
                        className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums font-semibold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        Discount (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.discount_amount}
                        onChange={(e) =>
                          handleLineChange(index, "discount_amount", e.target.value)
                        }
                        className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        GST (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={line.tax_rate}
                        onChange={(e) => handleLineChange(index, "tax_rate", e.target.value)}
                        className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        Item Remarks
                      </label>
                      <input
                        type="text"
                        value={line.remarks}
                        onChange={(e) => handleLineChange(index, "remarks", e.target.value)}
                        placeholder="Optional note..."
                        className="input input-bordered input-sm w-full rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Summary Strip */}
        <div className="flex flex-wrap items-center justify-end gap-6 p-4 rounded-2xl bg-gradient-to-r from-indigo-500/5 via-violet-500/5 to-transparent border border-indigo-200/50 dark:border-indigo-800/40">
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
              Subtotal
            </span>
            <span className="text-sm font-bold text-base-content tabular-nums">
              {formatCurrency(totals.subtotal)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
              Discount
            </span>
            <span className="text-sm font-bold text-amber-600 tabular-nums">
              -{formatCurrency(totals.discount_amount)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
              Est. Tax
            </span>
            <span className="text-sm font-bold text-base-content tabular-nums">
              {formatCurrency(totals.tax_amount)}
            </span>
          </div>
          <div className="h-8 w-px bg-base-300 hidden sm:block" />
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
              PO Grand Total
            </span>
            <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
              {formatCurrency(totals.grand_total)}
            </span>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2 shrink-0">
        {handleClose && (
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          {isEdit ? "Update Purchase Order" : "Save Purchase Order"}
        </Button>
      </div>
    </form>
  );
}
