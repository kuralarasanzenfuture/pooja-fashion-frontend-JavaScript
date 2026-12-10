import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  PackageCheck,
  Pencil,
  CheckCircle2,
  FileText,
  XCircle,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { ROUTES } from "../../../constants/routes.js";
import {
  useGoodsReceipt,
  useUpdateGoodsReceipt,
  usePostGoodsReceipt,
  useCancelGoodsReceipt,
} from "../hooks/useGoodsReceipts.js";
import { useCreatePurchaseInvoice } from "../hooks/usePurchaseInvoices.js";
import PurchaseStatusBadge from "../components/PurchaseStatusBadge.jsx";
import GoodsReceiptModal from "../components/GoodsReceiptModal.jsx";
import PurchaseInvoiceModal from "../components/PurchaseInvoiceModal.jsx";
import PurchaseConfirmActionModal from "../components/PurchaseConfirmActionModal.jsx";
import {
  PURCHASE_CODE_BADGE_CLASS,
  extractEntity,
  extractPurchaseError,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "../utils/purchaseHelper.js";

export default function GoodsReceiptViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: grnResp, isLoading } = useGoodsReceipt(id);
  const grn = useMemo(() => extractEntity(grnResp), [grnResp]);

  const [editOpen, setEditOpen] = useState(false);
  const [billOpen, setBillOpen] = useState(false);
  const [confirmType, setConfirmType] = useState(null);

  const updateGrn = useUpdateGoodsReceipt();
  const postGrn = usePostGoodsReceipt();
  const cancelGrn = useCancelGoodsReceipt();
  const createInv = useCreatePurchaseInvoice();

  const handleUpdate = async (payload, done) => {
    try {
      const res = await updateGrn.mutateAsync({ id: grn.id, data: payload });
      toast.success(res?.message || "GRN updated");
      setEditOpen(false);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to update GRN"));
    }
  };

  const handleBill = async (payload, done) => {
    try {
      const res = await createInv.mutateAsync(payload);
      const created = extractEntity(res);
      toast.success(res?.message || "Purchase Invoice created from GRN");
      setBillOpen(false);
      done?.();
      if (created?.id) navigate(`/purchases/invoices/${created.id}`);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create invoice"));
    }
  };

  const handleConfirm = async () => {
    try {
      if (confirmType === "post") await postGrn.mutateAsync(grn.id);
      else if (confirmType === "cancel") await cancelGrn.mutateAsync(grn.id);
      toast.success("Goods Receipt updated");
      setConfirmType(null);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Action failed"));
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-sm text-base-content/55">
        Loading Goods Receipt...
      </div>
    );
  }

  if (!grn?.id) {
    return (
      <div className="p-12 text-center space-y-3">
        <p className="text-sm font-bold text-base-content">Goods Receipt not found.</p>
        <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.PURCHASE_GOODS_RECEIPTS)}>
          Back to GRNs
        </Button>
      </div>
    );
  }

  const isDraft = grn.status === "draft";
  const isPosted = grn.status === "posted";

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title={`Goods Receipt ${grn.grn_number}`}
        subtitle={`${grn.supplier_name || "Supplier"} • Location: ${grn.location_name || ""}`}
        icon={PackageCheck}
        accent="emerald"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={ArrowLeft}
              onClick={() => navigate(ROUTES.PURCHASE_GOODS_RECEIPTS)}
            >
              All GRNs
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
                  onClick={() => setConfirmType("post")}
                >
                  Post to Stock
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  icon={XCircle}
                  onClick={() => setConfirmType("cancel")}
                >
                  Cancel
                </Button>
              </>
            )}
            {isPosted && (
              <Button
                variant="clip-six"
                size="sm"
                icon={FileText}
                onClick={() => setBillOpen(true)}
              >
                Convert to Tax Invoice
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className={PURCHASE_CODE_BADGE_CLASS}>{grn.grn_number}</span>
            <PurchaseStatusBadge status={grn.status} />
          </div>
          <h3 className="text-lg font-black text-base-content pt-1">{grn.supplier_name}</h3>
          <p className="text-xs text-base-content/60">
            Destination: {grn.location_name} ({grn.location_code})
          </p>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 space-y-1.5 shadow-sm text-xs">
          <div className="flex justify-between">
            <span className="text-base-content/55 font-semibold">Receipt Date</span>
            <span className="font-bold">{formatDate(grn.receipt_date)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/55 font-semibold">Challan / LR Ref</span>
            <span className="font-bold">{grn.supplier_delivery_reference || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/55 font-semibold">Linked PO</span>
            {grn.order_no ? (
              <button
                type="button"
                onClick={() => navigate(`/purchases/orders/${grn.purchase_order_id}`)}
                className="font-mono font-bold text-primary hover:underline cursor-pointer"
              >
                {grn.order_no}
              </button>
            ) : (
              <span className="font-bold">Direct</span>
            )}
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/55 font-semibold">Posted At</span>
            <span className="font-bold">{formatDateTime(grn.posted_at)}</span>
          </div>
        </div>

        <div className="rounded-3xl border border-emerald-200/60 dark:border-emerald-800/40 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent p-5 flex flex-col justify-center shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            QC Acceptance Summary
          </span>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1 tabular-nums">
            {(grn.items || []).reduce((s, it) => s + Number(it.accepted_quantity || 0), 0)} Accepted
          </div>
          <span className="text-xs text-base-content/60 mt-1 tabular-nums">
            {(grn.items || []).reduce((s, it) => s + Number(it.rejected_quantity || 0), 0)} Rejected
            out of {(grn.items || []).reduce((s, it) => s + Number(it.received_quantity || 0), 0)} total received
          </span>
        </div>
      </div>

      <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-base-200">
          <h3 className="text-sm font-black text-base-content">
            Inspected Line Items ({grn.items?.length || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="table w-full">
            <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
              <tr>
                <th>Item / Variant</th>
                <th className="text-right">Received</th>
                <th className="text-right">Accepted</th>
                <th className="text-right">Rejected</th>
                <th className="text-right">Unit Cost</th>
                <th>Rejection Reason</th>
              </tr>
            </thead>
            <tbody>
              {(grn.items || []).map((it) => (
                <tr key={it.id} className="border-b border-base-200/60">
                  <td>
                    <div className="font-bold text-sm text-base-content">{it.product_name}</div>
                    <div className="text-[11px] font-mono text-base-content/55">
                      {it.variant_name || it.variant_code || ""} ({it.unit_code || it.unit_name || "PCS"})
                    </div>
                  </td>
                  <td className="text-right font-bold tabular-nums">{it.received_quantity}</td>
                  <td className="text-right font-black text-emerald-600 tabular-nums">
                    {it.accepted_quantity}
                  </td>
                  <td className="text-right font-bold text-rose-600 tabular-nums">
                    {it.rejected_quantity}
                  </td>
                  <td className="text-right tabular-nums">{formatCurrency(it.unit_cost)}</td>
                  <td className="text-xs text-base-content/65">{it.rejection_reason || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {grn.notes && (
          <div className="px-5 py-3 bg-base-200/30 border-t border-base-200 text-xs text-base-content/75">
            <span className="font-bold">Inspection Notes:</span> {grn.notes}
          </div>
        )}
      </div>

      <GoodsReceiptModal
        isOpen={editOpen}
        initialData={grn}
        onClose={() => setEditOpen(false)}
        saving={updateGrn.isPending}
        onSubmit={handleUpdate}
      />

      <PurchaseInvoiceModal
        isOpen={billOpen}
        sourceGoodsReceipt={grn}
        onClose={() => setBillOpen(false)}
        saving={createInv.isPending}
        onSubmit={handleBill}
      />

      <PurchaseConfirmActionModal
        isOpen={Boolean(confirmType)}
        highlightCode={grn.grn_number}
        title={confirmType === "post" ? "Post GRN to Stock" : "Cancel Goods Receipt"}
        tone={confirmType === "post" ? "stock" : "warning"}
        confirmLabel={confirmType === "post" ? "Post to Stock" : "Cancel GRN"}
        description={
          confirmType === "post"
            ? `Post accepted quantities of ${grn.grn_number} into warehouse inventory (${grn.location_name})?`
            : `Cancel draft GRN ${grn.grn_number}?`
        }
        loading={postGrn.isPending || cancelGrn.isPending}
        onClose={() => setConfirmType(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
