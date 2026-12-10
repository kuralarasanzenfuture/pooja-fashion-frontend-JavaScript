import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Banknote,
  Plus,
  RefreshCw,
  Building,
  ArrowUpDown,
  GitMerge,
  CheckCircle2,
  XCircle,
  Trash2,
  X,
  Eye,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllSuppliers } from "../../suppliers/hooks/useSuppliers.js";
import {
  usePurchasePayments,
  usePurchasePaymentStats,
  useCreatePurchasePayment,
  usePostPurchasePayment,
  useCancelPurchasePayment,
  useDeletePurchasePayment,
} from "../hooks/usePurchasePayments.js";
import {
  useAllocationsByPayment,
  useBulkAllocatePayment,
  useDeleteAllocation,
} from "../hooks/usePurchasePaymentAllocations.js";
import PurchaseSearchBar from "../components/PurchaseSearchBar.jsx";
import PurchaseStatusBadge, { PaymentMethodBadge } from "../components/PurchaseStatusBadge.jsx";
import PurchasePaymentModal from "../components/PurchasePaymentModal.jsx";
import PaymentAllocateModal from "../components/PaymentAllocateModal.jsx";
import PurchaseConfirmActionModal from "../components/PurchaseConfirmActionModal.jsx";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import {
  PAYMENT_METHOD_LABELS,
  PURCHASE_CODE_BADGE_CLASS,
  PURCHASE_PAYMENT_STATUSES,
  extractEntity,
  extractList,
  extractMeta,
  extractPurchaseError,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatSupplierOption,
} from "../utils/purchaseHelper.js";
import { ROUTES } from "../../../constants/routes.js";

