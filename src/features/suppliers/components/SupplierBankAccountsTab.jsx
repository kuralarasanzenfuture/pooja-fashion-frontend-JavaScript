import { useState } from "react";
import { Landmark, Plus, Edit2, Trash2, Star, Copy, Check, QrCode } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import {
  useSupplierBankAccountsBySupplier,
  useCreateSupplierBankAccount,
  useUpdateSupplierBankAccount,
  useSetPrimarySupplierBankAccount,
  useUpdateSupplierBankAccountStatus,
  useDeleteSupplierBankAccount,
} from "../hooks/useSupplierBankAccounts.js";
import SupplierBankAccountModal from "./SupplierBankAccountModal.jsx";
import {
  SUPPLIER_BANK_TYPE_LABELS,
  extractList,
  extractSupplierError,
} from "../utils/supplierHelper.js";

const BANK_TYPE_BADGE = {
  current: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300",
  savings: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  other: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
};

export default function SupplierBankAccountsTab({ supplierId, supplierName = "" }) {
  const [modal, setModal] = useState({ open: false, data: null });
  const [copiedKey, setCopiedKey] = useState(null);
  const { data: resp, isLoading } = useSupplierBankAccountsBySupplier(supplierId);
  const createMut = useCreateSupplierBankAccount();
  const updateMut = useUpdateSupplierBankAccount();
  const primaryMut = useSetPrimarySupplierBankAccount();
  const statusMut = useUpdateSupplierBankAccountStatus();
  const deleteMut = useDeleteSupplierBankAccount();

  const bankAccounts = extractList(resp, ["bank_accounts"]);

  const handleCopy = (val, key) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleSave = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: modal.data.id, data: payload });
        toast.success("Bank account updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Bank account added.");
      }
      return true;
    } catch (err) {
      toast.error(extractSupplierError(err, "Failed to save bank account."));
      return false;
    }
  };

  const handleSetPrimary = async (acct) => {
    try {
      await primaryMut.mutateAsync(acct.id);
      toast.success(`${acct.bank_name} marked as primary settlement account.`);
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  const handleToggleStatus = async (acct) => {
    try {
      await statusMut.mutateAsync({ id: acct.id, is_active: !acct.is_active });
      toast.success(`Bank account ${!acct.is_active ? "activated" : "deactivated"}.`);
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  const handleDelete = async (acct) => {
    try {
      await deleteMut.mutateAsync(acct.id);
      toast.success("Bank account deleted.");
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  if (isLoading) {
    return (
      <div className="p-10 flex justify-center">
        <span className="loading loading-spinner loading-md text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-base-content">Settlement Bank Accounts</h3>
          <p className="text-xs text-base-content/55">
            Beneficiary bank & UPI accounts used for NEFT, RTGS, and bill settlements
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          onClick={() => setModal({ open: true, data: null })}
        >
          Add Bank Account
        </Button>
      </div>

      {bankAccounts.length === 0 ? (
        <div className="p-10 rounded-3xl border border-dashed border-base-300 text-center space-y-2">
          <Landmark className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No bank accounts added yet</p>
          <p className="text-xs text-base-content/50">
            Save supplier bank IFSC & account details for fast settlement transfers.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bankAccounts.map((acct) => (
            <div
              key={acct.id}
              className={`p-5 rounded-3xl border transition-all flex flex-col justify-between ${
                acct.is_active
                  ? "bg-base-100 border-base-300 shadow-2xs"
                  : "bg-base-200/40 border-base-300 opacity-75"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Landmark className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm text-base-content truncate">
                          {acct.bank_name}
                        </span>
                        {acct.is_primary && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300">
                            <Star className="w-2.5 h-2.5 fill-current" /> Primary
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            BANK_TYPE_BADGE[acct.account_type] || BANK_TYPE_BADGE.other
                          }`}
                        >
                          {SUPPLIER_BANK_TYPE_LABELS[acct.account_type] || acct.account_type}
                        </span>
                      </div>
                      {acct.branch_name && (
                        <span className="text-[11px] text-base-content/55 block">
                          Branch: {acct.branch_name}
                        </span>
                      )}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(acct.is_active)}
                    onChange={() => handleToggleStatus(acct)}
                    className="toggle toggle-success toggle-xs shrink-0"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-2xl bg-base-200/45 border border-base-300/75 text-xs">
                  <div>
                    <span className="text-[10px] uppercase text-base-content/50 font-bold block">
                      Beneficiary Name
                    </span>
                    <span className="font-semibold text-base-content">{acct.account_holder_name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-base-content/50 font-bold block">
                      Account No
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-base-content">
                        {acct.account_number}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(acct.account_number, `acc-${acct.id}`)}
                        className="p-0.5 text-base-content/40 hover:text-primary cursor-pointer"
                        aria-label="Copy account number"
                      >
                        {copiedKey === `acc-${acct.id}` ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                  {acct.ifsc_code && (
                    <div>
                      <span className="text-[10px] uppercase text-base-content/50 font-bold block">
                        IFSC Code
                      </span>
                      <span className="font-mono font-bold text-primary">{acct.ifsc_code}</span>
                    </div>
                  )}
                  {acct.upi_id && (
                    <div>
                      <span className="text-[10px] uppercase text-base-content/50 font-bold block">
                        UPI ID
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <QrCode className="w-3 h-3" /> {acct.upi_id}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 mt-3 border-t border-base-200 text-xs">
                {!acct.is_primary && acct.is_active ? (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(acct)}
                    className="px-2 py-1 rounded-lg bg-base-200 hover:bg-primary/10 hover:text-primary text-[11px] font-semibold cursor-pointer"
                  >
                    Set Primary
                  </button>
                ) : (
                  <span className="text-[11px] text-base-content/40 font-semibold">
                    {acct.is_primary ? "Default Settlement Account" : "Inactive"}
                  </span>
                )}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setModal({ open: true, data: acct })}
                    className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                    aria-label="Edit bank account"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(acct)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete bank account"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SupplierBankAccountModal
        isOpen={modal.open}
        supplierId={supplierId}
        defaultHolderName={supplierName}
        initialData={modal.data}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setModal({ open: false, data: null })}
        onSubmit={handleSave}
      />
    </div>
  );
}

