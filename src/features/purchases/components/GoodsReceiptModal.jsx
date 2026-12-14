import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  X,
  PackageCheck,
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
import { usePurchaseOrders } from "../hooks/usePurchaseOrders.js";
import { useAllStockLocations, useBranchesByCompany } from "../hooks/usePurchaseLookups.js";
import {
  extractList,
  formatCurrency,
  formatSupplierOption,
  roundQty,
  todayIsoDate,
} from "../utils/purchaseHelper.js";

const buildInitialGrnItems = (initialData, sourcePurchaseOrder) => {
  if (initialData?.items?.length) {
    return initialData.items.map((it, idx) => ({
      key: `grn-edit-${it.id || idx}`,
      purchase_order_item_id: it.purchase_order_item_id ? String(it.purchase_order_item_id) : "",
      product_id: String(it.product_id),
      variant_id: String(it.variant_id),
      unit_id: it.unit_id ? String(it.unit_id) : "",
      label: `${it.product_name || "Item"}${it.variant_name ? ` — ${it.variant_name}` : ""}`,
      received_quantity: String(it.received_quantity ?? 1),
      accepted_quantity: String(it.accepted_quantity ?? it.received_quantity ?? 1),
      rejected_quantity: String(it.rejected_quantity ?? 0),
      unit_cost: String(it.unit_cost ?? 0),
      rejection_reason: it.rejection_reason || "",
    }));
  }

  if (sourcePurchaseOrder?.items?.length) {
    const pendingItems = sourcePurchaseOrder.items.filter(
      (it) => Number(it.pending_quantity ?? it.ordered_quantity - (it.received_quantity || 0)) > 0
    );
    const list = pendingItems.length > 0 ? pendingItems : sourcePurchaseOrder.items;
    return list.map((it, idx) => {
      const rem = roundQty(
        it.pending_quantity ?? Math.max(0, Number(it.ordered_quantity) - Number(it.received_quantity || 0))
      );
      const qtyStr = String(rem > 0 ? rem : it.ordered_quantity);
      return {
        key: `po-line-${it.id || idx}`,
        purchase_order_item_id: String(it.id),
        product_id: String(it.product_id),
        variant_id: String(it.variant_id),
        unit_id: it.unit_id ? String(it.unit_id) : "",
        label: `${it.product_name || "Item"}${it.variant_name ? ` — ${it.variant_name}` : ""}`,
        received_quantity: qtyStr,
        accepted_quantity: qtyStr,
        rejected_quantity: "0",
        unit_cost: String(it.unit_cost ?? 0),
        rejection_reason: "",
      };
    });
  }

  return [
    {
      key: `grn-new-${Date.now()}`,
      purchase_order_item_id: "",
      product_id: "",
      variant_id: "",
      unit_id: "",
      label: "",
      received_quantity: "1",
      accepted_quantity: "1",
      rejected_quantity: "0",
      unit_cost: "0",
      rejection_reason: "",
    },
  ];
};

