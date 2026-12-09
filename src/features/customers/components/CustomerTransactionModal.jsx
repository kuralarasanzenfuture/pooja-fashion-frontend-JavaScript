import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, ArrowUpRight, ArrowDownLeft, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useAllCustomers } from "../hooks/useCustomers.js";
import { useCreateCustomerTransaction } from "../hooks/useCustomerTransactions.js";
import { useBranchesLookup } from "../hooks/useBranchesLookup.js";
import {
  TRANSACTION_TYPE_META,
  extractList,
  extractCustomerError,
  formatCurrency,
} from "../utils/customerHelper.js";

const EMPTY_FORM = {
  company_id: "",
  customer_id: "",
  branch_id: "",
  transaction_no: "",
  transaction_date: "",
  transaction_type: "opening_balance",
  side: "debit",
  amount: "",
  reference_no: "",
  description: "",
};

export default function CustomerTransactionModal(props) {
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
        className={`w-full max-w-xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
      >
        <CustomerTransactionBody
          key={defaultCustomerId || "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function CustomerTransactionBody({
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
    transaction_date: new Date().toISOString().slice(0, 10),
  }));
  const [errors, setErrors] = useState({});
  const createMut = useCreateCustomerTransaction();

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
      if (k === "transaction_type" && TRANSACTION_TYPE_META[v]?.defaultSide) {
        next.side = TRANSACTION_TYPE_META[v].defaultSide;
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

  const validate = () => {
    const next = {};
    if (canSelectCompany && !lockedCustomer && !form.company_id) {
      next.company_id = "Target company is required.";
    }
    if (!form.customer_id) next.customer_id = "Please select a customer.";
    const amt = Number(form.amount);
    if (!form.amount || Number.isNaN(amt) || amt <= 0) {
      next.amount = "Amount must be greater than 0.";
    }
    if (form.transaction_no.trim() && !/^[A-Za-z0-9_-]+$/.test(form.transaction_no.trim())) {
      next.transaction_no = "Letters, numbers, hyphens, underscores only.";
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

    const amt = Number(form.amount);
    const payload = {
      ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
      customer_id: Number(form.customer_id),
      ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
      ...(form.transaction_no.trim()
        ? { transaction_no: form.transaction_no.trim().toUpperCase() }
        : {}),
      ...(form.transaction_date ? { transaction_date: form.transaction_date } : {}),
      transaction_type: form.transaction_type,
      reference_no: form.reference_no.trim() || null,
      debit_amount: form.side === "debit" ? amt : 0,
      credit_amount: form.side === "credit" ? amt : 0,
      description: form.description.trim() || null,
    };

    try {
      await createMut.mutateAsync(payload);
      toast.success("Ledger entry posted.");
      onSuccess?.();
      handleClose();
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to post ledger entry."));
    }
  };

  return (
    <>
        <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-base-content">Post Ledger Transaction</h3>
              <p className="text-xs text-base-content/60">
                Record immutable debit charge or credit adjustment against customer khata.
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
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
                sub: `Balance: ${formatCurrency(c.outstanding_balance ?? 0)}`,
              }))}
              onChange={(v) => setField("customer_id", v)}
              error={errors.customer_id}
              placeholder="Search & pick customer..."
              searchable={true}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              label="Transaction Type *"
              value={form.transaction_type}
              options={Object.entries(TRANSACTION_TYPE_META).map(([k, v]) => ({
                value: k,
                label: v.label,
              }))}
              onChange={(v) => setField("transaction_type", v)}
              searchable={false}
            />

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Transaction Date
              </label>
              <input
                type="date"
                value={form.transaction_date}
                onChange={(e) => setField("transaction_date", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Strict XOR Side Selector */}
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Accounting Effect (XOR Debit / Credit) <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setField("side", "debit")}
                className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                  form.side === "debit"
                    ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20"
                    : "border-base-300 bg-base-100 text-base-content/70"
                }`}
              >
                <ArrowUpRight className="w-4 h-4 shrink-0" />
                <div>
                  <p className="text-xs font-bold">Debit (+) Receivable</p>
                  <p className="text-[10px] opacity-75">Increases due amount</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setField("side", "credit")}
                className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                  form.side === "credit"
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                    : "border-base-300 bg-base-100 text-base-content/70"
                }`}
              >
                <ArrowDownLeft className="w-4 h-4 shrink-0" />
                <div>
                  <p className="text-xs font-bold">Credit (-) Waiver / Receipt</p>
                  <p className="text-[10px] opacity-75">Reduces due amount</p>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                {form.side === "debit" ? "Debit Amount (₹)" : "Credit Amount (₹)"}{" "}
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => setField("amount", e.target.value)}
                placeholder="0.00"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border font-mono text-sm font-bold text-base-content focus:outline-none ${
                  errors.amount ? "border-rose-500" : "border-base-300 focus:border-primary"
                }`}
              />
              {errors.amount && (
                <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.amount}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Reference No (Invoice / Note)
              </label>
              <input
                type="text"
                value={form.reference_no}
                onChange={(e) => setField("reference_no", e.target.value)}
                placeholder="INV-2026-001"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 font-mono text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Transaction No <span className="text-[10px] font-normal opacity-60">(auto if blank)</span>
              </label>
              <input
                type="text"
                value={form.transaction_no}
                onChange={(e) => setField("transaction_no", e.target.value.toUpperCase())}
                placeholder="CT-00001"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border font-mono text-sm ${
                  errors.transaction_no ? "border-rose-500" : "border-base-300 focus:border-primary"
                }`}
              />
              {errors.transaction_no && (
                <p className="mt-1 text-xs text-rose-500">{errors.transaction_no}</p>
              )}
            </div>

            {branches.length > 0 && (
              <FormSelect
                label="Branch (optional)"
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
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Description / Narration
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              placeholder="Opening receivable balance, adjustment details..."
              className="w-full px-3.5 py-2 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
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
              Post Ledger Entry
            </Button>
          </div>
        </form>
    </>
  );
}

