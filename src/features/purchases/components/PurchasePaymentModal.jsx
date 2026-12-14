import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  X,
  Banknote,
  Lock,
  Save,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import { useCompanyBanksByCompany } from "../../company/hooks/useCompanyBanks.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllSuppliers } from "../../suppliers/hooks/useSuppliers.js";
import { useUnpaidPurchaseInvoices } from "../hooks/usePurchaseInvoices.js";
import { useBranchesByCompany } from "../hooks/usePurchaseLookups.js";
import {
  PURCHASE_PAYMENT_METHODS,
  PURCHASE_PAYMENT_STATUSES,
  PAYMENT_METHOD_LABELS,
  extractList,
  formatCurrency,
  formatDate,
  formatSupplierOption,
  roundMoney,
  todayIsoDate,
} from "../utils/purchaseHelper.js";

export default function PurchasePaymentModal(props) {
  const { isOpen = false, sourceInvoice = null, onClose } = props;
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
        <PurchasePaymentFormBody
          key={`pay-${sourceInvoice?.id || "blank"}-${props.defaultSupplierId || ""}-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function PurchasePaymentFormBody({
  defaultCompanyId = "",
  defaultSupplierId = "",
  sourceInvoice = null,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(() => ({
    company_id: String(
      sourceInvoice?.company_id || defaultCompanyId || userCompanyId || ""
    ),
    branch_id: sourceInvoice?.branch_id ? String(sourceInvoice.branch_id) : "",
    supplier_id: String(sourceInvoice?.supplier_id || defaultSupplierId || ""),
    payment_date: todayIsoDate(),
    payment_method: PURCHASE_PAYMENT_METHODS.BANK_TRANSFER,
    amount: sourceInvoice?.balance_due ? String(sourceInvoice.balance_due) : "",
    reference_number: "",
    bank_account_id: "",
    status: PURCHASE_PAYMENT_STATUSES.POSTED,
    notes: "",
  }));

  const [allocMap, setAllocMap] = useState(() =>
    sourceInvoice?.id && Number(sourceInvoice.balance_due || 0) > 0
      ? { [String(sourceInvoice.id)]: String(sourceInvoice.balance_due) }
      : {}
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
      })),
    ],
    [branches]
  );

  const { data: banksResp } = useCompanyBanksByCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const banks = useMemo(() => extractList(banksResp, ["companyBanks", "banks"]), [banksResp]);
  const bankOptions = useMemo(
    () => [
      { value: "", label: "No specific company bank" },
      ...banks.map((b) => ({
        value: String(b.id),
        label: `${b.bankName || b.bank_name || "Bank"} — ${b.accountNumber || b.account_number || ""}`,
      })),
    ],
    [banks]
  );

  const { data: supResp } = useAllSuppliers(
    activeCompanyId ? { company_id: Number(activeCompanyId), status: "active" } : { status: "active" }
  );
  const suppliers = useMemo(() => extractList(supResp, ["suppliers"]), [supResp]);
  const supplierOptions = useMemo(
    () => suppliers.map((s) => formatSupplierOption(s, { includeOutstanding: true })),
    [suppliers]
  );
  const selectedSupplier = useMemo(
    () => suppliers.find((s) => String(s.id) === String(form.supplier_id)) || null,
    [suppliers, form.supplier_id]
  );

  const { data: unpaidResp } = useUnpaidPurchaseInvoices(
    {
      limit: 50,
      supplier_id: form.supplier_id ? Number(form.supplier_id) : undefined,
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
    },
    { enabled: Boolean(form.supplier_id) }
  );
  const unpaidInvoices = useMemo(
    () => extractList(unpaidResp, ["purchase_invoices"]),
    [unpaidResp]
  );

  const allocatedTotal = useMemo(
    () =>
      roundMoney(
        Object.values(allocMap).reduce((sum, val) => sum + (Number(val) > 0 ? Number(val) : 0), 0)
      ),
    [allocMap]
  );

  const paymentAmount = Number(form.amount || 0);
  const unallocated = roundMoney(Math.max(0, paymentAmount - allocatedTotal));

  const handleAutoAllocate = () => {
    let remaining = paymentAmount;
    if (remaining <= 0) {
      const sumAll = unpaidInvoices.reduce((s, inv) => s + Number(inv.balance_due || 0), 0);
      remaining = roundMoney(sumAll);
      setForm((p) => ({ ...p, amount: String(remaining) }));
    }
    const next = {};
    for (const inv of unpaidInvoices) {
      if (remaining <= 0) break;
      const due = Number(inv.balance_due || 0);
      if (due <= 0) continue;
      const take = roundMoney(Math.min(remaining, due));
      next[String(inv.id)] = String(take);
      remaining = roundMoney(remaining - take);
    }
    setAllocMap(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.supplier_id) {
      setError("Please select a supplier.");
      return;
    }
    if (!(paymentAmount > 0)) {
      setError("Payment amount must be greater than 0.");
      return;
    }

    const allocations = Object.entries(allocMap)
      .filter(([, amt]) => Number(amt) > 0)
      .map(([invoiceId, amt]) => ({
        purchase_invoice_id: Number(invoiceId),
        allocated_amount: roundMoney(amt),
      }));

    if (allocations.length > 0 && form.status !== PURCHASE_PAYMENT_STATUSES.POSTED) {
      setError("Inline invoice allocations require Payment Status to be Posted.");
      return;
    }
    if (allocatedTotal > paymentAmount) {
      setError(
        `Allocated total (${formatCurrency(allocatedTotal)}) cannot exceed payment amount (${formatCurrency(paymentAmount)}).`
      );
      return;
    }

    const payload = {
      ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
      ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
      supplier_id: Number(form.supplier_id),
      payment_date: form.payment_date || undefined,
      payment_method: form.payment_method,
      amount: roundMoney(paymentAmount),
      reference_number: form.reference_number?.trim() || null,
      bank_account_id: form.bank_account_id ? Number(form.bank_account_id) : null,
      status: form.status,
      notes: form.notes?.trim() || null,
      ...(allocations.length > 0 ? { allocations } : {}),
    };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-b border-base-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-md">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-black text-base-content">Record Supplier Payment</h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/60">
                <Lock className="w-3 h-3" /> Auto Voucher No
              </span>
            </div>
            <p className="text-xs text-base-content/60">
              Create payment voucher and settle pending purchase invoices atomically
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

      <div className="p-6 overflow-y-auto space-y-6 flex-1">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {canSelectCompany && !sourceInvoice && (
            <CompanySelect
              value={form.company_id}
              onChange={(val) => {
                setForm((p) => ({ ...p, company_id: val, supplier_id: "", branch_id: "", bank_account_id: "" }));
                setAllocMap({});
              }}
              label="Company"
            />
          )}

          <FormSelect
            label="Branch"
            value={form.branch_id}
            onChange={(val) => setForm((p) => ({ ...p, branch_id: val }))}
            options={branchOptions}
            size="sm"
          />

          <div>
            <FormSelect
              label="Supplier"
              value={form.supplier_id}
              onChange={(val) => {
                setForm((p) => ({ ...p, supplier_id: val }));
                setAllocMap({});
              }}
              options={supplierOptions}
              disabled={Boolean(sourceInvoice)}
              placeholder="Select supplier..."
              searchPlaceholder="Search name, code or phone..."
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

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Payment Amount (₹) *
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={form.amount}
              onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              placeholder="0.00"
              className="input input-bordered input-sm w-full rounded-xl font-black text-emerald-600"
            />
          </div>

          <FormSelect
            label="Payment Method"
            value={form.payment_method}
            onChange={(val) => setForm((p) => ({ ...p, payment_method: val }))}
            options={Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({ value, label }))}
            required
            size="sm"
          />

          <DatePicker
            label="Payment Date"
            value={form.payment_date}
            onChange={(val) => setForm((p) => ({ ...p, payment_date: val }))}
            size="sm"
          />

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              UTR / Cheque / Ref #
            </label>
            <input
              type="text"
              value={form.reference_number}
              onChange={(e) => setForm((p) => ({ ...p, reference_number: e.target.value }))}
              placeholder="UTR / Cheque number"
              className="input input-bordered input-sm w-full rounded-xl"
            />
          </div>

          <FormSelect
            label="Company Bank Account"
            value={form.bank_account_id}
            onChange={(val) => setForm((p) => ({ ...p, bank_account_id: val }))}
            options={bankOptions}
            size="sm"
          />

          <FormSelect
            label="Voucher Status"
            value={form.status}
            onChange={(val) => setForm((p) => ({ ...p, status: val }))}
            options={[
              { value: PURCHASE_PAYMENT_STATUSES.POSTED, label: "Post Immediately to Ledger" },
              { value: PURCHASE_PAYMENT_STATUSES.DRAFT, label: "Save as Draft" },
            ]}
            size="sm"
          />

          <div className="md:col-span-3">
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Settlement remarks..."
              className="input input-bordered input-sm w-full rounded-xl"
            />
          </div>
        </div>

        {/* Unpaid Invoice Allocation Matrix */}
        {form.supplier_id && (
          <div className="rounded-2xl border border-base-300 bg-base-200/20 overflow-hidden">
            <div className="px-4 py-3 bg-base-200/50 border-b border-base-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-base-content">
                  Invoice Settlement Matrix ({unpaidInvoices.length} unpaid bills)
                </h4>
                <p className="text-[11px] text-base-content/55">
                  Optional when voucher is Posted; leave empty to keep as on-account supplier advance
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-xs font-bold tabular-nums">
                  Allocated:{" "}
                  <span className="text-primary">{formatCurrency(allocatedTotal)}</span> • Unallocated:{" "}
                  <span className="text-amber-600">{formatCurrency(unallocated)}</span>
                </div>
                {unpaidInvoices.length > 0 && form.status === PURCHASE_PAYMENT_STATUSES.POSTED && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    icon={Sparkles}
                    onClick={handleAutoAllocate}
                  >
                    Auto-Allocate FIFO
                  </Button>
                )}
              </div>
            </div>

            {unpaidInvoices.length === 0 ? (
              <div className="p-6 text-center text-xs text-base-content/55">
                No unpaid purchase invoices found for this supplier. Payment will remain as unallocated credit/advance.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-60">
                <table className="table table-sm w-full">
                  <thead className="text-[11px] uppercase tracking-wider text-base-content/60 bg-base-200/40 sticky top-0">
                    <tr>
                      <th>Bill # / Voucher</th>
                      <th>Date</th>
                      <th className="text-right">Grand Total</th>
                      <th className="text-right">Balance Due</th>
                      <th className="w-40 text-right">Allocate (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unpaidInvoices.map((inv) => {
                      const val = allocMap[String(inv.id)] ?? "";
                      return (
                        <tr key={inv.id} className="border-b border-base-200/50">
                          <td>
                            <div className="font-mono text-xs font-bold text-primary">
                              {inv.invoice_number}
                            </div>
                            <div className="text-[11px] text-base-content/60">
                              Vendor: {inv.supplier_invoice_number}
                            </div>
                          </td>
                          <td className="text-xs text-base-content/70">
                            {formatDate(inv.invoice_date)}
                          </td>
                          <td className="text-right text-xs font-semibold tabular-nums">
                            {formatCurrency(inv.grand_total)}
                          </td>
                          <td className="text-right text-xs font-black text-rose-600 tabular-nums">
                            {formatCurrency(inv.balance_due)}
                          </td>
                          <td className="text-right">
                            <input
                              type="number"
                              min="0"
                              max={Number(inv.balance_due || 0)}
                              step="0.01"
                              disabled={form.status !== PURCHASE_PAYMENT_STATUSES.POSTED}
                              value={val}
                              onChange={(e) =>
                                setAllocMap((prev) => ({
                                  ...prev,
                                  [String(inv.id)]: e.target.value,
                                }))
                              }
                              placeholder="0.00"
                              className="input input-bordered input-xs w-32 rounded-lg text-left tabular-nums font-bold"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2 shrink-0">
        <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          {form.status === PURCHASE_PAYMENT_STATUSES.POSTED ? "Save & Post Payment" : "Save Draft"}
        </Button>
      </div>
    </form>
  );
}
