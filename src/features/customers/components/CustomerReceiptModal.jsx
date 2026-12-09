import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, CreditCard, Plus, Trash2, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useAllCustomers } from "../hooks/useCustomers.js";
import { useCreateCustomerReceipt } from "../hooks/useCustomerReceipts.js";
import { useBranchesLookup } from "../hooks/useBranchesLookup.js";
import {
  PAYMENT_METHOD_LABELS,
  extractList,
  extractCustomerError,
  formatCurrency,
} from "../utils/customerHelper.js";

const EMPTY_FORM = {
  company_id: "",
  customer_id: "",
  branch_id: "",
  receipt_no: "",
  receipt_date: "",
  amount: "",
  payment_method: "cash",
  reference_no: "",
  bank_name: "",
  cheque_no: "",
  cheque_date: "",
  notes: "",
  status: "posted",
};

export default function CustomerReceiptModal(props) {
  const { isOpen = false, defaultCustomerId = "", onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <CustomerReceiptBody
          key={defaultCustomerId || "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function CustomerReceiptBody({
  defaultCompanyId = "",
  defaultCustomerId = "",
  handleClose,
  onSuccess,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    company_id: String(userCompanyId || defaultCompanyId || ""),
    customer_id: String(defaultCustomerId || ""),
    receipt_date: new Date().toISOString().slice(0, 10),
  }));
  const [allocations, setAllocations] = useState([]);
  const [errors, setErrors] = useState({});

  const createMut = useCreateCustomerReceipt();
  const lockedCustomer = Boolean(defaultCustomerId);
  const effectiveCompanyId = canSelectCompany ? form.company_id : userCompanyId;

  const { data: custResp } = useAllCustomers(
    { ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}) },
    { enabled: !lockedCustomer }
  );
  const customers = useMemo(() => extractList(custResp, ["customers"]), [custResp]);

  const { data: branchesResp } = useBranchesLookup(effectiveCompanyId, {
    enabled: Boolean(effectiveCompanyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);

  const setField = (k, v) => {
    setForm((p) => {
      const next = { ...p, [k]: v };
      if (k === "company_id" && v !== p.company_id && !lockedCustomer) {
        next.customer_id = "";
        next.branch_id = "";
      }
      if (k === "status" && v === "draft") {
        setAllocations([]);
      }
      if (k === "customer_id" && !lockedCustomer) {
        const match = customers.find((c) => String(c.id) === String(v));
        if (match?.company_id && !p.company_id) {
          next.company_id = String(match.company_id);
        }
      }
      return next;
    });
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const totalAllocated = allocations.reduce((s, a) => s + Number(a.allocated_amount || 0), 0);
  const receiptAmountNum = Number(form.amount || 0);
  const showBankFields = ["cheque", "bank_transfer", "neft", "rtgs", "imps"].includes(
    form.payment_method
  );

  const validate = () => {
    const next = {};
    if (canSelectCompany && !lockedCustomer && !form.company_id) {
      next.company_id = "Target company is required.";
    }
    if (!form.customer_id) next.customer_id = "Please select a customer.";
    if (!form.amount || Number.isNaN(receiptAmountNum) || receiptAmountNum <= 0) {
      next.amount = "Receipt amount must be greater than 0.";
    }
    if (form.receipt_no.trim() && !/^[A-Za-z0-9_-]+$/.test(form.receipt_no.trim())) {
      next.receipt_no = "Letters, numbers, hyphens, underscores only.";
    }
    if (form.status === "posted" && allocations.length > 0) {
      for (const a of allocations) {
        if (!a.sales_id || Number(a.sales_id) <= 0 || Number(a.allocated_amount) <= 0) {
          next.allocations = "Every allocation row needs a valid positive Sales ID and Amount.";
          break;
        }
      }
      if (!next.allocations && totalAllocated > receiptAmountNum + 0.0001) {
        next.allocations = `Total allocated (${totalAllocated.toFixed(2)}) cannot exceed receipt amount.`;
      }
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const payload = {
      ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
      customer_id: Number(form.customer_id),
      ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
      ...(form.receipt_no.trim() ? { receipt_no: form.receipt_no.trim().toUpperCase() } : {}),
      ...(form.receipt_date ? { receipt_date: form.receipt_date } : {}),
      amount: receiptAmountNum,
      payment_method: form.payment_method,
      reference_no: form.reference_no.trim() || null,
      bank_name: form.bank_name.trim() || null,
      cheque_no: form.cheque_no.trim() || null,
      cheque_date: form.cheque_date || null,
      notes: form.notes.trim() || null,
      status: form.status,
      ...(form.status === "posted" && allocations.length > 0
        ? {
            allocations: allocations.map((a) => ({
              sales_id: Number(a.sales_id),
              allocated_amount: Number(a.allocated_amount),
            })),
          }
        : {}),
    };

    try {
      await createMut.mutateAsync(payload);
      toast.success(
        form.status === "posted"
          ? "Payment receipt recorded and posted to customer ledger."
          : "Draft customer receipt saved."
      );
      onSuccess?.();
      handleClose();
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to record customer receipt."));
    }
  };

  return (
    <>
        <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-base-content">Collect Customer Payment</h3>
              <p className="text-xs text-base-content/60">
                Record receipt across Cash, UPI, Card, Cheque, or NEFT/RTGS with optional invoice allocation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {!lockedCustomer && canSelectCompany && (
            <CompanySelect
              value={form.company_id}
              onChange={(v) => setField("company_id", v ? String(v) : "")}
              required={true}
              error={errors.company_id}
              label="Target Company"
              placeholder="-- Select Company --"
            />
          )}

          {!lockedCustomer && (
            <FormSelect
              label="Customer *"
              value={form.customer_id}
              options={customers.map((c) => ({
                value: String(c.id),
                label: `${c.display_name} (${c.customer_code})`,
                sub: `Due: ${formatCurrency(c.outstanding_balance ?? 0)}`,
              }))}
              onChange={(v) => setField("customer_id", v)}
              error={errors.customer_id}
              placeholder="Search & pick customer..."
              searchable={true}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Amount (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => setField("amount", e.target.value)}
                placeholder="0.00"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border font-mono text-sm font-black text-base-content focus:outline-none ${
                  errors.amount ? "border-rose-500" : "border-base-300 focus:border-primary"
                }`}
              />
              {errors.amount && <p className="mt-1 text-xs text-rose-500">{errors.amount}</p>}
            </div>

            <FormSelect
              label="Payment Method *"
              value={form.payment_method}
              options={Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => ({
                value: k,
                label: v,
              }))}
              onChange={(v) => setField("payment_method", v)}
              searchable={false}
            />

            <FormSelect
              label="Posting Mode"
              value={form.status}
              options={[
                { value: "posted", label: "Post Immediately to Ledger" },
                { value: "draft", label: "Save as Draft Receipt" },
              ]}
              onChange={(v) => setField("status", v)}
              searchable={false}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Receipt Date
              </label>
              <input
                type="date"
                value={form.receipt_date}
                onChange={(e) => setField("receipt_date", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Reference / UTR / Txn ID
              </label>
              <input
                type="text"
                value={form.reference_no}
                onChange={(e) => setField("reference_no", e.target.value)}
                placeholder="UPI ref / UTR"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Receipt No <span className="text-[10px] font-normal opacity-60">(auto if blank)</span>
              </label>
              <input
                type="text"
                value={form.receipt_no}
                onChange={(e) => setField("receipt_no", e.target.value.toUpperCase())}
                placeholder="CR-00001"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 font-mono text-sm"
              />
            </div>
          </div>

          {branches.length > 0 && (
            <FormSelect
              label="Collection Branch (optional)"
              value={form.branch_id}
              options={branches.map((b) => ({
                value: String(b.id),
                label: b.branch_name || b.branchName,
                sub: b.branch_code || b.branchCode,
              }))}
              onChange={(v) => setField("branch_id", v)}
              placeholder="Select branch..."
              searchable={false}
            />
          )}

          {showBankFields && (
            <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={form.bank_name}
                  onChange={(e) => setField("bank_name", e.target.value)}
                  placeholder="HDFC / SBI"
                  className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                  Cheque / Instrument No
                </label>
                <input
                  type="text"
                  value={form.cheque_no}
                  onChange={(e) => setField("cheque_no", e.target.value)}
                  placeholder="Cheque no"
                  className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                  Cheque Date
                </label>
                <input
                  type="date"
                  value={form.cheque_date}
                  onChange={(e) => setField("cheque_date", e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 text-xs"
                />
              </div>
            </div>
          )}

          {form.status === "posted" && (
            <div className="p-3.5 rounded-2xl bg-base-200/35 border border-base-300 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-base-content">
                    Invoice Allocations (Optional)
                  </p>
                  <p className="text-[11px] text-base-content/55">
                    Link receipt directly against Sales Invoice IDs (allocated:{" "}
                    {formatCurrency(totalAllocated)} / {formatCurrency(receiptAmountNum || 0)})
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  icon={Plus}
                  onClick={() =>
                    setAllocations((p) => [...p, { sales_id: "", allocated_amount: "" }])
                  }
                >
                  Add Invoice
                </Button>
              </div>

              {allocations.map((a, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-5">
                    <input
                      type="number"
                      min="1"
                      placeholder="Sales Invoice ID"
                      value={a.sales_id}
                      onChange={(e) =>
                        setAllocations((p) =>
                          p.map((x, i) => (i === idx ? { ...x, sales_id: e.target.value } : x))
                        )
                      }
                      className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                    />
                  </div>
                  <div className="col-span-5">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Allocated ₹"
                      value={a.allocated_amount}
                      onChange={(e) =>
                        setAllocations((p) =>
                          p.map((x, i) =>
                            i === idx ? { ...x, allocated_amount: e.target.value } : x
                          )
                        )
                      }
                      className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                    />
                  </div>
                  <div className="col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setAllocations((p) => p.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {errors.allocations && (
                <p className="text-xs text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.allocations}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setField("notes", e.target.value)}
              placeholder="Collection notes, partial settlement details..."
              className="w-full px-3.5 py-2 rounded-xl bg-base-200/40 border border-base-300 text-sm"
            />
          </div>

          <div className="pt-2 border-t border-base-200 flex items-center justify-end gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleClose}
              disabled={createMut.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={Plus}
              loading={createMut.isPending}
            >
              {form.status === "posted" ? "Collect & Post Receipt" : "Save Draft"}
            </Button>
          </div>
        </form>
    </>
  );
}