function PaymentAllocationsViewModal({ payment, onClose, onRelease, releaseBusy }) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    Boolean(payment),
    onClose
  );
  const { data: allocResp, isLoading } = useAllocationsByPayment(payment?.id, {
    enabled: Boolean(payment?.id),
  });
  const allocations = useMemo(
    () => extractList(allocResp, ["purchase_payment_allocations", "allocations"]),
    [allocResp]
  );

  if (!isRendered || !payment) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[85vh] ${cardClasses}`}
      >
        <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-base-content">
              Allocations for {payment.payment_number}
            </h3>
            <p className="text-xs text-base-content/60">
              {payment.supplier_name} • Paid: {formatCurrency(payment.amount)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="btn btn-ghost btn-sm btn-circle text-base-content/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {isLoading ? (
            <div className="py-8 text-center text-xs text-base-content/55">Loading...</div>
          ) : allocations.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/55">
              No invoice allocations linked to this payment yet.
            </div>
          ) : (
            <div className="divide-y divide-base-200/70 rounded-2xl border border-base-200">
              {allocations.map((a) => (
                <div key={a.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs font-bold text-primary">
                      {a.invoice_number}
                    </div>
                    <div className="text-[11px] text-base-content/55">
                      Vendor Bill: {a.supplier_invoice_number || "—"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-black text-sm text-emerald-600 tabular-nums">
                      {formatCurrency(a.allocated_amount)}
                    </span>
                    <button
                      type="button"
                      disabled={releaseBusy}
                      onClick={() => onRelease(a)}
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
      </div>
    </div>
  );
}

export default function PurchasePaymentsPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [companyFilter, setCompanyFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("payment_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [createOpen, setCreateOpen] = useState(false);
  const [allocTarget, setAllocTarget] = useState(null);
  const [viewAllocPayment, setViewAllocPayment] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companyOptions = useMemo(
    () => [
      { value: "", label: "All Companies" },
      ...extractList(companiesResp, ["companies"]).map((c) => ({
        value: String(c.id),
        label: c.companyName || c.company_name || `Company #${c.id}`,
      })),
    ],
    [companiesResp]
  );

  const { data: supResp } = useAllSuppliers(
    activeCompanyScope ? { company_id: activeCompanyScope } : {}
  );
  const supplierOptions = useMemo(
    () => [
      { value: "", label: "All Suppliers" },
      ...extractList(supResp, ["suppliers"]).map((s) => formatSupplierOption(s)),
    ],
    [supResp]
  );

  const queryParams = {
    page,
    limit,
    sort_by: sortBy,
    sort_order: sortOrder,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
    ...(supplierFilter ? { supplier_id: Number(supplierFilter) } : {}),
    ...(methodFilter ? { payment_method: methodFilter } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(fromDate ? { from_date: fromDate } : {}),
    ...(toDate ? { to_date: toDate } : {}),
  };

  const { data: listResp, isLoading, isFetching, refetch } = usePurchasePayments(queryParams);
  const payments = useMemo(() => extractList(listResp, ["purchase_payments"]), [listResp]);
  const meta = useMemo(
    () => extractMeta(listResp, page, limit, payments.length),
    [listResp, page, limit, payments.length]
  );

  const { data: statsResp } = usePurchasePaymentStats(
    activeCompanyScope ? { company_id: activeCompanyScope } : {}
  );
  const stats = useMemo(() => extractEntity(statsResp) || {}, [statsResp]);

  const createPay = useCreatePurchasePayment();
  const postPay = usePostPurchasePayment();
  const cancelPay = useCancelPurchasePayment();
  const deletePay = useDeletePurchasePayment();
  const bulkAlloc = useBulkAllocatePayment();
  const releaseAlloc = useDeleteAllocation();

  const handleCreatePay = async (payload, done) => {
    try {
      const res = await createPay.mutateAsync(payload);
      toast.success(res?.message || "Payment recorded");
      setCreateOpen(false);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create payment"));
    }
  };

  const handleBulkAllocate = async (payload, done) => {
    try {
      const res = await bulkAlloc.mutateAsync(payload);
      toast.success(res?.message || "Payment allocated to selected invoices");
      setAllocTarget(null);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Allocation failed"));
    }
  };

  const handleReleaseAlloc = async (alloc) => {
    try {
      await releaseAlloc.mutateAsync(alloc.id);
      toast.success("Allocation released");
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to release allocation"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, pay } = confirmAction;
    try {
      if (type === "post") await postPay.mutateAsync({ id: pay.id, data: {} });
      else if (type === "cancel") await cancelPay.mutateAsync(pay.id);
      else if (type === "delete") await deletePay.mutateAsync(pay.id);
      toast.success(`Payment ${pay.payment_number} updated`);
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Action failed"));
    }
  };

  const hasFilters = Boolean(
    search || companyFilter || supplierFilter || methodFilter || statusFilter || fromDate || toDate
  );

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Purchase Payments & Allocations"
        subtitle="Record supplier payouts, settle purchase bills & manage unallocated advances"
        icon={Banknote}
        accent="emerald"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.PURCHASE_INVOICES)}
            >
              Unpaid Invoices
            </Button>
            <Button variant="clip-six" size="sm" icon={Plus} onClick={() => setCreateOpen(true)}>
              Record Payment
            </Button>
          </div>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Vouchers
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{stats.total_payments ?? 0}</div>
          <span className="text-xs text-base-content/50">{stats.cancelled_payments ?? 0} cancelled</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Posted Vouchers
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {stats.posted_payments ?? 0}
          </div>
          <span className="text-xs text-base-content/50">Active in supplier AP</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Draft Vouchers
          </span>
          <div className="text-2xl font-black text-amber-600 mt-1 tabular-nums">
            {stats.draft_payments ?? 0}
          </div>
          <span className="text-xs text-base-content/50">Awaiting approval post</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Disbursed
          </span>
          <div className="text-2xl font-black text-primary mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_paid_amount || 0)}
          </div>
          <span className="text-xs text-base-content/50">Net posted payments</span>
        </div>
      </div>

      {/* Two-Row Filter Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PurchaseSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            onClear={() => {
              setSearch("");
              setPage(1);
            }}
            placeholder="Search by payment #, UTR reference, or supplier... (Press /)"
            className="w-full lg:max-w-xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200">
          <MasterFilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Statuses" },
              { value: PURCHASE_PAYMENT_STATUSES.POSTED, label: "Posted" },
              { value: PURCHASE_PAYMENT_STATUSES.DRAFT, label: "Draft" },
              { value: PURCHASE_PAYMENT_STATUSES.CANCELLED, label: "Cancelled" },
            ]}
          />

          <MasterFilterDropdown
            label="Method"
            value={methodFilter}
            onChange={(val) => {
              setMethodFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Methods" },
              ...Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({ value, label })),
            ]}
          />

          <MasterFilterDropdown
            label="Supplier"
            value={supplierFilter}
            onChange={(val) => {
              setSupplierFilter(val);
              setPage(1);
            }}
            options={supplierOptions}
            searchable
          />

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setSupplierFilter("");
                setPage(1);
              }}
              options={companyOptions}
            />
          )}

          <DateRangePicker
            fromDate={fromDate}
            toDate={toDate}
            onChange={({ fromDate: nextFrom, toDate: nextTo }) => {
              setFromDate(nextFrom);
              setToDate(nextTo);
              setPage(1);
            }}
            placeholder="Payment Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "payment_date")}
            options={[
              { value: "payment_date", label: "Payment Date" },
              { value: "payment_number", label: "Voucher #" },
              { value: "amount", label: "Amount" },
              { value: "status", label: "Status" },
            ]}
          />

          <button
            type="button"
            onClick={() => setSortOrder((p) => (p === "asc" ? "desc" : "asc"))}
            className="btn btn-xs btn-outline rounded-xl font-bold"
          >
            {sortOrder === "asc" ? "ASC" : "DESC"}
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCompanyFilter("");
                setSupplierFilter("");
                setMethodFilter("");
                setStatusFilter("");
                setFromDate("");
                setToDate("");
                setPage(1);
              }}
              className="btn btn-xs btn-ghost text-rose-500 gap-1"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center text-sm text-base-content/55">
          Loading purchase payments...
        </div>
      ) : payments.length === 0 ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center space-y-3">
          <Banknote className="w-10 h-10 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No purchase payments recorded</p>
          <Button variant="clip-six" size="sm" icon={Plus} onClick={() => setCreateOpen(true)}>
            Record Payment
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
                <tr>
                  <th>Voucher #</th>
                  <th>Supplier</th>
                  <th>Date & Method</th>
                  <th className="text-right">Paid Amount</th>
                  <th className="text-right">Allocated</th>
                  <th className="text-right">Unallocated</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((pay) => {
                  const isDraft = pay.status === "draft";
                  const isPosted = pay.status === "posted";
                  const canAllocate = isPosted && Number(pay.unallocated_amount || 0) > 0;
                  const canCancel = isDraft || isPosted;

                  return (
                    <tr key={pay.id} className="hover:bg-base-200/35 border-b border-base-200/60">
                      <td>
                        <span className={PURCHASE_CODE_BADGE_CLASS}>{pay.payment_number}</span>
                        {pay.reference_number && (
                          <div className="text-[11px] font-mono text-base-content/55 mt-1">
                            Ref: {pay.reference_number}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="font-bold text-sm text-base-content">
                          {pay.supplier_name}
                        </div>
                        <div className="text-[11px] font-mono text-base-content/55">
                          {pay.supplier_code}
                        </div>
                      </td>
                      <td>
                        <div className="text-xs font-semibold mb-1">{formatDate(pay.payment_date)}</div>
                        <PaymentMethodBadge method={pay.payment_method} />
                      </td>
                      <td className="text-right font-black text-sm tabular-nums">
                        {formatCurrency(pay.amount)}
                      </td>
                      <td className="text-right font-bold text-xs text-emerald-600 tabular-nums">
                        {formatCurrency(pay.allocated_amount)}
                      </td>
                      <td className="text-right font-black text-xs text-amber-600 tabular-nums">
                        {formatCurrency(pay.unallocated_amount)}
                      </td>
                      <td>
                        <PurchaseStatusBadge status={pay.status} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewAllocPayment(pay)}
                            className="btn btn-ghost btn-xs btn-circle"
                            title="View Invoice Allocations"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canAllocate && (
                            <button
                              type="button"
                              onClick={() => setAllocTarget(pay)}
                              className="btn btn-ghost btn-xs btn-circle text-indigo-600"
                              title="Allocate Unapplied Balance to Invoices"
                            >
                              <GitMerge className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isDraft && (
                            <>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "post", pay })}
                                className="btn btn-ghost btn-xs btn-circle text-emerald-600"
                                title="Post Voucher"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "delete", pay })}
                                className="btn btn-ghost btn-xs btn-circle text-rose-500"
                                title="Delete Draft"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "cancel", pay })}
                              className="btn btn-ghost btn-xs btn-circle text-amber-600"
                              title="Cancel Payment"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        page={meta.page}
        limit={meta.limit}
        total={meta.total}
        totalPages={meta.totalPages}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
      />

      <PurchasePaymentModal
        isOpen={createOpen}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        onClose={() => setCreateOpen(false)}
        saving={createPay.isPending}
        onSubmit={handleCreatePay}
      />

      <PaymentAllocateModal
        isOpen={Boolean(allocTarget)}
        payment={allocTarget}
        onClose={() => setAllocTarget(null)}
        saving={bulkAlloc.isPending}
        onConfirm={handleBulkAllocate}
      />

      <PaymentAllocationsViewModal
        payment={viewAllocPayment}
        onClose={() => setViewAllocPayment(null)}
        onRelease={handleReleaseAlloc}
        releaseBusy={releaseAlloc.isPending}
      />

      <PurchaseConfirmActionModal
        isOpen={Boolean(confirmAction)}
        highlightCode={confirmAction?.pay?.payment_number}
        title={
          confirmAction?.type === "post"
            ? "Post Payment Voucher"
            : confirmAction?.type === "cancel"
            ? "Cancel Supplier Payment"
            : "Delete Draft Payment"
        }
        tone={
          confirmAction?.type === "post"
            ? "post"
            : confirmAction?.type === "cancel"
            ? "warning"
            : "danger"
        }
        confirmLabel={
          confirmAction?.type === "post"
            ? "Post Payment"
            : confirmAction?.type === "cancel"
            ? "Cancel Payment"
            : "Delete Draft"
        }
        description={
          confirmAction?.type === "post"
            ? `Post ${confirmAction?.pay?.payment_number} (${formatCurrency(
                confirmAction?.pay?.amount
              )}) to ${confirmAction?.pay?.supplier_name}'s ledger?`
            : confirmAction?.type === "cancel"
            ? `Cancel ${confirmAction?.pay?.payment_number}? Linked invoice allocations will be released and an offsetting ledger entry will be posted.`
            : `Delete draft payment ${confirmAction?.pay?.payment_number}?`
        }
        loading={postPay.isPending || cancelPay.isPending || deletePay.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
