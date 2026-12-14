import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  X,
  FileText,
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
import { useGoodsReceipts } from "../hooks/useGoodsReceipts.js";
import { useBranchesByCompany } from "../hooks/usePurchaseLookups.js";
import {
  computePurchaseInvoiceLine,
  computePurchaseInvoiceTotals,
  extractList,
  formatCurrency,
  formatSupplierOption,
  roundMoney,
  todayIsoDate,
} from "../utils/purchaseHelper.js";

const buildInitialInvoiceItems = (initialData, sourceGoodsReceipt, sourcePurchaseOrder) => {
  if (initialData?.items?.length) {
    return initialData.items.map((it, idx) => ({
      key: `inv-edit-${it.id || idx}`,
      goods_receipt_item_id: it.goods_receipt_item_id ? String(it.goods_receipt_item_id) : "",
      product_id: String(it.product_id),
      variant_id: String(it.variant_id),
      unit_id: it.unit_id ? String(it.unit_id) : "",
      sku_snapshot: it.sku_snapshot || "",
      product_name_snapshot: it.product_name_snapshot || "",
      variant_name_snapshot: it.variant_name_snapshot || "",
      quantity: String(it.quantity ?? 1),
      unit_cost: String(it.unit_cost ?? 0),
      discount_amount: String(it.discount_amount ?? 0),
      tax_rate_helper: "",
      cgst_amount: String(it.cgst_amount ?? 0),
      sgst_amount: String(it.sgst_amount ?? 0),
      igst_amount: String(it.igst_amount ?? 0),
    }));
  }

  if (sourceGoodsReceipt?.items?.length) {
    return sourceGoodsReceipt.items
      .filter((it) => Number(it.accepted_quantity || it.received_quantity || 0) > 0)
      .map((it, idx) => ({
        key: `grn-inv-${it.id || idx}`,
        goods_receipt_item_id: String(it.id),
        product_id: String(it.product_id),
        variant_id: String(it.variant_id),
        unit_id: it.unit_id ? String(it.unit_id) : "",
        sku_snapshot: it.variant_code || it.product_code || "",
        product_name_snapshot: it.product_name || "",
        variant_name_snapshot: it.variant_name || "",
        quantity: String(it.accepted_quantity || it.received_quantity),
        unit_cost: String(it.unit_cost ?? 0),
        discount_amount: "0",
        tax_rate_helper: "5",
        cgst_amount: String(
          roundMoney(
            ((Number(it.accepted_quantity || it.received_quantity) * Number(it.unit_cost || 0)) *
              0.05) /
              2
          )
        ),
        sgst_amount: String(
          roundMoney(
            ((Number(it.accepted_quantity || it.received_quantity) * Number(it.unit_cost || 0)) *
              0.05) /
              2
          )
        ),
        igst_amount: "0",
      }));
  }

  if (sourcePurchaseOrder?.items?.length) {
    return sourcePurchaseOrder.items.map((it, idx) => {
      const taxRate = Number(it.tax_rate || 0);
      const taxable = Math.max(
        0,
        Number(it.ordered_quantity) * Number(it.unit_cost || 0) - Number(it.discount_amount || 0)
      );
      const halfTax = roundMoney(((taxable * taxRate) / 100) / 2);
      return {
        key: `po-inv-${it.id || idx}`,
        goods_receipt_item_id: "",
        product_id: String(it.product_id),
        variant_id: String(it.variant_id),
        unit_id: it.unit_id ? String(it.unit_id) : "",
        sku_snapshot: it.sku || "",
        product_name_snapshot: it.product_name || "",
        variant_name_snapshot: it.variant_name || "",
        quantity: String(it.ordered_quantity),
        unit_cost: String(it.unit_cost ?? 0),
        discount_amount: String(it.discount_amount ?? 0),
        tax_rate_helper: String(taxRate),
        cgst_amount: String(halfTax),
        sgst_amount: String(halfTax),
        igst_amount: "0",
      };
    });
  }

  return [
    {
      key: `inv-line-${Date.now()}`,
      goods_receipt_item_id: "",
      product_id: "",
      variant_id: "",
      unit_id: "",
      sku_snapshot: "",
      product_name_snapshot: "",
      variant_name_snapshot: "",
      quantity: "1",
      unit_cost: "0",
      discount_amount: "0",
      tax_rate_helper: "5",
      cgst_amount: "0",
      sgst_amount: "0",
      igst_amount: "0",
    },
  ];
};

