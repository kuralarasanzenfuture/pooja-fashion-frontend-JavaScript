import { useState, useMemo } from "react";
import { X, RotateCcw, Lock, Save, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { usePurchaseInvoice, usePurchaseInvoices } from "../hooks/usePurchaseInvoices.js";
import { useAllStockLocations } from "../hooks/usePurchaseLookups.js";
import {
  PURCHASE_RETURN_SETTLEMENT_TYPES,
  RETURN_SETTLEMENT_LABELS,
  extractEntity,
  extractList,
  formatCurrency,
  roundMoney,
  todayIsoDate,
} from "../utils/purchaseHelper.js";

export default function PurchaseReturnModal(props) {
  const { isOpen = false, sourceInvoice = null, initialData = null, onClose } = props;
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
        className={`w-full max-w-4xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <PurchaseReturnFormBody
          key={
            initialData?.id
              ? `edit-ret-${initialData.id}`
              : `new-ret-${sourceInvoice?.id || "pick"}-${props.defaultCompanyId || ""}`
          }
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function PurchaseReturnFormBody({
  sourceInvoice = null,
  initialData = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState(
    sourceInvoice?.id
      ? String(sourceInvoice.id)
      : initialData?.purchase_invoice_id
      ? String(initialData.purchase_invoice_id)
      : ""
  );

  const { data: invListResp } = usePurchaseInvoices(
    {
      limit: 50,
      ...(defaultCompanyId ? { company_id: Number(defaultCompanyId) } : {}),
    },
    { enabled: !sourceInvoice && !isEdit }
  );
  const selectableInvoices = useMemo(
    () =>
      extractList(invListResp, ["purchase_invoices"]).filter((inv) =>
        ["posted", "partially_paid", "paid"].includes(inv.status)
      ),
    [invListResp]
  );

  const { data: loadedInvResp } = usePurchaseInvoice(selectedInvoiceId, {
    enabled: Boolean(selectedInvoiceId) && (!sourceInvoice || !Array.isArray(sourceInvoice.items)),
  });
  const resolvedInvoice = useMemo(() => {
    if (sourceInvoice && Array.isArray(sourceInvoice.items)) return sourceInvoice;
    return extractEntity(loadedInvResp) || null;
  }, [sourceInvoice, loadedInvResp]);

  const activeCompanyId =
    resolvedInvoice?.company_id || initialData?.company_id || defaultCompanyId || "";

  const { data: locationsResp } = useAllStockLocations(
    {
      is_active: true,
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
    },
    { enabled: true }
  );
  const locationOptions = useMemo(
    () => [
      { value: "", label: "Default Stock Location" },
      ...extractList(locationsResp, ["stock_locations"]).map((l) => ({
        value: String(l.id),
        label: `${l.location_name} (${l.location_code || ""})`,
      })),
    ],
    [locationsResp]
  );

  const [form, setForm] = useState(() => ({
    supplier_credit_note_number: initialData?.supplier_credit_note_number || "",
    return_date: initialData?.return_date || todayIsoDate(),
    settlement_type:
      initialData?.settlement_type || PURCHASE_RETURN_SETTLEMENT_TYPES.SUPPLIER_CREDIT,
    stock_location_id: "",
    deduct_stock: true,
    post_immediately: true,
    reason: initialData?.reason || "",
  }));

  // Map invoice item id -> return qty
  const [returnQtyMap, setReturnQtyMap] = useState(() => {
    if (isEdit && Array.isArray(initialData?.items)) {
      const m = {};
      initialData.items.forEach((it) => {
        m[String(it.purchase_invoice_item_id)] = String(it.quantity);
      });
      return m;
    }
    return {};
  });
  const [error, setError] = useState("");

  const invoiceItems = useMemo(() => resolvedInvoice?.items || [], [resolvedInvoice]);

  const computedSummary = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    const prepared = [];

    for (const invItem of invoiceItems) {
      const qty = Number(returnQtyMap[String(invItem.id)] || 0);
      if (!(qty > 0)) continue;
      const origQty = Math.max(1, Number(invItem.quantity || 1));
      const unitCost = Number(invItem.unit_cost || 0);
      const origItemTax =
        Number(invItem.cgst_amount || 0) +
        Number(invItem.sgst_amount || 0) +
        Number(invItem.igst_amount || 0);
      const lineSub = roundMoney(qty * unitCost);
      const lineTax = roundMoney((origItemTax * qty) / origQty);
      const lineTotal = roundMoney(lineSub + lineTax);
      subtotal += lineSub;
      tax += lineTax;
      prepared.push({
        purchase_invoice_item_id: Number(invItem.id),
        product_id: Number(invItem.product_id),
        variant_id: Number(invItem.variant_id),
        quantity: qty,
        unit_cost: unitCost,
        tax_amount: lineTax,
        line_total: lineTotal,
      });
    }

    return {
      prepared,
      subtotal: roundMoney(subtotal),
      tax: roundMoney(tax),
      grandTotal: roundMoney(subtotal + tax),
    };
  }, [invoiceItems, returnQtyMap]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedInvoiceId) {
      setError("Please select a posted Purchase Invoice to return against.");
      return;
    }
    if (computedSummary.prepared.length === 0) {
      setError("Specify a return quantity (> 0) for at least one invoiced item.");
      return;
    }

    for (const row of invoiceItems) {
      const q = Number(returnQtyMap[String(row.id)] || 0);
      if (q > Number(row.quantity || 0)) {
        setError(
          `Return quantity (${q}) for ${row.product_name_snapshot || "item"} exceeds invoiced quantity (${row.quantity}).`
        );
        return;
      }
    }

    const payload = isEdit
      ? {
          supplier_credit_note_number: form.supplier_credit_note_number?.trim() || null,
          return_date: form.return_date || undefined,
          settlement_type: form.settlement_type,
          reason: form.reason?.trim() || null,
          items: computedSummary.prepared,
        }
      : {
          ...(resolvedInvoice?.company_id ? { company_id: Number(resolvedInvoice.company_id) } : {}),
          ...(resolvedInvoice?.branch_id ? { branch_id: Number(resolvedInvoice.branch_id) } : {}),
          ...(resolvedInvoice?.supplier_id ? { supplier_id: Number(resolvedInvoice.supplier_id) } : {}),
          purchase_invoice_id: Number(selectedInvoiceId),
          supplier_credit_note_number: form.supplier_credit_note_number?.trim() || null,
          return_date: form.return_date || undefined,
          settlement_type: form.settlement_type,
          ...(form.stock_location_id ? { stock_location_id: Number(form.stock_location_id) } : {}),
          deduct_stock: Boolean(form.deduct_stock),
          post_immediately: Boolean(form.post_immediately),
          reason: form.reason?.trim() || null,
          items: computedSummary.prepared,
        };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-rose-500/10 via-amber-500/5 to-transparent border-b border-base-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-rose-600 to-amber-600 text-white shadow-md">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-black text-base-content">
                {isEdit ? "Edit Purchase Return" : "Create Purchase Return / Debit Note"}
              </h3>
              {!isEdit && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/60">
                  <Lock className="w-3 h-3" /> Auto Return No
                </span>
              )}
            </div>
            <p className="text-xs text-base-content/60">
              Return defective/unsold stock to supplier, deduct warehouse stock & adjust payable ledger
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

      <div className="p-6 overflow-y-auto space-y-5 flex-1">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <FormSelect
              label="Source Posted Invoice *"
              value={selectedInvoiceId}
              onChange={(val) => {
                setSelectedInvoiceId(val);
                setReturnQtyMap({});
              }}
              disabled={isEdit || Boolean(sourceInvoice)}
              options={
                sourceInvoice
                  ? [
                      {
                        value: String(sourceInvoice.id),
                        label: `${sourceInvoice.invoice_number} — ${sourceInvoice.supplier_name || ""}`,
                        sub: `Vendor: ${sourceInvoice.supplier_invoice_number}`,
                      },
                    ]
                  : selectableInvoices.map((inv) => ({
                      value: String(inv.id),
                      label: `${inv.invoice_number} — ${inv.supplier_name || ""}`,
                      sub: `Vendor: ${inv.supplier_invoice_number} • ${formatCurrency(inv.grand_total)}`,
                    }))
              }
              placeholder="Select posted Purchase Invoice..."
              searchable
              size="sm"
            />
          </div>

          <FormSelect
            label="Settlement Mode"
            value={form.settlement_type}
            onChange={(val) => setForm((p) => ({ ...p, settlement_type: val }))}
            options={Object.entries(RETURN_SETTLEMENT_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
            size="sm"
          />

          <DatePicker
            label="Return Date"
            value={form.return_date}
            onChange={(val) => setForm((p) => ({ ...p, return_date: val }))}
            size="sm"
          />

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Supplier Credit Note #
            </label>
            <input
              type="text"
              value={form.supplier_credit_note_number}
              onChange={(e) =>
                setForm((p) => ({ ...p, supplier_credit_note_number: e.target.value }))
              }
              placeholder="Optional CN number"
              className="input input-bordered input-sm w-full rounded-xl"
            />
          </div>

          {!isEdit && (
            <FormSelect
              label="Deduct From Stock Location"
              value={form.stock_location_id}
              onChange={(val) => setForm((p) => ({ ...p, stock_location_id: val }))}
              options={locationOptions}
              size="sm"
            />
          )}

          <div className="md:col-span-3">
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Return Reason
            </label>
            <input
              type="text"
              value={form.reason}
              onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Damaged weaving, wrong shade/lot, excess dispatch..."
              className="input input-bordered input-sm w-full rounded-xl"
            />
          </div>

          {!isEdit && (
            <div className="md:col-span-3 flex flex-wrap gap-3">
              <label className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.deduct_stock}
                  onChange={(e) => setForm((p) => ({ ...p, deduct_stock: e.target.checked }))}
                  className="toggle toggle-warning toggle-sm"
                />
                <span className="text-xs font-bold">Deduct returned qty from inventory</span>
              </label>
              <label className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.post_immediately}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, post_immediately: e.target.checked }))
                  }
                  className="toggle toggle-success toggle-sm"
                />
                <span className="text-xs font-bold">Post Return to Ledger & Stock immediately</span>
              </label>
            </div>
          )}
        </div>

        {/* Invoice Item Return Selector */}
        <div className="rounded-2xl border border-base-300 overflow-hidden">
          <div className="px-4 py-2.5 bg-base-200/50 border-b border-base-200 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70">
              Invoiced Items Eligible for Return
            </span>
            <span className="text-xs font-black text-rose-600 tabular-nums">
              Return Total: {formatCurrency(computedSummary.grandTotal)}
            </span>
          </div>

          {!selectedInvoiceId ? (
            <div className="p-8 text-center text-xs text-base-content/55">
              Select a Purchase Invoice above to load its line items.
            </div>
          ) : invoiceItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-base-content/55">
              Loading invoice items...
            </div>
          ) : (
            <div className="overflow-x-auto max-h-64">
              <table className="table table-sm w-full">
                <thead className="bg-base-200/40 text-[11px] uppercase tracking-wider text-base-content/60">
                  <tr>
                    <th>Item / SKU</th>
                    <th className="text-right">Invoiced Qty</th>
                    <th className="text-right">Unit Cost</th>
                    <th className="text-right w-36">Return Qty</th>
                    <th className="text-right">Line Value</th>
                  </tr>
                </thead>
                <tbody>
                  {invoiceItems.map((it) => {
                    const retQty = Number(returnQtyMap[String(it.id)] || 0);
                    const estVal = roundMoney(retQty * Number(it.unit_cost || 0));
                    return (
                      <tr key={it.id} className="border-b border-base-200/50">
                        <td>
                          <div className="font-bold text-xs text-base-content">
                            {it.product_name_snapshot || "Item"}
                          </div>
                          <div className="text-[11px] font-mono text-base-content/55">
                            {it.variant_name_snapshot || it.sku_snapshot || ""}
                          </div>
                        </td>
                        <td className="text-right text-xs font-semibold tabular-nums">
                          {it.quantity}
                        </td>
                        <td className="text-right text-xs tabular-nums">
                          {formatCurrency(it.unit_cost)}
                        </td>
                        <td className="text-right">
                          <input
                            type="number"
                            min="0"
                            max={Number(it.quantity || 0)}
                            step="any"
                            value={returnQtyMap[String(it.id)] ?? ""}
                            onChange={(e) =>
                              setReturnQtyMap((p) => ({
                                ...p,
                                [String(it.id)]: e.target.value,
                              }))
                            }
                            placeholder="0"
                            className="input input-bordered input-xs w-28 rounded-lg text-left tabular-nums font-bold"
                          />
                        </td>
                        <td className="text-right text-xs font-bold tabular-nums">
                          {formatCurrency(estVal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2 shrink-0">
        <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          {isEdit
            ? "Update Return"
            : form.post_immediately
            ? "Save & Post Return"
            : "Save Draft Return"}
        </Button>
      </div>
    </form>
  );
}
