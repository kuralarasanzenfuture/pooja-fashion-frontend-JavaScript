import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  Send,
  CheckCircle2,
  PackageCheck,
  FileText,
  Pencil,
  XCircle,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { ROUTES } from "../../../constants/routes.js";
import {
  usePurchaseOrder,
  useUpdatePurchaseOrder,
  useSendPurchaseOrder,
  useApprovePurchaseOrder,
  useCancelPurchaseOrder,
} from "../hooks/usePurchaseOrders.js";
import { useGoodsReceiptsByPO, useCreateGoodsReceipt } from "../hooks/useGoodsReceipts.js";
import { useCreatePurchaseInvoice } from "../hooks/usePurchaseInvoices.js";
import PurchaseStatusBadge from "../components/PurchaseStatusBadge.jsx";
import PurchaseOrderModal from "../components/PurchaseOrderModal.jsx";
import GoodsReceiptModal from "../components/GoodsReceiptModal.jsx";
import PurchaseInvoiceModal from "../components/PurchaseInvoiceModal.jsx";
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

export default function PurchaseOrderViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: poResp, isLoading } = usePurchaseOrder(id);
  const po = useMemo(() => extractEntity(poResp), [poResp]);

  const { data: grnsResp } = useGoodsReceiptsByPO(id, { enabled: Boolean(id) });
  const linkedGrns = useMemo(() => extractList(grnsResp, ["goods_receipts"]), [grnsResp]);

  const [editOpen, setEditOpen] = useState(false);
  const [grnOpen, setGrnOpen] = useState(false);
  const [invOpen, setInvOpen] = useState(false);
  const [confirmType, setConfirmType] = useState(null);

  const updatePO = useUpdatePurchaseOrder();
  const sendPO = useSendPurchaseOrder();
  const approvePO = useApprovePurchaseOrder();
  const cancelPO = useCancelPurchaseOrder();
  const createGrn = useCreateGoodsReceipt();
  const createInv = useCreatePurchaseInvoice();

  const handleUpdatePO = async (payload, done) => {
    try {
      const res = await updatePO.mutateAsync({ id: po.id, data: payload });
      toast.success(res?.message || "Purchase Order updated");
      setEditOpen(false);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to update Purchase Order"));
    }
  };

  const handleCreateGrn = async (payload, done) => {
    try {
      const res = await createGrn.mutateAsync(payload);
      toast.success(res?.message || "Goods Receipt created");
      setGrnOpen(false);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create GRN"));
    }
  };

  const handleCreateInvoice = async (payload, done) => {
    try {
      const res = await createInv.mutateAsync(payload);
      const created = extractEntity(res);
      toast.success(res?.message || "Purchase Invoice created");
      setInvOpen(false);
      done?.();
      if (created?.id) navigate(`/purchases/invoices/${created.id}`);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create Purchase Invoice"));
    }
  };

  const handleConfirm = async () => {
    try {
      if (confirmType === "send") await sendPO.mutateAsync(po.id);
      else if (confirmType === "approve") await approvePO.mutateAsync(po.id);
      else if (confirmType === "cancel") await cancelPO.mutateAsync(po.id);
      toast.success("Purchase Order status updated");
      setConfirmType(null);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to update order status"));
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-sm text-base-content/55">
        Loading purchase order details...
      </div>
    );
  }

  if (!po?.id) {
    return (
      <div className="p-12 text-center space-y-3">
        <p className="text-sm font-bold text-base-content">Purchase order not found.</p>
        <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.PURCHASE_ORDERS)}>
          Back to Purchase Orders
        </Button>
      </div>
    );
  }

  const st = po.order_status;
  const canEdit = st === "draft";
  const canSend = st === "draft";
  const canApprove = st === "draft" || st === "sent";
  const canReceive = st === "approved" || st === "partially_received";
  const canBill = st !== "cancelled";
  const canCancel = st === "draft" || st === "sent" || st === "approved";

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title={`Purchase Order ${po.order_no}`}
        subtitle={`${po.supplier_name || "Supplier"} • Order Date ${formatDate(po.order_date)}`}
        icon={ClipboardList}
        accent="indigo"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={ArrowLeft}
              onClick={() => navigate(ROUTES.PURCHASE_ORDERS)}
            >
              All POs
            </Button>
            {canEdit && (
              <Button variant="outline" size="sm" icon={Pencil} onClick={() => setEditOpen(true)}>
                Edit Draft
              </Button>
            )}
            {canSend && (
              <Button
                variant="outline"
                size="sm"
                icon={Send}
                onClick={() => setConfirmType("send")}
              >
                Send
              </Button>
            )}
            {canApprove && (
              <Button
                variant="success"
                size="sm"
                icon={CheckCircle2}
                onClick={() => setConfirmType("approve")}
              >
                Approve PO
              </Button>
            )}
            {canReceive && (
              <Button
                variant="clip-six"
                size="sm"
                icon={PackageCheck}
                onClick={() => setGrnOpen(true)}
              >
                Receive Goods (GRN)
              </Button>
            )}
            {canBill && (
              <Button
                variant="outline"
                size="sm"
                icon={FileText}
                onClick={() => setInvOpen(true)}
              >
                Create Bill
              </Button>
            )}
            {canCancel && (
              <Button
                variant="destructive"
                size="sm"
                icon={XCircle}
                onClick={() => setConfirmType("cancel")}
              >
                Cancel
              </Button>
            )}
          </div>
        }
      />

      {/* Header Metadata Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className={PURCHASE_CODE_BADGE_CLASS}>{po.order_no}</span>
            <PurchaseStatusBadge status={po.order_status} />
          </div>
          <h3 className="text-lg font-black text-base-content pt-1">{po.supplier_name}</h3>
          <p className="text-xs text-base-content/60">
            Code: {po.supplier_code} {po.branch_name ? `• Branch: ${po.branch_name}` : ""}
          </p>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 space-y-1.5 shadow-sm text-xs">
          <div className="flex justify-between">
            <span className="text-base-content/55 font-semibold">Order Date</span>
            <span className="font-bold">{formatDate(po.order_date)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/55 font-semibold">Expected Delivery</span>
            <span className="font-bold">{formatDate(po.expected_delivery_date)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/55 font-semibold">Vendor Quote / Ref</span>
            <span className="font-bold">{po.supplier_reference || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/55 font-semibold">Approved At</span>
            <span className="font-bold">{formatDateTime(po.approved_at)}</span>
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-200/60 dark:border-indigo-800/40 bg-gradient-to-br from-indigo-500/10 via-violet-500/5 to-transparent p-5 space-y-1.5 shadow-sm text-xs">
          <div className="flex justify-between">
            <span className="text-base-content/65 font-semibold">Subtotal</span>
            <span className="font-bold tabular-nums">{formatCurrency(po.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/65 font-semibold">Discount</span>
            <span className="font-bold text-amber-600 tabular-nums">
              -{formatCurrency(po.discount_amount)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-base-content/65 font-semibold">Tax</span>
            <span className="font-bold tabular-nums">{formatCurrency(po.tax_amount)}</span>
          </div>
          <div className="pt-2 border-t border-indigo-300/40 flex justify-between items-center">
            <span className="font-black text-indigo-700 dark:text-indigo-300 uppercase">
              Grand Total
            </span>
            <span className="text-xl font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
              {formatCurrency(po.grand_total)}
            </span>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-base-200">
          <h3 className="text-sm font-black text-base-content">
            Ordered Items & Receiving Progress ({po.items?.length || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="table w-full">
            <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
              <tr>
                <th>Item / SKU</th>
                <th className="text-right">Ordered</th>
                <th className="text-right">Received</th>
                <th className="text-right">Pending</th>
                <th className="text-right">Unit Cost</th>
                <th className="text-right">GST</th>
                <th className="text-right">Line Total</th>
              </tr>
            </thead>
            <tbody>
              {(po.items || []).map((item) => {
                const ordered = Number(item.ordered_quantity || 0);
                const received = Number(item.received_quantity || 0);
                const pct = ordered > 0 ? Math.min(100, Math.round((received / ordered) * 100)) : 0;
                return (
                  <tr key={item.id} className="border-b border-base-200/60">
                    <td>
                      <div className="font-bold text-sm text-base-content">{item.product_name}</div>
                      <div className="text-[11px] font-mono text-base-content/55">
                        {item.variant_name || ""} • SKU: {item.sku} ({item.unit_code || item.unit_name || "PCS"})
                      </div>
                    </td>
                    <td className="text-right font-bold tabular-nums">{ordered}</td>
                    <td className="text-right font-bold text-emerald-600 tabular-nums">
                      <div>{received}</div>
                      <div className="w-16 h-1.5 bg-base-200 rounded-full overflow-hidden ml-auto mt-1">
                        <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td className="text-right font-bold text-amber-600 tabular-nums">
                      {item.pending_quantity ?? Math.max(0, ordered - received)}
                    </td>
                    <td className="text-right tabular-nums">{formatCurrency(item.unit_cost)}</td>
                    <td className="text-right text-xs tabular-nums">
                      {item.tax_rate}% ({formatCurrency(item.tax_amount)})
                    </td>
                    <td className="text-right font-black tabular-nums">
                      {formatCurrency(item.line_total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {po.notes && (
          <div className="px-5 py-3 bg-base-200/30 border-t border-base-200 text-xs text-base-content/75">
            <span className="font-bold">Notes:</span> {po.notes}
          </div>
        )}
      </div>

      {/* Linked GRNs */}
      <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-base-200 flex items-center justify-between">
          <h3 className="text-sm font-black text-base-content">
            Goods Receipts Against This PO ({linkedGrns.length})
          </h3>
          {canReceive && (
            <Button variant="outline" size="xs" icon={PackageCheck} onClick={() => setGrnOpen(true)}>
              New GRN
            </Button>
          )}
        </div>
        {linkedGrns.length === 0 ? (
          <div className="p-8 text-center text-xs text-base-content/55">
            No Goods Receipts recorded yet for {po.order_no}.
          </div>
        ) : (
          <div className="divide-y divide-base-200/70">
            {linkedGrns.map((grn) => (
              <div
                key={grn.id}
                onClick={() => navigate(`/purchases/goods-receipts/${grn.id}`)}
                className="px-5 py-3.5 flex items-center justify-between hover:bg-base-200/40 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className={PURCHASE_CODE_BADGE_CLASS}>{grn.grn_number}</span>
                  <PurchaseStatusBadge status={grn.status} />
                  <span className="text-xs font-semibold text-base-content">
                    {grn.location_name} • {formatDate(grn.receipt_date)}
                  </span>
                </div>
                <span className="text-xs font-bold text-base-content/60">
                  {grn.item_count || 0} items
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <PurchaseOrderModal
        isOpen={editOpen}
        initialData={po}
        onClose={() => setEditOpen(false)}
        saving={updatePO.isPending}
        onSubmit={handleUpdatePO}
      />

      <GoodsReceiptModal
        isOpen={grnOpen}
        sourcePurchaseOrder={po}
        onClose={() => setGrnOpen(false)}
        saving={createGrn.isPending}
        onSubmit={handleCreateGrn}
      />

      <PurchaseInvoiceModal
        isOpen={invOpen}
        sourcePurchaseOrder={po}
        onClose={() => setInvOpen(false)}
        saving={createInv.isPending}
        onSubmit={handleCreateInvoice}
      />

      <PurchaseConfirmActionModal
        isOpen={Boolean(confirmType)}
        title={
          confirmType === "approve"
            ? "Approve Purchase Order"
            : confirmType === "send"
            ? "Send Purchase Order"
            : "Cancel Purchase Order"
        }
        highlightCode={po.order_no}
        tone={confirmType === "approve" ? "success" : confirmType === "send" ? "send" : "warning"}
        confirmLabel={
          confirmType === "approve"
            ? "Approve PO"
            : confirmType === "send"
            ? "Send PO"
            : "Cancel PO"
        }
        description={
          confirmType === "approve"
            ? `Approve ${po.order_no} for stock receiving and invoicing?`
            : confirmType === "send"
            ? `Mark ${po.order_no} as sent to ${po.supplier_name}?`
            : `Cancel ${po.order_no}?`
        }
        loading={sendPO.isPending || approvePO.isPending || cancelPO.isPending}
        onClose={() => setConfirmType(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
