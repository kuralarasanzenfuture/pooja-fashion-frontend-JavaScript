import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  ClipboardList,
  PackageCheck,
  FileText,
  Banknote,
  RotateCcw,
  Plus,
  RefreshCw,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Wallet,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { ROUTES } from "../../../constants/routes.js";
import {
  usePurchaseOrders,
  usePurchaseOrderStats,
  useCreatePurchaseOrder,
} from "../hooks/usePurchaseOrders.js";
import { useGoodsReceipts } from "../hooks/useGoodsReceipts.js";
import {
  useUnpaidPurchaseInvoices,
  useCreatePurchaseInvoice,
} from "../hooks/usePurchaseInvoices.js";
import {
  usePurchasePaymentStats,
  useCreatePurchasePayment,
} from "../hooks/usePurchasePayments.js";
import { usePurchaseReturns } from "../hooks/usePurchaseReturns.js";
import PurchaseStatusBadge from "../components/PurchaseStatusBadge.jsx";
import PurchaseOrderModal from "../components/PurchaseOrderModal.jsx";
import PurchaseInvoiceModal from "../components/PurchaseInvoiceModal.jsx";
import PurchasePaymentModal from "../components/PurchasePaymentModal.jsx";
import {
  PURCHASE_CODE_BADGE_CLASS,
  extractEntity,
  extractList,
  extractPurchaseError,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
} from "../utils/purchaseHelper.js";