export default function GoodsReceiptModal(props) {
  const { isOpen = false, initialData = null, sourcePurchaseOrder = null, onClose } = props;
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
        <GoodsReceiptFormBody
          key={
            initialData?.id
              ? `edit-grn-${initialData.id}`
              : `new-grn-${sourcePurchaseOrder?.id || "blank"}-${props.defaultCompanyId || ""}`
          }
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

export function GoodsReceiptFormBody({
  initialData = null,
  sourcePurchaseOrder = null,
  defaultCompanyId = "",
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
        purchase_order_id: initialData.purchase_order_id ? String(initialData.purchase_order_id) : "",
        stock_location_id: initialData.stock_location_id ? String(initialData.stock_location_id) : "",
        receipt_date: initialData.receipt_date || todayIsoDate(),
        supplier_delivery_reference: initialData.supplier_delivery_reference || "",
        notes: initialData.notes || "",
        post_immediately: false,
      };
    }
    if (sourcePurchaseOrder) {
      return {
        company_id: String(sourcePurchaseOrder.company_id || userCompanyId || defaultCompanyId || ""),
        branch_id: sourcePurchaseOrder.branch_id ? String(sourcePurchaseOrder.branch_id) : "",
        supplier_id: String(sourcePurchaseOrder.supplier_id || ""),
        purchase_order_id: String(sourcePurchaseOrder.id),
        stock_location_id: "",
        receipt_date: todayIsoDate(),
        supplier_delivery_reference: "",
        notes: "",
        post_immediately: true,
      };
    }
    return {
      company_id: String(defaultCompanyId || userCompanyId || ""),
      branch_id: "",
      supplier_id: "",
      purchase_order_id: "",
      stock_location_id: "",
      receipt_date: todayIsoDate(),
      supplier_delivery_reference: "",
      notes: "",
      post_immediately: false,
    };
  });

  const [lines, setLines] = useState(() => buildInitialGrnItems(initialData, sourcePurchaseOrder));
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

  const { data: locationsResp } = useAllStockLocations(
    {
      is_active: true,
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
    },
    { enabled: true }
  );
  const stockLocations = useMemo(
    () => extractList(locationsResp, ["stock_locations"]),
    [locationsResp]
  );
  const locationOptions = useMemo(
    () =>
      stockLocations.map((loc) => ({
        value: String(loc.id),
        label: loc.location_name,
        sub: `${loc.location_code || ""} • ${loc.location_type || "warehouse"}${
          loc.is_default ? " (Default)" : ""
        }`,
      })),
    [stockLocations]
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

  const { data: poResp } = usePurchaseOrders({
    limit: 50,
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
    ...(form.supplier_id ? { supplier_id: Number(form.supplier_id) } : {}),
  });
  const purchaseOrders = useMemo(
    () =>
      extractList(poResp, ["purchase_orders"]).filter((po) =>
        ["approved", "partially_received", "sent"].includes(po.order_status)
      ),
    [poResp]
  );
  const poOptions = useMemo(
    () => [
      { value: "", label: "Direct Receipt (No PO)" },
      ...purchaseOrders.map((po) => ({
        value: String(po.id),
        label: `${po.order_no} — ${po.supplier_name || ""}`,
        sub: `${po.order_status} • ${formatCurrency(po.grand_total)}`,
      })),
    ],
    [purchaseOrders]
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
        sub: `SKU: ${v.sku || "N/A"} • Unit: ${v.unit_code || v.unit_name || "PCS"} • ₹${
          v.active_purchase_price ?? v.active_cost_price ?? 0
        }`,
      })),
    [variants]
  );

  const handleVariantSelect = (index, variantIdStr) => {
    const picked = variants.find((v) => String(v.id) === String(variantIdStr));
    setLines((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (!picked) return { ...row, variant_id: "", product_id: "", unit_id: "" };
        return {
          ...row,
          product_id: String(picked.product_id),
          variant_id: String(picked.id),
          unit_id: picked.unit_id ? String(picked.unit_id) : "",
          unit_cost: String(picked.active_purchase_price ?? picked.active_cost_price ?? 0),
        };
      })
    );
  };

  const handleQtyChange = (index, field, val) => {
    setLines((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const next = { ...row, [field]: val };
        if (field === "received_quantity" || field === "rejected_quantity") {
          const rec = Number(field === "received_quantity" ? val : row.received_quantity) || 0;
          const rej = Number(field === "rejected_quantity" ? val : row.rejected_quantity) || 0;
          next.accepted_quantity = String(Math.max(0, roundQty(rec - rej)));
        }
        return next;
      })
    );
  };

  const handleAddLine = () => {
    setLines((prev) => [
      ...prev,
      {
        key: `grn-line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        purchase_order_item_id: "",
        product_id: "",
        variant_id: "",
        unit_id: "",
        label: "",
        received_quantity: "1",
        accepted_quantity: "1",
        rejected_quantity: "0",
        unit_cost: "0",
        rejection_reason: "",
      },
    ]);
  };

  const handleRemoveLine = (index) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.supplier_id) {
      setError("Please select a supplier.");
      return;
    }
    if (!form.stock_location_id) {
      setError("Please select a destination stock warehouse / shop location.");
      return;
    }

    const validItems = lines.filter((l) => l.product_id && l.variant_id && Number(l.received_quantity) > 0);
    if (validItems.length === 0) {
      setError("Add at least one received variant line with quantity > 0.");
      return;
    }

    for (const item of validItems) {
      const rec = Number(item.received_quantity || 0);
      const acc = Number(item.accepted_quantity || 0);
      const rej = Number(item.rejected_quantity || 0);
      if (acc + rej > rec) {
        setError("Accepted + Rejected quantity cannot exceed Received quantity.");
        return;
      }
    }

    const mappedItems = validItems.map((l) => ({
      ...(l.purchase_order_item_id ? { purchase_order_item_id: Number(l.purchase_order_item_id) } : {}),
      product_id: Number(l.product_id),
      variant_id: Number(l.variant_id),
      ...(l.unit_id ? { unit_id: Number(l.unit_id) } : {}),
      received_quantity: Number(l.received_quantity),
      accepted_quantity: Number(l.accepted_quantity),
      rejected_quantity: Number(l.rejected_quantity || 0),
      unit_cost: Number(l.unit_cost || 0),
      rejection_reason: l.rejection_reason?.trim() || null,
    }));

    const payload = isEdit
      ? {
          purchase_order_id: form.purchase_order_id ? Number(form.purchase_order_id) : null,
          stock_location_id: Number(form.stock_location_id),
          receipt_date: form.receipt_date || undefined,
          supplier_delivery_reference: form.supplier_delivery_reference?.trim() || null,
          notes: form.notes?.trim() || null,
          items: mappedItems,
        }
      : {
          ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
          ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
          supplier_id: Number(form.supplier_id),
          purchase_order_id: form.purchase_order_id ? Number(form.purchase_order_id) : null,
          stock_location_id: Number(form.stock_location_id),
          receipt_date: form.receipt_date || undefined,
          supplier_delivery_reference: form.supplier_delivery_reference?.trim() || null,
          notes: form.notes?.trim() || null,
          post_immediately: Boolean(form.post_immediately),
          items: mappedItems,
        };

    await onSubmit?.(payload, () => {
      if (handleClose) handleClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      {!isEmbeddedPage && (
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-b border-base-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-md">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-base-content">
                  {isEdit ? "Edit Goods Receipt Note" : "Record Goods Receipt (GRN)"}
                </h3>
                {isEdit && initialData?.grn_number ? (
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                    {initialData.grn_number}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/60">
                    <Lock className="w-3 h-3" /> Auto GRN Number
                  </span>
                )}
              </div>
              <p className="text-xs text-base-content/60">
                Inspect inward stock quantities (accepted vs rejected) and post to inventory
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {canSelectCompany && !isEdit && !sourcePurchaseOrder && (
            <CompanySelect
              value={form.company_id}
              onChange={(val) =>
                setForm((p) => ({
                  ...p,
                  company_id: val,
                  supplier_id: "",
                  branch_id: "",
                  stock_location_id: "",
                }))
              }
              label="Company"
            />
          )}

          {!isEdit && (
            <FormSelect
              label="Branch"
              value={form.branch_id}
              onChange={(val) => setForm((p) => ({ ...p, branch_id: val }))}
              options={branchOptions}
              placeholder="Default Main Branch"
              size="sm"
            />
          )}

          <div>
            <FormSelect
              label="Supplier"
              value={form.supplier_id}
              onChange={(val) => setForm((p) => ({ ...p, supplier_id: val }))}
              options={supplierOptions}
              placeholder="Select supplier..."
              searchPlaceholder="Search name, code or phone..."
              disabled={isEdit || Boolean(sourcePurchaseOrder)}
              searchable
              required
              size="sm"
            />
            {selectedSupplier?.phone && (
              <p className="text-[11px] text-base-content/60 font-mono mt-1 px-1 truncate">
                {selectedSupplier.supplier_code} • Ph: {selectedSupplier.phone}
              </p>
            )}
          </div>

          <FormSelect
            label="Destination Stock Location"
            value={form.stock_location_id}
            onChange={(val) => setForm((p) => ({ ...p, stock_location_id: val }))}
            options={locationOptions}
            placeholder="Select Warehouse / Shop..."
            searchable
            required
            size="sm"
          />

          <FormSelect
            label="Linked Purchase Order"
            value={form.purchase_order_id}
            onChange={(val) => setForm((p) => ({ ...p, purchase_order_id: val }))}
            options={poOptions}
            disabled={Boolean(sourcePurchaseOrder)}
            searchable
            size="sm"
          />

          <DatePicker
            label="Receipt Date"
            value={form.receipt_date}
            onChange={(val) => setForm((p) => ({ ...p, receipt_date: val }))}
            size="sm"
          />

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Challan / LR / Delivery Ref
            </label>
            <input
              type="text"
              value={form.supplier_delivery_reference}
              onChange={(e) =>
                setForm((p) => ({ ...p, supplier_delivery_reference: e.target.value }))
              }
              placeholder="e.g. DC-9921 / LR-442"
              className="input input-bordered input-sm w-full rounded-xl"
            />
          </div>

          {!isEdit && (
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-3 px-3.5 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 cursor-pointer w-full">
                <input
                  type="checkbox"
                  checked={form.post_immediately}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, post_immediately: e.target.checked }))
                  }
                  className="toggle toggle-success toggle-sm"
                />
                <div>
                  <span className="text-xs font-bold text-base-content block">
                    Post Immediately to Stock
                  </span>
                  <span className="text-[10px] text-base-content/55">
                    Adds accepted qty to warehouse balance on save
                  </span>
                </div>
              </label>
            </div>
          )}

          <div className="md:col-span-3">
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Receiving & Inspection Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Condition of bales/cartons, transporter remarks..."
              className="textarea textarea-bordered w-full rounded-xl text-sm"
            />
          </div>
        </div>

        {/* GRN QC Line Items (Spacious Card-Rows) */}
        <div className="rounded-2xl border border-base-300 bg-base-200/25">
          <div className="px-4 py-3 bg-base-200/60 border-b border-base-200 rounded-t-2xl flex items-center justify-between">
            <div>
              <h4 className="text-sm font-extrabold text-base-content">
                QC & Received Items ({lines.length})
              </h4>
              <p className="text-[11px] text-base-content/55">
                Only accepted quantities increase sellable inventory when GRN is posted
              </p>
            </div>
            {!sourcePurchaseOrder && (
              <Button type="button" variant="outline" size="xs" icon={Plus} onClick={handleAddLine}>
                Add Line
              </Button>
            )}
          </div>

          <div className="p-3 sm:p-4 space-y-3">
            {lines.map((line, index) => (
              <div
                key={line.key}
                className="rounded-2xl border border-base-300 bg-base-100 p-3.5 sm:p-4 shadow-2xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="shrink-0 w-7 h-7 rounded-xl bg-emerald-500/10 text-emerald-600 font-mono text-xs font-black flex items-center justify-center">
                      #{index + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      {line.purchase_order_item_id && line.label ? (
                        <div className="py-1.5 px-3 rounded-xl bg-base-200/70 border border-base-300 text-xs font-bold text-base-content">
                          {line.label}
                        </div>
                      ) : (
                        <FormSelect
                          value={line.variant_id}
                          onChange={(val) => handleVariantSelect(index, val)}
                          options={variantOptions}
                          placeholder="Search & select product / SKU variant..."
                          searchPlaceholder="Search by product, variant, or SKU..."
                          searchable
                          size="sm"
                        />
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveLine(index)}
                    disabled={lines.length <= 1}
                    className="btn btn-ghost btn-xs btn-circle text-rose-500 disabled:opacity-30 self-end sm:self-center"
                    title="Remove item line"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 pt-2 border-t border-base-200/70">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                      Received *
                    </label>
                    <input
                      type="number"
                      min="0.001"
                      step="any"
                      value={line.received_quantity}
                      onChange={(e) => handleQtyChange(index, "received_quantity", e.target.value)}
                      className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-emerald-600 mb-1 block">
                      Accepted
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.accepted_quantity}
                      onChange={(e) => handleQtyChange(index, "accepted_quantity", e.target.value)}
                      className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums font-bold text-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-rose-600 mb-1 block">
                      Rejected
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.rejected_quantity}
                      onChange={(e) => handleQtyChange(index, "rejected_quantity", e.target.value)}
                      className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums font-semibold text-rose-600"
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
                      onChange={(e) => handleQtyChange(index, "unit_cost", e.target.value)}
                      className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                      Rejection Reason
                    </label>
                    <input
                      type="text"
                      value={line.rejection_reason}
                      onChange={(e) => handleQtyChange(index, "rejection_reason", e.target.value)}
                      placeholder={
                        Number(line.rejected_quantity) > 0 ? "Defect / stain / mismatch..." : "Optional"
                      }
                      className="input input-bordered input-sm w-full rounded-xl"
                    />
                  </div>
                </div>
              </div>
            ))}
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
          {isEdit
            ? "Update Goods Receipt"
            : form.post_immediately
            ? "Save & Post to Stock"
            : "Save GRN as Draft"}
        </Button>
      </div>
    </form>
  );
}
