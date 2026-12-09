import { useState } from "react";
import {
  X,
  CreditCard,
  CheckCircle2,
  Ban,
  Trash2,
  Plus,
  Layers,
  AlertTriangle,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { toast } from "../../../common/components/toast/index.js";
import {
  useCustomerReceipt,
  usePostCustomerReceipt,
  useCancelCustomerReceipt,
  useDeleteCustomerReceipt,
  useCreateReceiptAllocation,
  useDeleteReceiptAllocation,
} from "../hooks/useCustomerReceipts.js";
import {
  PAYMENT_METHOD_LABELS,
  RECEIPT_STATUS_META,
  formatCurrency,
  formatDateTime,
  extractCustomerError,
} from "../utils/customerHelper.js";

export default function CustomerReceiptDetailsModal({
  isOpen = false,
  receiptId = null,
  onClose,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(receiptId),
    onClose
  );

  const { data: receiptResp, isLoading } = useCustomerReceipt(receiptId, {
    enabled: Boolean(isOpen && receiptId),
  });
  const receipt = receiptResp?.data || receiptResp || null;

  const postMut = usePostCustomerReceipt();
  const cancelMut = useCancelCustomerReceipt();
  const deleteDraftMut = useDeleteCustomerReceipt();
  const allocMut = useCreateReceiptAllocation();
  const delAllocMut = useDeleteReceiptAllocation();

  const [salesId, setSalesId] = useState("");
  const [allocAmount, setAllocAmount] = useState("");
  const [cancelMode, setCancelMode] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [releaseAllocs, setReleaseAllocs] = useState(true);

  if (!isRendered || !receiptId) return null;

  const st = RECEIPT_STATUS_META[receipt?.status] || RECEIPT_STATUS_META.posted;
  const allocations = Array.isArray(receipt?.allocations) ? receipt.allocations : [];
  const unallocated = Number(receipt?.unallocated_amount ?? 0);

  const handleAddAllocation = async (e) => {
    e.preventDefault();
    if (!salesId || !allocAmount || Number(allocAmount) <= 0) {
      toast.error("Enter valid Sales Invoice ID and allocation amount.");
      return;
    }
    try {
      await allocMut.mutateAsync({
        company_id: Number(receipt.company_id),
        receipt_id: Number(receipt.id),
        sales_id: Number(salesId),
        allocated_amount: Number(allocAmount),
      });
      toast.success("Invoice allocation added.");
      setSalesId("");
      setAllocAmount("");
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to allocate receipt."));
    }
  };

  const handleRemoveAllocation = async (allocId) => {
    try {
      await delAllocMut.mutateAsync(allocId);
      toast.success("Allocation removed.");
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to remove allocation."));
    }
  };

  const handlePostDraft = async () => {
    try {
      await postMut.mutateAsync({ id: receipt.id, data: {} });
      toast.success(`Receipt ${receipt.receipt_no} posted to ledger.`);
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to post receipt."));
    }
  };

  const handleConfirmCancel = async () => {
    try {
      await cancelMut.mutateAsync({
        id: receipt.id,
        data: {
          cancellation_reason: cancelReason.trim() || "Cancelled by operator",
          release_allocations: releaseAllocs,
        },
      });
      toast.success(`Receipt ${receipt.receipt_no} cancelled and reversed in ledger.`);
      setCancelMode(false);
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to cancel receipt."));
    }
  };

  const handleDeleteDraft = async () => {
    try {
      await deleteDraftMut.mutateAsync(receipt.id);
      toast.success(`Draft receipt ${receipt.receipt_no} deleted.`);
      handleClose();
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to delete draft."));
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-base-content font-mono">
                  {receipt?.receipt_no || `Receipt #${receiptId}`}
                </h3>
                {receipt && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${st.badge}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                    {st.label}
                  </span>
                )}
              </div>
              <p className="text-xs text-base-content/60">
                {receipt?.customer_name || "Loading..."}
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

        <div className="p-6 space-y-5 overflow-y-auto">
          {isLoading || !receipt ? (
            <div className="py-12 flex justify-center">
              <span className="loading loading-spinner loading-md text-primary" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300">
                  <span className="text-[10px] font-bold uppercase text-base-content/50 block">
                    Total Receipt
                  </span>
                  <span className="text-base font-black font-mono text-base-content mt-0.5 block">
                    {formatCurrency(receipt.amount)}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 block">
                    Allocated
                  </span>
                  <span className="text-base font-black font-mono text-emerald-600 mt-0.5 block">
                    {formatCurrency(receipt.allocated_amount)}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                  <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300 block">
                    Unallocated
                  </span>
                  <span className="text-base font-black font-mono text-amber-600 mt-0.5 block">
                    {formatCurrency(unallocated)}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-base-300 bg-base-100 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-base-content/50 block">Payment Method</span>
                  <span className="font-bold text-base-content">
                    {PAYMENT_METHOD_LABELS[receipt.payment_method] || receipt.payment_method}
                  </span>
                </div>
                <div>
                  <span className="text-base-content/50 block">Receipt Date</span>
                  <span className="font-semibold text-base-content">
                    {formatDateTime(receipt.receipt_date)}
                  </span>
                </div>
                <div>
                  <span className="text-base-content/50 block">Reference / UTR</span>
                  <span className="font-mono font-semibold text-base-content">
                    {receipt.reference_no || "—"}
                  </span>
                </div>
                {receipt.bank_name && (
                  <div>
                    <span className="text-base-content/50 block">Bank Name</span>
                    <span className="font-semibold">{receipt.bank_name}</span>
                  </div>
                )}
                {receipt.cheque_no && (
                  <div>
                    <span className="text-base-content/50 block">Cheque No</span>
                    <span className="font-mono font-semibold">{receipt.cheque_no}</span>
                  </div>
                )}
                {receipt.notes && (
                  <div className="col-span-2 sm:col-span-3">
                    <span className="text-base-content/50 block">Notes</span>
                    <span className="text-base-content/80">{receipt.notes}</span>
                  </div>
                )}
              </div>

              {/* Invoice Allocations Section */}
              <div className="p-4 rounded-2xl border border-base-300 bg-base-200/30 space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-base-content flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-primary" />
                  Invoice Allocations ({allocations.length})
                </h4>

                {allocations.length === 0 ? (
                  <p className="text-xs text-base-content/55">
                    No invoice allocations linked yet. Balance remains as unallocated customer credit.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {allocations.map((al) => (
                      <div
                        key={al.id}
                        className="px-3.5 py-2.5 rounded-xl bg-base-100 border border-base-300 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-primary">
                            Sales Invoice #{al.sales_id}
                          </span>
                          <span className="text-base-content/50 ml-2">
                            {formatDateTime(al.allocated_at)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-bold text-base-content">
                            {formatCurrency(al.allocated_amount)}
                          </span>
                          {receipt.status === "posted" && (
                            <button
                              type="button"
                              onClick={() => handleRemoveAllocation(al.id)}
                              className="p-1 rounded-lg hover:bg-rose-500/10 text-base-content/50 hover:text-rose-600 cursor-pointer"
                              aria-label="Remove allocation"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {receipt.status === "posted" && unallocated > 0 && (
                  <form onSubmit={handleAddAllocation} className="pt-2 flex flex-wrap gap-2">
                    <input
                      type="number"
                      min="1"
                      placeholder="Sales ID"
                      value={salesId}
                      onChange={(e) => setSalesId(e.target.value)}
                      className="flex-1 min-w-[110px] px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                    />
                    <input
                      type="number"
                      min="0.01"
                      max={unallocated}
                      step="0.01"
                      placeholder={`Amount (max ${unallocated})`}
                      value={allocAmount}
                      onChange={(e) => setAllocAmount(e.target.value)}
                      className="flex-1 min-w-[130px] px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                    />
                    <Button
                      type="submit"
                      variant="clip-six"
                      size="xs"
                      icon={Plus}
                      loading={allocMut.isPending}
                    >
                      Allocate
                    </Button>
                  </form>
                )}
              </div>

              {cancelMode && (
                <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/25 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-600">
                    <AlertTriangle className="w-4 h-4" />
                    Cancel Receipt & Post Offsetting Reversal Entry
                  </div>
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancellation (e.g. Cheque bounced / Entered in error)"
                    className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 text-xs"
                  />
                  {allocations.length > 0 && (
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={releaseAllocs}
                        onChange={(e) => setReleaseAllocs(e.target.checked)}
                        className="checkbox checkbox-error checkbox-xs"
                      />
                      <span>Release {allocations.length} existing invoice allocation(s)</span>
                    </label>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="outline" size="xs" onClick={() => setCancelMode(false)}>
                      Keep Receipt
                    </Button>
                    <Button
                      variant="destructive"
                      size="xs"
                      icon={Ban}
                      loading={cancelMut.isPending}
                      onClick={handleConfirmCancel}
                    >
                      Confirm Cancel & Reverse
                    </Button>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-base-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {receipt.status === "draft" && (
                    <>
                      <Button
                        variant="clip-six"
                        size="sm"
                        icon={CheckCircle2}
                        loading={postMut.isPending}
                        onClick={handlePostDraft}
                      >
                        Post to Ledger
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        icon={Trash2}
                        loading={deleteDraftMut.isPending}
                        onClick={handleDeleteDraft}
                      >
                        Delete Draft
                      </Button>
                    </>
                  )}
                  {receipt.status === "posted" && !cancelMode && (
                    <Button
                      variant="destructive"
                      size="sm"
                      icon={Ban}
                      onClick={() => setCancelMode(true)}
                    >
                      Cancel & Reverse Receipt
                    </Button>
                  )}
                </div>

                <Button variant="outline" size="sm" onClick={handleClose}>
                  Close
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

