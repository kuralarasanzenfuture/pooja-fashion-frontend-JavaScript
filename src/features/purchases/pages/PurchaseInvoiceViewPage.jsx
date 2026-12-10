import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Pencil,
  CheckCircle2,
  Banknote,
  RotateCcw,
  XCircle,
  Trash2,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { ROUTES } from "../../../constants/routes.js";
import {
  usePurchaseInvoice,
  useUpdatePurchaseInvoice,
  usePostPurchaseInvoice,
  useCancelPurchaseInvoice,
} from "../hooks/usePurchaseInvoices.js";
import { useCreatePurchasePayment } from "../hooks/usePurchasePayments.js";
import {
  useAllocationsByInvoice,
  useDeleteAllocation,
} from "../hooks/usePurchasePaymentAllocations.js";
import {
  usePurchaseReturnsByInvoice,
  useCreatePurchaseReturn,
} from "../hooks/usePurchaseReturns.js";
import PurchaseStatusBadge from "../components/PurchaseStatusBadge.jsx";
import PurchaseInvoiceModal from "../components/PurchaseInvoiceModal.jsx";
import PurchasePaymentModal from "../components/PurchasePaymentModal.jsx";
import PurchaseReturnModal from "../components/PurchaseReturnModal.jsx";
import PurchaseConfirmActionModal from "../components/PurchaseConfirmActionModal.jsx";
import {
  PURCHASE_CODE_BADGE_CLASS,
  extractEntity,
  extractList,
  extractPurchaseError,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "../utils/purchaseHelper.js";

export default function PurchaseInvoiceViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: invResp, isLoading } = usePurchaseInvoice(id);
  const inv = useMemo(() => extractEntity(invResp), [invResp]);

  const { data: allocResp } = useAllocationsByInvoice(id, { enabled: Boolean(id) });
  const allocations = useMemo(
    () => extractList(allocResp, ["purchase_payment_allocations", "allocations"]),
    [allocResp]
  );

  const { data: retResp } = usePurchaseReturnsByInvoice(id, { enabled: Boolean(id) });
  const returns = useMemo(() => extractList(retResp, ["purchase_returns"]), [retResp]);

  const [editOpen, setEditOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [confirmState, setConfirmState] = useState(null); // { type, alloc? }

  const updateInv = useUpdatePurchaseInvoice();
  const postInv = usePostPurchaseInvoice();
  const cancelInv = useCancelPurchaseInvoice();
  const createPay = useCreatePurchasePayment();
  const releaseAlloc = useDeleteAllocation();
  const createReturn = useCreatePurchaseReturn();

  const handleUpdate = async (payload, done) => {
    try {
      const res = await updateInv.mutateAsync({ id: inv.id, data: payload });
      toast.success(res?.message || "Invoice updated");
      setEditOpen(false);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to update invoice"));
    }
  };

  const handlePay = async (payload, done) => {
    try {
      const res = await createPay.mutateAsync(payload);
      toast.success(res?.message || "Payment recorded & allocated");
      setPayOpen(false);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to record payment"));
    }
  };

  const handleCreateReturn = async (payload, done) => {
    try {
      const res = await createReturn.mutateAsync(payload);
      toast.success(res?.message || "Purchase Return recorded");
      setReturnOpen(false);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to record return"));
    }
  };

  const handleConfirm = async () => {
    if (!confirmState) return;
    try {
      if (confirmState.type === "post") await postInv.mutateAsync(inv.id);
      else if (confirmState.type === "cancel") await cancelInv.mutateAsync(inv.id);
      else if (confirmState.type === "release_alloc" && confirmState.alloc) {
        await releaseAlloc.mutateAsync(confirmState.alloc.id);
      }
      toast.success("Invoice updated");
      setConfirmState(null);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Action failed"));
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-sm text-base-content/55">
        Loading Purchase Invoice...
      </div>
    );
  }

  if (!inv?.id) {
    return (
      <div className="p-12 text-center space-y-3">
        <p className="text-sm font-bold text-base-content">Purchase Invoice not found.</p>
        <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.PURCHASE_INVOICES)}>
          Back to Invoices
        </Button>
      </div>
    );
  }

  const isDraft = inv.status === "draft";
  const canPay =
    (inv.status === "posted" || inv.status === "partially_paid") && Number(inv.balance_due || 0) > 0;
  const canReturn = ["posted", "partially_paid", "paid"].includes(inv.status);
  const canCancel = isDraft || inv.status === "posted";

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title={`Invoice ${inv.invoice_number}`}
        subtitle={`Vendor Bill: ${inv.supplier_invoice_number} • ${inv.supplier_name || ""}`}
        icon={FileText}
        accent="violet"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={ArrowLeft}
              onClick={() => navigate(ROUTES.PURCHASE_INVOICES)}
            >
              All Invoices
            </Button>
            {isDraft && (
              <>
                <Button variant="outline" size="sm" icon={Pencil} onClick={() => setEditOpen(true)}>
                  Edit Draft
                </Button>
                <Button
                  variant="clip-six"
                  size="sm"
                  icon={CheckCircle2}
                  onClick={() => setConfirmState({ type: "post" })}
                >
                  Post to AP Ledger
                </Button>
              </>
            )}
            {canPay && (
              <Button variant="clip-six" size="sm" icon={Banknote} onClick={() => setPayOpen(true)}>
                Record Payment
              </Button>
            )}
            {canReturn && (
              <Button variant="outline" size="sm" icon={RotateCcw} onClick={() => setReturnOpen(true)}>
                Issue Return
              </Button>
            )}
            {canCancel && (
              <Button
                variant="destructive"
                size="sm"
                icon={XCircle}
                onClick={() => setConfirmState({ type: "cancel" })}
              >
                Cancel
              </Button>
            )}
          </div>
        }
      />

      {/* Metadata & Tax Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className={PURCHASE_CODE_BADGE_CLASS}>{inv.invoice_number}</span>
            <PurchaseStatusBadge status={inv.status} />
          </div>
          <h3 className="text-lg font-black text-base-content pt-1">{inv.supplier_name}</h3>
          <p className="text-xs text-base-content/60">
            Vendor Bill: <span className="font-mono font-bold">{inv.supplier_invoice_number}</span>
          </p>
          <div className="text-xs text-base-content/60 space-y-0.5 pt-1">
            <div>Date: {formatDate(inv.invoice_date)} • Due: {formatDate(inv.due_date)}</div>
            {inv.order_no && (
              <div>
                PO:{" "}
                <button
                  type="button"
                  onClick={() => navigate(`/purchases/orders/${inv.purchase_order_id}`)}
                  className="font-mono font-bold text-primary hover:underline cursor-pointer"
                >
                  {inv.order_no}
                </button>
              </div>
            )}
            {inv.grn_number && (
              <div>
                GRN:{" "}
                <button
                  type="button"
                  onClick={() => navigate(`/purchases/goods-receipts/${inv.goods_receipt_id}`)}
                  className="font-mono font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  {inv.grn_number}
                </button>
              </div>
            )}
            {inv.posted_at && <div>Posted: {formatDateTime(inv.posted_at)}</div>}
          </div>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 space-y-1.5 shadow-sm text-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-base-content/50 mb-1">
            GST & Charges Breakdown
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/60">Taxable Value</span>
            <span className="font-bold tabular-nums">{formatCurrency(inv.taxable_amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/60">CGST / SGST / IGST</span>
            <span className="font-bold tabular-nums">
              {formatCurrency(inv.cgst_amount)} / {formatCurrency(inv.sgst_amount)} /{" "}
              {formatCurrency(inv.igst_amount)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/60">Cess / Freight / Other</span>
            <span className="font-bold tabular-nums">
              {formatCurrency(inv.cess_amount)} / {formatCurrency(inv.freight_amount)} /{" "}
              {formatCurrency(inv.other_charges)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/60">Discount / Round-off</span>
            <span className="font-bold tabular-nums">
              -{formatCurrency(inv.discount_amount)} / {formatCurrency(inv.round_off)}
            </span>
          </div>
        </div>

        <div className="rounded-3xl border border-violet-200/60 dark:border-violet-800/40 bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-transparent p-5 space-y-1.5 shadow-sm text-xs">
          <div className="flex justify-between">
            <span className="font-semibold text-base-content/65">Grand Total</span>
            <span className="font-black text-base tabular-nums">
              {formatCurrency(inv.grand_total)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-base-content/65">Allocated Payments</span>
            <span className="font-bold text-emerald-600 tabular-nums">
              -{formatCurrency(inv.paid_amount)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-base-content/65">Purchase Returns</span>
            <span className="font-bold text-amber-600 tabular-nums">
              -{formatCurrency(inv.returned_amount)}
            </span>
          </div>
          <div className="pt-2 border-t border-violet-300/40 flex justify-between items-center">
            <span className="font-black uppercase text-rose-600">Balance Due</span>
            <span className="text-xl font-black text-rose-600 tabular-nums">
              {formatCurrency(inv.balance_due)}
            </span>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-base-200">
          <h3 className="text-sm font-black text-base-content">
            Billed Line Items ({inv.items?.length || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="table w-full">
            <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
              <tr>
                <th>Item / SKU</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Unit Cost</th>
                <th className="text-right">Taxable</th>
                <th className="text-right">CGST</th>
                <th className="text-right">SGST</th>
                <th className="text-right">IGST</th>
                <th className="text-right">Line Total</th>
              </tr>
            </thead>
            <tbody>
              {(inv.items || []).map((it) => (
                <tr key={it.id} className="border-b border-base-200/60">
                  <td>
                    <div className="font-bold text-sm">{it.product_name_snapshot || "Item"}</div>
                    <div className="text-[11px] font-mono text-base-content/55">
                      {it.variant_name_snapshot || ""} • {it.sku_snapshot || ""}{" "}
                      {it.unit_code ? `(${it.unit_code})` : ""}
                    </div>
                  </td>
                  <td className="text-right font-bold tabular-nums">{it.quantity}</td>
                  <td className="text-right tabular-nums">{formatCurrency(it.unit_cost)}</td>
                  <td className="text-right tabular-nums">{formatCurrency(it.taxable_amount)}</td>
                  <td className="text-right tabular-nums text-xs">{formatCurrency(it.cgst_amount)}</td>
                  <td className="text-right tabular-nums text-xs">{formatCurrency(it.sgst_amount)}</td>
                  <td className="text-right tabular-nums text-xs">{formatCurrency(it.igst_amount)}</td>
                  <td className="text-right font-black tabular-nums">
                    {formatCurrency(it.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Allocations & Linked Returns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-base-200 flex items-center justify-between">
            <h3 className="text-sm font-black text-base-content">
              Payment Allocations ({allocations.length})
            </h3>
            {canPay && (
              <Button variant="outline" size="xs" icon={Banknote} onClick={() => setPayOpen(true)}>
                Pay Now
              </Button>
            )}
          </div>
          {allocations.length === 0 ? (
            <div className="p-6 text-center text-xs text-base-content/55">
              No payment vouchers allocated to this bill yet.
            </div>
          ) : (
            <div className="divide-y divide-base-200/70">
              {allocations.map((a) => (
                <div key={a.id} className="px-5 py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs font-bold text-primary">
                      {a.payment_number}
                    </div>
                    <div className="text-[11px] text-base-content/55">
                      {formatDate(a.payment_date)} • {a.payment_status}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-emerald-600 tabular-nums">
                      {formatCurrency(a.allocated_amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmState({ type: "release_alloc", alloc: a })}
                      className="btn btn-ghost btn-xs btn-circle text-rose-500"
                      title="Release Allocation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-base-200 flex items-center justify-between">
            <h3 className="text-sm font-black text-base-content">
              Linked Purchase Returns ({returns.length})
            </h3>
            {canReturn && (
              <Button variant="outline" size="xs" icon={RotateCcw} onClick={() => setReturnOpen(true)}>
                New Return
              </Button>
            )}
          </div>
          {returns.length === 0 ? (
            <div className="p-6 text-center text-xs text-base-content/55">
              No purchase returns issued against this invoice.
            </div>
          ) : (
            <div className="divide-y divide-base-200/70">
              {returns.map((ret) => (
                <div key={ret.id} className="px-5 py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-rose-600">
                        {ret.return_number}
                      </span>
                      <PurchaseStatusBadge status={ret.status} />
                    </div>
                    <div className="text-[11px] text-base-content/55">
                      {formatDate(ret.return_date)} • {ret.reason || ret.settlement_type}
                    </div>
                  </div>
                  <span className="font-black text-sm text-amber-600 tabular-nums">
                    {formatCurrency(ret.grand_total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <PurchaseInvoiceModal
        isOpen={editOpen}
        initialData={inv}
        onClose={() => setEditOpen(false)}
        saving={updateInv.isPending}
        onSubmit={handleUpdate}
      />

      <PurchasePaymentModal
        isOpen={payOpen}
        sourceInvoice={inv}
        onClose={() => setPayOpen(false)}
        saving={createPay.isPending}
        onSubmit={handlePay}
      />

      <PurchaseReturnModal
        isOpen={returnOpen}
        sourceInvoice={inv}
        onClose={() => setReturnOpen(false)}
        saving={createReturn.isPending}
        onSubmit={handleCreateReturn}
      />

      <PurchaseConfirmActionModal
        isOpen={Boolean(confirmState)}
        highlightCode={confirmState?.alloc?.payment_number || inv.invoice_number}
        title={
          confirmState?.type === "post"
            ? "Post Invoice to AP Ledger"
            : confirmState?.type === "release_alloc"
            ? "Release Payment Allocation"
            : "Cancel Purchase Invoice"
        }
        tone={confirmState?.type === "post" ? "post" : "warning"}
        confirmLabel={
          confirmState?.type === "post"
            ? "Post Invoice"
            : confirmState?.type === "release_alloc"
            ? "Release"
            : "Cancel Invoice"
        }
        description={
          confirmState?.type === "post"
            ? `Post ${inv.invoice_number} to ${inv.supplier_name}'s payable ledger?`
            : confirmState?.type === "release_alloc"
            ? `Release ${formatCurrency(confirmState?.alloc?.allocated_amount)} allocation from ${confirmState?.alloc?.payment_number}? Invoice balance_due will recalculate automatically.`
            : `Cancel ${inv.invoice_number}?`
        }
        loading={postInv.isPending || cancelInv.isPending || releaseAlloc.isPending}
        onClose={() => setConfirmState(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
