import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, BookOpen, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllSuppliers } from "../hooks/useSuppliers.js";
import { useBranchesLookup } from "../../customers/hooks/useBranchesLookup.js";
import {
  SUPPLIER_TRANSACTION_TYPES,
  SUPPLIER_TX_META,
  extractList,
} from "../utils/supplierHelper.js";

const EMPTY_FORM = {
  company_id: "",
  branch_id: "",
  supplier_id: "",
  transaction_type: SUPPLIER_TRANSACTION_TYPES.PURCHASE,
  entry_side: "credit",
  amount: "",
  transaction_date: new Date().toISOString().slice(0, 10),
  transaction_no: "",
  reference_no: "",
  description: "",
};

export default function SupplierTransactionModal(props) {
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
        <SupplierTransactionBody
          key={`${props.defaultSupplierId || ""}-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SupplierTransactionBody({
  defaultCompanyId = "",
  defaultSupplierId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    company_id: String(userCompanyId || defaultCompanyId || ""),
    supplier_id: String(defaultSupplierId || ""),
  }));
  const [error, setError] = useState("");

  const effectiveCompanyId = form.company_id || userCompanyId;

  const { data: supResp } = useAllSuppliers(
    effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {},
    { enabled: Boolean(effectiveCompanyId) || !canSelectCompany }
  );
  const suppliers = useMemo(() => extractList(supResp, ["suppliers"]), [supResp]);

  const { data: branchResp } = useBranchesLookup(effectiveCompanyId, {
    enabled: Boolean(effectiveCompanyId),
  });
  const branches = useMemo(() => extractList(branchResp, ["branches"]), [branchResp]);

  const handleTypeChange = (txType) => {
    const meta = SUPPLIER_TX_META[txType];
    setForm((p) => ({
      ...p,
      transaction_type: txType,
      entry_side: meta?.defaultSide || "credit",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.supplier_id) {
      setError("Please select a supplier.");
      return;
    }
    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      setError("Amount must be greater than ₹0.");
      return;
    }

    const payload = {
      ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
      ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
      supplier_id: Number(form.supplier_id),
      transaction_type: form.transaction_type,
      transaction_date: form.transaction_date || undefined,
      ...(form.transaction_no.trim()
        ? { transaction_no: form.transaction_no.trim().toUpperCase() }
        : {}),
      reference_no: form.reference_no.trim() || null,
      debit_amount: form.entry_side === "debit" ? amt : 0,
      credit_amount: form.entry_side === "credit" ? amt : 0,
      description: form.description.trim() || null,
    };

    const ok = await onSubmit?.(payload);
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">Post Supplier Ledger Entry</h3>
            <p className="text-[11px] text-base-content/55">
              Immutable AP journal (Credit increases payable, Debit reduces payable)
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
            label="Branch (Auto-resolved if blank)"
            value={form.branch_id}
            options={branches.map((b) => ({
              value: String(b.id),
              label: b.branchName || b.branch_name || b.name || `Branch #${b.id}`,
              badge: b.branchCode || b.branch_code || null,
            }))}
            onChange={(v) => setForm((p) => ({ ...p, branch_id: v }))}
            placeholder="Auto default branch"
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
          placeholder="Select supplier..."
          searchable={true}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormSelect
            label="Entry Type *"
            value={form.transaction_type}
            options={Object.values(SUPPLIER_TRANSACTION_TYPES).map((t) => ({
              value: t,
              label: SUPPLIER_TX_META[t]?.label || t,
            }))}
            onChange={handleTypeChange}
          />

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Posting Impact *
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-base-200">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, entry_side: "credit" }))}
                className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  form.entry_side === "credit"
                    ? "bg-rose-500 text-white shadow-xs"
                    : "text-base-content/60"
                }`}
              >
                Credit (Payable +)
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, entry_side: "debit" }))}
                className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  form.entry_side === "debit"
                    ? "bg-emerald-500 text-white shadow-xs"
                    : "text-base-content/60"
                }`}
              >
                Debit (Paid / Ret -)
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-bold focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">Date</label>
            <input
              type="date"
              value={form.transaction_date}
              onChange={(e) => setForm((p) => ({ ...p, transaction_date: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Bill / Reference No
            </label>
            <input
              type="text"
              placeholder="e.g. INV-MILL-204"
              value={form.reference_no}
              onChange={(e) => setForm((p) => ({ ...p, reference_no: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">
            Narration / Description
          </label>
          <textarea
            rows={2}
            placeholder="Purchase invoice particulars, transport LR no., return note..."
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-base-200">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={Plus} loading={saving}>
            Post Ledger Entry
          </Button>
        </div>
      </form>
    </>
  );
}