export default function PurchaseDashboardPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const userCompanyId = user?.companyId || user?.company_id || "";
  const companyParams = userCompanyId ? { company_id: Number(userCompanyId) } : {};

  const [poModalOpen, setPoModalOpen] = useState(false);
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [payTargetInvoice, setPayTargetInvoice] = useState(null);

  const { data: poStatsResp, refetch: refetchPoStats } = usePurchaseOrderStats(companyParams);
  const poStats = useMemo(() => extractEntity(poStatsResp) || {}, [poStatsResp]);

  const { data: payStatsResp, refetch: refetchPayStats } =
    usePurchasePaymentStats(companyParams);
  const payStats = useMemo(() => extractEntity(payStatsResp) || {}, [payStatsResp]);

  const { data: recentPoResp, refetch: refetchPos } = usePurchaseOrders({
    limit: 6,
    ...companyParams,
  });
  const recentPOs = useMemo(() => extractList(recentPoResp, ["purchase_orders"]), [recentPoResp]);

  const { data: draftGrnResp, refetch: refetchGrns } = useGoodsReceipts({
    limit: 5,
    status: "draft",
    ...companyParams,
  });
  const draftGrns = useMemo(
    () => extractList(draftGrnResp, ["goods_receipts"]),
    [draftGrnResp]
  );

  const { data: unpaidResp, refetch: refetchUnpaid } = useUnpaidPurchaseInvoices({
    limit: 8,
    ...companyParams,
  });
  const unpaidInvoices = useMemo(
    () => extractList(unpaidResp, ["purchase_invoices"]),
    [unpaidResp]
  );

  const { data: retResp, refetch: refetchReturns } = usePurchaseReturns({
    limit: 5,
    ...companyParams,
  });
  const recentReturns = useMemo(
    () => extractList(retResp, ["purchase_returns"]),
    [retResp]
  );

  const unpaidTotal = useMemo(
    () => unpaidInvoices.reduce((s, inv) => s + Number(inv.balance_due || 0), 0),
    [unpaidInvoices]
  );

  const createPO = useCreatePurchaseOrder();
  const createInv = useCreatePurchaseInvoice();
  const createPay = useCreatePurchasePayment();

  const handleRefreshAll = () => {
    refetchPoStats();
    refetchPayStats();
    refetchPos();
    refetchGrns();
    refetchUnpaid();
    refetchReturns();
    toast.success("Procurement dashboard synced");
  };

  const handleSavePO = async (payload, done) => {
    try {
      const res = await createPO.mutateAsync(payload);
      toast.success(res?.message || "Purchase Order created");
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create Purchase Order"));
    }
  };

  const handleSaveInv = async (payload, done) => {
    try {
      const res = await createInv.mutateAsync(payload);
      toast.success(res?.message || "Purchase Invoice saved");
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create Purchase Invoice"));
    }
  };

  const handleSavePayment = async (payload, done) => {
    try {
      const res = await createPay.mutateAsync(payload);
      toast.success(res?.message || "Supplier payment recorded");
      setPayTargetInvoice(null);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to record payment"));
    }
  };

  const pipelineStages = [
    {
      step: "01",
      title: "Purchase Orders",
      subtitle: `${Number(poStats.open_orders || 0)} open • ${Number(poStats.partially_received_orders || 0)} partial`,
      icon: ClipboardList,
      tone: "from-indigo-500/15 via-violet-500/5 to-transparent border-indigo-200/70 dark:border-indigo-800/40 text-indigo-600",
      to: ROUTES.PURCHASE_ORDERS,
    },
    {
      step: "02",
      title: "Goods Receipts (GRN)",
      subtitle: `${draftGrns.length} pending QC & stock post`,
      icon: PackageCheck,
      tone: "from-emerald-500/15 via-teal-500/5 to-transparent border-emerald-200/70 dark:border-emerald-800/40 text-emerald-600",
      to: ROUTES.PURCHASE_GOODS_RECEIPTS,
    },
    {
      step: "03",
      title: "Tax Invoices (Bills)",
      subtitle: `${unpaidInvoices.length} unpaid supplier bills`,
      icon: FileText,
      tone: "from-violet-500/15 via-purple-500/5 to-transparent border-violet-200/70 dark:border-violet-800/40 text-violet-600",
      to: ROUTES.PURCHASE_INVOICES,
    },
    {
      step: "04",
      title: "Payments & Returns",
      subtitle: `${Number(payStats.posted_payments || 0)} paid • ${recentReturns.length} recent returns`,
      icon: Banknote,
      tone: "from-amber-500/15 via-orange-500/5 to-transparent border-amber-200/70 dark:border-amber-800/40 text-amber-600",
      to: ROUTES.PURCHASE_PAYMENTS,
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Purchase & Procurement Hub"
        subtitle="Manage mill purchase orders, warehouse GRN inspection, GST vendor bills, payments & returns"
        icon={ShoppingBag}
        accent="indigo"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="ghost" size="sm" icon={RefreshCw} onClick={handleRefreshAll} />
            <Button
              variant="outline"
              size="sm"
              icon={PackageCheck}
              onClick={() => navigate(ROUTES.PURCHASE_GOODS_RECEIPTS)}
            >
              GRN Inward
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={FileText}
              onClick={() => setInvModalOpen(true)}
            >
              Quick Bill
            </Button>
            <Button variant="clip-six" size="sm" icon={Plus} onClick={() => setPoModalOpen(true)}>
              New Purchase Order
            </Button>
          </div>
        }
      />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/55">
              Active PO Value
            </span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-base-content tabular-nums">
            {formatCompactCurrency(poStats.active_order_value || 0)}
          </div>
          <p className="text-xs text-base-content/55 mt-1">
            {Number(poStats.total_orders || 0)} total orders • {Number(poStats.completed_orders || 0)} completed
          </p>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/55">
              Unpaid Invoices Due
            </span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600 tabular-nums">
            {formatCompactCurrency(unpaidTotal)}
          </div>
          <p className="text-xs text-base-content/55 mt-1">
            Across top {unpaidInvoices.length} unpaid supplier bills
          </p>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/55">
              Supplier Payments Posted
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 tabular-nums">
            {formatCompactCurrency(payStats.total_paid_amount || 0)}
          </div>
          <p className="text-xs text-base-content/55 mt-1">
            {Number(payStats.posted_payments || 0)} posted • {Number(payStats.draft_payments || 0)} drafts
          </p>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/55">
              Pending Stock Receipts
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-600 tabular-nums">
            {draftGrns.length + Number(poStats.open_orders || 0)}
          </div>
          <p className="text-xs text-base-content/55 mt-1">
            {draftGrns.length} draft GRNs • {Number(poStats.open_orders || 0)} awaiting delivery
          </p>
        </div>
      </div>

      {/* 4-Stage Procurement Workflow Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {pipelineStages.map((stage) => {
          const IconComp = stage.icon;
          return (
            <button
              key={stage.step}
              type="button"
              onClick={() => navigate(stage.to)}
              className={`group text-left rounded-3xl border bg-gradient-to-br p-5 transition-all hover:shadow-lg hover:-translate-y-0.5 cursor-pointer ${stage.tone}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs font-black px-2 py-0.5 rounded-lg bg-base-100/80 border border-base-300/80 text-base-content/70">
                  STEP {stage.step}
                </span>
                <IconComp className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-base-content flex items-center justify-between">
                <span>{stage.title}</span>
                <ArrowRight className="w-4 h-4 opacity-50 group-hover:translate-x-1 transition-transform" />
              </h3>
              <p className="text-xs text-base-content/65 mt-1 font-medium">{stage.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Worklists Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Purchase Orders */}
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-base-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-base-content">Recent Purchase Orders</h3>
              <p className="text-[11px] text-base-content/55">
                Track approvals, expected deliveries & receiving progress
              </p>
            </div>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => navigate(ROUTES.PURCHASE_ORDERS)}
            >
              View All
            </Button>
          </div>
          {recentPOs.length === 0 ? (
            <div className="p-8 text-center text-xs text-base-content/55">
              No purchase orders yet. Raise your first PO to start procurement tracking.
            </div>
          ) : (
            <div className="divide-y divide-base-200/70">
              {recentPOs.map((po) => (
                <div
                  key={po.id}
                  onClick={() => navigate(`/purchases/orders/${po.id}`)}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-base-200/40 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={PURCHASE_CODE_BADGE_CLASS}>{po.order_no}</span>
                      <PurchaseStatusBadge status={po.order_status} />
                    </div>
                    <p className="text-xs font-bold text-base-content mt-1 truncate">
                      {po.supplier_name || "Supplier"}
                    </p>
                    <p className="text-[11px] text-base-content/55">
                      {formatDate(po.order_date)} • {po.item_count || 0} items
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-base-content tabular-nums">
                      {formatCurrency(po.grand_total)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Unpaid Vendor Bills */}
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-base-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-base-content">Unpaid Supplier Bills</h3>
              <p className="text-[11px] text-base-content/55">
                Outstanding purchase invoices sorted by latest date
              </p>
            </div>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => navigate(ROUTES.PURCHASE_INVOICES)}
            >
              All Invoices
            </Button>
          </div>
          {unpaidInvoices.length === 0 ? (
            <div className="p-8 text-center text-xs text-base-content/55 flex flex-col items-center gap-2">
              <CheckCircle2 className="w-7 h-7 text-emerald-500" />
              <span>All posted purchase invoices are settled!</span>
            </div>
          ) : (
            <div className="divide-y divide-base-200/70">
              {unpaidInvoices.slice(0, 6).map((inv) => (
                <div
                  key={inv.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-base-200/40 transition-colors"
                >
                  <div
                    className="min-w-0 flex-1 cursor-pointer"
                    onClick={() => navigate(`/purchases/invoices/${inv.id}`)}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={PURCHASE_CODE_BADGE_CLASS}>{inv.invoice_number}</span>
                      <PurchaseStatusBadge status={inv.status} />
                    </div>
                    <p className="text-xs font-bold text-base-content mt-1 truncate">
                      {inv.supplier_name} • Bill: {inv.supplier_invoice_number}
                    </p>
                    <p className="text-[11px] text-base-content/55">
                      Date: {formatDate(inv.invoice_date)}
                      {inv.due_date ? ` • Due: ${formatDate(inv.due_date)}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-sm font-black text-rose-600 tabular-nums">
                        {formatCurrency(inv.balance_due)}
                      </div>
                      <div className="text-[10px] text-base-content/50 tabular-nums">
                        of {formatCurrency(inv.grand_total)}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setPayTargetInvoice(inv)}
                    >
                      Pay
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Return Link Footer */}
      <div className="rounded-2xl border border-base-300 bg-base-100 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600">
            <RotateCcw className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-black text-base-content">
              Purchase Returns & Vendor Debit Notes
            </p>
            <p className="text-[11px] text-base-content/60">
              Issue returns against posted invoices with stock deduction & ledger adjustment
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="xs"
            onClick={() => navigate(ROUTES.PURCHASE_TRANSACTIONS)}
          >
            Supplier Ledger
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={() => navigate(ROUTES.PURCHASE_RETURNS)}
          >
            Manage Returns ({recentReturns.length})
          </Button>
        </div>
      </div>

      <PurchaseOrderModal
        isOpen={poModalOpen}
        onClose={() => setPoModalOpen(false)}
        saving={createPO.isPending}
        onSubmit={handleSavePO}
      />

      <PurchaseInvoiceModal
        isOpen={invModalOpen}
        onClose={() => setInvModalOpen(false)}
        saving={createInv.isPending}
        onSubmit={handleSaveInv}
      />

      <PurchasePaymentModal
        isOpen={Boolean(payTargetInvoice)}
        sourceInvoice={payTargetInvoice}
        onClose={() => setPayTargetInvoice(null)}
        saving={createPay.isPending}
        onSubmit={handleSavePayment}
      />
    </div>
  );
}
