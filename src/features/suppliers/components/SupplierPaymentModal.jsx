import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, Banknote, Landmark, Check, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { toast } from "../../../common/components/toast/index.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllSuppliers } from "../hooks/useSuppliers.js";
import { useBranchesLookup } from "../../customers/hooks/useBranchesLookup.js";
import {
  useSupplierBalance,
  useRecordSupplierPayment,
} from "../hooks/useSupplierTransactions.js";
import { useSupplierBankAccountsBySupplier } from "../hooks/useSupplierBankAccounts.js";
import {
  extractList,
  extractSupplierError,
  formatCurrency,
} from "../utils/supplierHelper.js";

export default function SupplierPaymentModal(props) {
  const { isOpen = false, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <SupplierPaymentBody
          key={`${props.defaultSupplierId || ""}-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SupplierPaymentBody({
  defaultCompanyId = "",
  defaultSupplierId = "",
  handleClose,
  onSuccess,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(() => ({
    company_id: String(userCompanyId || defaultCompanyId || ""),
    branch_id: "",
    supplier_id: String(defaultSupplierId || ""),
    amount: "",
    transaction_date: new Date().toISOString().slice(0, 10),
    reference_type: "neft",
    reference_no: "",
    description: "",
  }));
  const [error, setError] = useState("");

  const payMut = useRecordSupplierPayment();
  const effectiveCompanyId = form.company_id || userCompanyId;

  const { data: supResp } = useAllSuppliers(
    effectiveCompanyId ? { company_id: Number(effectiveCompanyId), status: "active" } : { status: "active" },
    { enabled: Boolean(effectiveCompanyId) || !canSelectCompany }
  );
  const suppliers = useMemo(() => extractList(supResp, ["suppliers"]), [supResp]);

  const { data: branchResp } = useBranchesLookup(effectiveCompanyId, {
    enabled: Boolean(effectiveCompanyId),
  });
  const branches = useMemo(() => extractList(branchResp, ["branches"]), [branchResp]);

  const { data: balResp } = useSupplierBalance(
    form.supplier_id,
    {},
    { enabled: Boolean(form.supplier_id) }
  );
  const balance = balResp?.data || balResp || null;
  const currentPayable = Number(balance?.outstanding_payable ?? 0);

  const { data: bankResp } = useSupplierBankAccountsBySupplier(form.supplier_id, {
    enabled: Boolean(form.supplier_id),
  });
  const bankAccounts = extractList(bankResp, ["bank_accounts"]);
  const primaryBank = bankAccounts.find((b) => b.is_primary) || bankAccounts[0] || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.supplier_id) {
      setError("Please select a supplier.");
      return;
    }
    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      setError("Payment amount must be greater than ₹0.");
      return;
    }

    const payload = {
      ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
      ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
      supplier_id: Number(form.supplier_id),
      amount: amt,
      transaction_date: form.transaction_date || undefined,
      reference_type: form.reference_type || "payment",
      reference_no: form.reference_no.trim() || null,
      description: form.description.trim() || null,
    };

    try {
      const res = await payMut.mutateAsync(payload);
      toast.success(`Recorded supplier payment of ${formatCurrency(amt)}.`);
      onSuccess?.(res);
      handleClose();
    } catch (err) {
      setError(extractSupplierError(err, "Failed to record supplier payment."));
    }
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
            <Banknote className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">Record Supplier Payment</h3>
            <p className="text-[11px] text-base-content/55">
              Posts debit payment voucher & updates real-time AP payable balance
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {canSelectCompany && (
            <CompanySelect
              label="Company"
              value={form.company_id}
              onChange={(val) =>
                setForm((p) => ({ ...p, company_id: val, branch_id: "", supplier_id: "" }))
              }
            />
          )}

          <FormSelect
            label="Paying Branch"
            value={form.branch_id}
            options={branches.map((b) => ({
              value: String(b.id),
              label: b.branchName || b.branch_name || b.name || `Branch #${b.id}`,
            }))}
            onChange={(v) => setForm((p) => ({ ...p, branch_id: v }))}
            placeholder="Auto default active branch"
          />
        </div>

        <FormSelect
          label="Supplier *"
          value={form.supplier_id}
          options={suppliers.map((s) => ({
            value: String(s.id),
            label: `${s.display_name || s.supplier_name} (${s.supplier_code})`,
          }))}
          onChange={(v) => {
            const sup = suppliers.find((x) => String(x.id) === String(v));
            setForm((p) => ({
              ...p,
              supplier_id: v,
              company_id: sup?.company_id ? String(sup.company_id) : p.company_id,
            }));
          }}
          placeholder="Search & select supplier..."
          searchable={true}
        />

        {form.supplier_id && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-base-200/55 border border-base-300 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase text-base-content/50 block">
                  Current Payable
                </span>
                <span
                  className={`font-mono font-black text-base ${
                    currentPayable > 0
                      ? "text-rose-600"
                      : currentPayable < 0
                      ? "text-emerald-600"
                      : "text-base-content"
                  }`}
                >
                  {formatCurrency(Math.abs(currentPayable))}{" "}
                  <span className="text-[11px]">
                    {currentPayable > 0 ? "Cr" : currentPayable < 0 ? "Adv" : ""}
                  </span>
                </span>
              </div>
              {currentPayable > 0 && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, amount: String(currentPayable) }))}
                  className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[11px] font-bold hover:bg-emerald-500/25 cursor-pointer"
                >
                  Pay Full Due
                </button>
              )}
            </div>

            {primaryBank ? (
              <div className="p-3.5 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 text-xs">
                <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-300 flex items-center gap-1">
                  <Landmark className="w-3 h-3" /> Settlement Bank Account
                </span>
                <p className="font-bold text-base-content truncate mt-0.5">{primaryBank.bank_name}</p>
                <p className="font-mono text-[11px] text-base-content/70 truncate">
                  {primaryBank.account_number} {primaryBank.ifsc_code ? `• ${primaryBank.ifsc_code}` : ""}
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-base-200/35 border border-base-300 text-xs flex items-center text-base-content/55">
                No settlement bank account saved on supplier profile yet.
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Payment Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-black text-emerald-600 focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">Payment Date</label>
            <input
              type="date"
              value={form.transaction_date}
              onChange={(e) => setForm((p) => ({ ...p, transaction_date: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormSelect
            label="Transfer Mode"
            value={form.reference_type}
            options={[
              { value: "neft", label: "NEFT Bank Transfer" },
              { value: "rtgs", label: "RTGS Settlement" },
              { value: "imps", label: "IMPS Instant Transfer" },
              { value: "upi", label: "UPI Payment" },
              { value: "cheque", label: "Cheque" },
              { value: "cash", label: "Cash Voucher" },
              { value: "bank_transfer", label: "Direct Bank Deposit" },
            ]}
            onChange={(v) => setForm((p) => ({ ...p, reference_type: v }))}
          />
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              UTR / Cheque / Reference No
            </label>
            <input
              type="text"
              placeholder="e.g. UTR892347123"
              value={form.reference_no}
              onChange={(e) => setForm((p) => ({ ...p, reference_no: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">Remarks</label>
          <textarea
            rows={2}
            placeholder="Settlement against purchase invoices / advance payment..."
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-base-200">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="clip-six"
            size="sm"
            icon={Check}
            loading={payMut.isPending}
          >
            Confirm Payment
          </Button>
        </div>
      </form>
    </>
  );
}