export default function PurchaseInvoiceModal(props) {
  const {
    isOpen = false,
    initialData = null,
    sourceGoodsReceipt = null,
    sourcePurchaseOrder = null,
    onClose,
  } = props;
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
        className={`w-full max-w-6xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[94vh] ${cardClasses}`}
      >
        <PurchaseInvoiceFormBody
          key={
            initialData?.id
              ? `edit-inv-${initialData.id}`
              : `new-inv-${sourceGoodsReceipt?.id || sourcePurchaseOrder?.id || "blank"}-${props.defaultCompanyId || ""}`
          }
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

export function PurchaseInvoiceFormBody({
  initialData = null,
  sourceGoodsReceipt = null,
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
  const seedHeader = initialData || sourceGoodsReceipt || sourcePurchaseOrder || null;

  const [gstMode, setGstMode] = useState("intra"); // intra (CGST+SGST) | inter (IGST)
  const [form, setForm] = useState(() => {
    if (isEdit && initialData) {
      return {
        company_id: String(initialData.company_id || userCompanyId || defaultCompanyId || ""),
        branch_id: initialData.branch_id ? String(initialData.branch_id) : "",
        supplier_id: String(initialData.supplier_id || ""),
        purchase_order_id: initialData.purchase_order_id ? String(initialData.purchase_order_id) : "",
        goods_receipt_id: initialData.goods_receipt_id ? String(initialData.goods_receipt_id) : "",
        supplier_invoice_number: initialData.supplier_invoice_number || "",
        invoice_date: initialData.invoice_date || todayIsoDate(),
        due_date: initialData.due_date || "",
        discount_amount: "",
        cess_amount: String(initialData.cess_amount ?? 0),
        freight_amount: String(initialData.freight_amount ?? 0),
        other_charges: String(initialData.other_charges ?? 0),
        round_off: String(initialData.round_off ?? 0),
        notes: initialData.notes || "",
        post_immediately: false,
      };
    }
    return {
      company_id: String(seedHeader?.company_id || defaultCompanyId || userCompanyId || ""),
      branch_id: seedHeader?.branch_id ? String(seedHeader.branch_id) : "",
      supplier_id: seedHeader?.supplier_id ? String(seedHeader.supplier_id) : "",
      purchase_order_id: sourcePurchaseOrder
        ? String(sourcePurchaseOrder.id)
        : sourceGoodsReceipt?.purchase_order_id
        ? String(sourceGoodsReceipt.purchase_order_id)
        : "",
      goods_receipt_id: sourceGoodsReceipt ? String(sourceGoodsReceipt.id) : "",
      supplier_invoice_number: "",
      invoice_date: todayIsoDate(),
      due_date: "",
      discount_amount: "",
      cess_amount: "0",
      freight_amount: "0",
      other_charges: "0",
      round_off: "0",
      notes: "",
      post_immediately: true,
    };
  });

  const [lines, setLines] = useState(() =>
    buildInitialInvoiceItems(initialData, sourceGoodsReceipt, sourcePurchaseOrder)
  );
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

  const { data: poResp } = usePurchaseOrders({
    limit: 50,
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
    ...(form.supplier_id ? { supplier_id: Number(form.supplier_id) } : {}),
  });
  const poOptions = useMemo(
    () => [
      { value: "", label: "None / Direct Purchase" },
      ...extractList(poResp, ["purchase_orders"]).map((po) => ({
        value: String(po.id),
        label: `${po.order_no} (${po.supplier_name || ""})`,
      })),
    ],
    [poResp]
  );

  const { data: grnResp } = useGoodsReceipts({
    limit: 50,
    status: "posted",
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
    ...(form.supplier_id ? { supplier_id: Number(form.supplier_id) } : {}),
  });
  const grnOptions = useMemo(
    () => [
      { value: "", label: "None" },
      ...extractList(grnResp, ["goods_receipts"]).map((g) => ({
        value: String(g.id),
        label: `${g.grn_number} (${formatCurrency(g.items?.length || 0, false).replace("₹", "")} items)`,
      })),
    ],
    [grnResp]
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
          `Cost: ₹${v.active_purchase_price ?? v.active_cost_price ?? 0}`,
          v.primary_tax_rate != null ? `GST: ${v.primary_tax_rate}%` : null,
        ]
          .filter(Boolean)
          .join(" • "),
      })),
    [variants]
  );

  const applyTaxRateToLine = (row, rateOverride = undefined, modeOverride = gstMode) => {
    const rate = rateOverride !== undefined ? Number(rateOverride || 0) : Number(row.tax_rate_helper || 0);
    if (!row.tax_rate_helper && rateOverride === undefined) return row;
    const qty = Number(row.quantity || 0);
    const cost = Number(row.unit_cost || 0);
    const disc = Number(row.discount_amount || 0);
    const taxable = Math.max(0, qty * cost - disc);
    const totalTax = roundMoney((taxable * rate) / 100);
    if (modeOverride === "inter") {
      return { ...row, cgst_amount: "0", sgst_amount: "0", igst_amount: String(totalTax) };
    }
    const half = roundMoney(totalTax / 2);
    return {
      ...row,
      cgst_amount: String(half),
      sgst_amount: String(roundMoney(totalTax - half)),
      igst_amount: "0",
    };
  };

  const handleVariantSelect = (index, variantIdStr) => {
    const picked = variants.find((v) => String(v.id) === String(variantIdStr));
    setLines((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (!picked) return { ...row, variant_id: "", product_id: "", unit_id: "" };
        const cost = picked.active_purchase_price ?? picked.active_cost_price ?? 0;
        const rate = picked.primary_tax_rate ?? (Number(row.tax_rate_helper || 5) || 0);
        const updated = {
          ...row,
          product_id: String(picked.product_id),
          variant_id: String(picked.id),
          unit_id: picked.unit_id ? String(picked.unit_id) : "",
          sku_snapshot: picked.sku || picked.variant_code || "",
          product_name_snapshot: picked.product_name || "",
          variant_name_snapshot: picked.variant_name || "",
          unit_cost: String(cost),
          tax_rate_helper: String(rate),
        };
        return applyTaxRateToLine(updated, rate);
      })
    );
  };

  const handleLineChange = (index, field, val) => {
    setLines((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const next = { ...row, [field]: val };
        if (
          field === "tax_rate_helper" ||
          ((field === "quantity" || field === "unit_cost" || field === "discount_amount") &&
            next.tax_rate_helper !== "")
        ) {
          return applyTaxRateToLine(next, field === "tax_rate_helper" ? val : next.tax_rate_helper);
        }
        return next;
      })
    );
  };

  const handleGstModeToggle = (nextMode) => {
    setGstMode(nextMode);
    setLines((prev) =>
      prev.map((row) => {
        if (row.tax_rate_helper !== "") {
          return applyTaxRateToLine(row, row.tax_rate_helper, nextMode);
        }
        const totalExisting =
          Number(row.cgst_amount || 0) + Number(row.sgst_amount || 0) + Number(row.igst_amount || 0);
        if (nextMode === "inter") {
          return { ...row, cgst_amount: "0", sgst_amount: "0", igst_amount: String(roundMoney(totalExisting)) };
        }
        const half = roundMoney(totalExisting / 2);
        return {
          ...row,
          cgst_amount: String(half),
          sgst_amount: String(roundMoney(totalExisting - half)),
          igst_amount: "0",
        };
      })
    );
  };

  const handleAddLine = () => {
    setLines((prev) => [
      ...prev,
      {
        key: `inv-line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        goods_receipt_item_id: "",
        product_id: "",
        variant_id: "",
        unit_id: "",
        sku_snapshot: "",
        product_name_snapshot: "",
        variant_name_snapshot: "",
        quantity: "1",
        unit_cost: "0",
        discount_amount: "0",
        tax_rate_helper: "5",
        cgst_amount: "0",
        sgst_amount: "0",
        igst_amount: "0",
      },
    ]);
  };

  const handleRemoveLine = (index) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const totals = useMemo(() => computePurchaseInvoiceTotals(lines, form), [lines, form]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.supplier_id) {
      setError("Please select a supplier.");
      return;
    }
    if (!form.invoice_date) {
      setError("Invoice date is required.");
      return;
    }

    const validItems = lines.filter((l) => l.product_id && l.variant_id && Number(l.quantity) > 0);
    if (validItems.length === 0) {
      setError("Add at least one invoiced product variant line.");
      return;
    }

    const mappedItems = validItems.map((l) => {
      const calc = computePurchaseInvoiceLine(l);
      return {
        ...(l.goods_receipt_item_id ? { goods_receipt_item_id: Number(l.goods_receipt_item_id) } : {}),
        product_id: Number(l.product_id),
        variant_id: Number(l.variant_id),
        ...(l.unit_id ? { unit_id: Number(l.unit_id) } : {}),
        sku_snapshot: l.sku_snapshot || null,
        product_name_snapshot: l.product_name_snapshot || null,
        variant_name_snapshot: l.variant_name_snapshot || null,
        quantity: Number(l.quantity),
        unit_cost: Number(l.unit_cost || 0),
        discount_amount: Number(l.discount_amount || 0),
        taxable_amount: calc.taxable,
        cgst_amount: calc.cgst,
        sgst_amount: calc.sgst,
        igst_amount: calc.igst,
        line_total: calc.lineTotal,
      };
    });

    const payload = isEdit
      ? {
          purchase_order_id: form.purchase_order_id ? Number(form.purchase_order_id) : null,
          goods_receipt_id: form.goods_receipt_id ? Number(form.goods_receipt_id) : null,
          invoice_date: form.invoice_date,
          ...(form.due_date ? { due_date: form.due_date } : {}),
          ...(form.discount_amount !== ""
            ? { discount_amount: Number(form.discount_amount) }
            : {}),
          cess_amount: Number(form.cess_amount || 0),
          freight_amount: Number(form.freight_amount || 0),
          other_charges: Number(form.other_charges || 0),
          round_off: Number(form.round_off || 0),
          notes: form.notes?.trim() || null,
          items: mappedItems,
        }
      : {
          ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
          ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
          supplier_id: Number(form.supplier_id),
          purchase_order_id: form.purchase_order_id ? Number(form.purchase_order_id) : null,
          goods_receipt_id: form.goods_receipt_id ? Number(form.goods_receipt_id) : null,
          invoice_date: form.invoice_date,
          ...(form.due_date ? { due_date: form.due_date } : {}),
          ...(form.discount_amount !== ""
            ? { discount_amount: Number(form.discount_amount) }
            : {}),
          cess_amount: Number(form.cess_amount || 0),
          freight_amount: Number(form.freight_amount || 0),
          other_charges: Number(form.other_charges || 0),
          round_off: Number(form.round_off || 0),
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
        <div className="px-6 py-4 bg-gradient-to-r from-violet-500/10 via-purple-500/5 to-transparent border-b border-base-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-md">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-base-content">
                  {isEdit ? "Edit Purchase Invoice" : "Record Purchase Invoice"}
                </h3>
                {isEdit && initialData?.invoice_number ? (
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
                    {initialData.invoice_number}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 border border-violet-200/60">
                    <Lock className="w-3 h-3" /> Auto Voucher No
                  </span>
                )}
              </div>
              <p className="text-xs text-base-content/60">
                Book GST supplier tax invoice and credit Accounts Payable ledger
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

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {canSelectCompany && !isEdit && !seedHeader && (
            <CompanySelect
              value={form.company_id}
              onChange={(val) => setForm((p) => ({ ...p, company_id: val, supplier_id: "", branch_id: "" }))}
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

          <div className="md:col-span-2">
            <FormSelect
              label="Supplier"
              value={form.supplier_id}
              onChange={(val) => setForm((p) => ({ ...p, supplier_id: val }))}
              options={supplierOptions}
              disabled={isEdit || Boolean(sourceGoodsReceipt || sourcePurchaseOrder)}
              placeholder="Select supplier..."
              searchPlaceholder="Search name, code or phone..."
              searchable
              required
              size="sm"
            />
            {selectedSupplier?.phone && (
              <p className="text-[11px] text-base-content/60 font-mono mt-1 px-1 truncate">
                {selectedSupplier.supplier_code} • Ph: {selectedSupplier.phone}
                {selectedSupplier.gstin ? ` • GSTIN: ${selectedSupplier.gstin}` : ""}
              </p>
            )}
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Vendor Bill No
            </label>
            <div className="w-full h-8 px-3 rounded-xl border border-base-300 bg-base-200/55 text-xs font-mono font-bold flex items-center justify-between gap-2 select-none">
              {isEdit && form.supplier_invoice_number ? (
                <span className="text-primary truncate">{form.supplier_invoice_number}</span>
              ) : (
                <span className="text-base-content/55 font-sans font-semibold truncate">
                  Auto-generated
                </span>
              )}
              <Lock className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
            </div>
          </div>

          <DatePicker
            label="Invoice Date"
            required
            value={form.invoice_date}
            onChange={(val) => setForm((p) => ({ ...p, invoice_date: val }))}
            size="sm"
          />

          <DatePicker
            label="Due Date"
            value={form.due_date}
            onChange={(val) => setForm((p) => ({ ...p, due_date: val }))}
            placeholder="Optional due date..."
            size="sm"
          />

          <FormSelect
            label="Linked PO"
            value={form.purchase_order_id}
            onChange={(val) => setForm((p) => ({ ...p, purchase_order_id: val }))}
            options={poOptions}
            searchable
            size="sm"
          />

          <FormSelect
            label="Linked GRN"
            value={form.goods_receipt_id}
            onChange={(val) => setForm((p) => ({ ...p, goods_receipt_id: val }))}
            options={grnOptions}
            searchable
            size="sm"
          />

          {!isEdit && (
            <div className="md:col-span-2 flex items-end pb-0.5">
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
                    Post to Supplier Ledger Immediately
                  </span>
                  <span className="text-[10px] text-base-content/55">
                    Creates payable credit in supplier transactions
                  </span>
                </div>
              </label>
            </div>
          )}
        </div>

        {/* GST Mode Switcher + Card-Row Line Items (No horizontal clipping or hidden fields) */}
        <div className="rounded-2xl border border-base-300 bg-base-200/25">
          <div className="px-4 py-3 bg-base-200/60 border-b border-base-200 rounded-t-2xl flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-base-content">
                Tax Invoice Items ({lines.length})
              </h4>
              <p className="text-[11px] text-base-content/55">
                Pick SKU variants; GST % automatically splits CGST+SGST or IGST with zero hidden columns
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="join bg-base-100 border border-base-300 rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => handleGstModeToggle("intra")}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                    gstMode === "intra" ? "bg-primary text-primary-content" : "text-base-content/60"
                  }`}
                >
                  CGST + SGST
                </button>
                <button
                  type="button"
                  onClick={() => handleGstModeToggle("inter")}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                    gstMode === "inter" ? "bg-primary text-primary-content" : "text-base-content/60"
                  }`}
                >
                  IGST
                </button>
              </div>
              <Button type="button" variant="outline" size="xs" icon={Plus} onClick={handleAddLine}>
                Add Line
              </Button>
            </div>
          </div>

          <div className="p-3 sm:p-4 space-y-3">
            {lines.map((line, index) => {
              const calc = computePurchaseInvoiceLine(line);
              return (
                <div
                  key={line.key}
                  className="rounded-2xl border border-base-300 bg-base-100 p-3.5 sm:p-4 shadow-2xs space-y-3"
                >
                  {/* Top Row: Index + Full-Width Product Variant Picker + Line Total + Remove */}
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
                          Line Total
                        </span>
                        <span className="text-sm font-black text-violet-600 dark:text-violet-400 tabular-nums">
                          {formatCurrency(calc.lineTotal)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(index)}
                        disabled={lines.length <= 1}
                        className="btn btn-ghost btn-xs btn-circle text-rose-500 disabled:opacity-30"
                        title="Remove item line"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Row: All Numeric Fields Clearly Labeled & Always Visible */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-2 border-t border-base-200/70">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        Qty *
                      </label>
                      <input
                        type="number"
                        min="0.001"
                        step="any"
                        value={line.quantity}
                        onChange={(e) => handleLineChange(index, "quantity", e.target.value)}
                        className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums font-semibold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        Cost (₹)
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
                        Disc (₹)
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
                        value={line.tax_rate_helper}
                        onChange={(e) =>
                          handleLineChange(index, "tax_rate_helper", e.target.value)
                        }
                        placeholder="%"
                        className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        CGST (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.cgst_amount}
                        onChange={(e) => handleLineChange(index, "cgst_amount", e.target.value)}
                        className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        SGST (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.sgst_amount}
                        onChange={(e) => handleLineChange(index, "sgst_amount", e.target.value)}
                        className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-base-content/55 mb-1 block">
                        IGST (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.igst_amount}
                        onChange={(e) => handleLineChange(index, "igst_amount", e.target.value)}
                        className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
                      />
                    </div>
                    <div className="flex flex-col justify-center items-end rounded-xl bg-base-200/50 px-2.5 py-1.5">
                      <span className="text-[10px] font-bold uppercase text-base-content/50">
                        Taxable
                      </span>
                      <span className="text-xs font-bold tabular-nums">
                        {formatCurrency(calc.taxable)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Additional Charges & Notes */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-base-content/60 mb-1 block">
              Cess (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.cess_amount}
              onChange={(e) => setForm((p) => ({ ...p, cess_amount: e.target.value }))}
              className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-base-content/60 mb-1 block">
              Freight / Transport (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.freight_amount}
              onChange={(e) => setForm((p) => ({ ...p, freight_amount: e.target.value }))}
              className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-base-content/60 mb-1 block">
              Other Charges (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.other_charges}
              onChange={(e) => setForm((p) => ({ ...p, other_charges: e.target.value }))}
              className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-base-content/60 mb-1 block">
              Round Off (+/- ₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.round_off}
              onChange={(e) => setForm((p) => ({ ...p, round_off: e.target.value }))}
              className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-base-content/60 mb-1 block">
              Header Discount (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.discount_amount}
              onChange={(e) => setForm((p) => ({ ...p, discount_amount: e.target.value }))}
              placeholder="Auto"
              className="input input-bordered input-sm w-full rounded-xl text-left tabular-nums"
            />
          </div>
        </div>

        {/* Summary Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-violet-500/5 via-purple-500/5 to-transparent border border-violet-200/50 dark:border-violet-800/40">
          <input
            type="text"
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Remarks / LR tracking details..."
            className="input input-bordered input-sm rounded-xl flex-1 min-w-[220px]"
          />
          <div className="flex flex-wrap items-center gap-5">
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-base-content/50 block">
                Taxable
              </span>
              <span className="text-sm font-bold tabular-nums">
                {formatCurrency(totals.taxable_amount)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-base-content/50 block">
                Total GST
              </span>
              <span className="text-sm font-bold tabular-nums">
                {formatCurrency(totals.cgst_amount + totals.sgst_amount + totals.igst_amount)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-violet-600 dark:text-violet-400 block">
                Invoice Grand Total
              </span>
              <span className="text-xl font-black text-violet-600 dark:text-violet-400 tabular-nums">
                {formatCurrency(totals.grand_total)}
              </span>
            </div>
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
            ? "Update Invoice"
            : form.post_immediately
            ? "Save & Post to Ledger"
            : "Save Invoice Draft"}
        </Button>
      </div>
    </form>
  );
}
