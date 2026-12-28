import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  RotateCcw,
  Plus,
  RefreshCw,
  Building,
  ArrowUpDown,
  Eye,
  CheckCircle2,
  XCircle,
  Receipt,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { getSalesReturnById } from "../services/salesReturnService.js";
import {
  useSalesReturns,
  useSalesReturnStats,
  useCreateSalesReturn,
  usePostSalesReturn,
  useCancelSalesReturn,
} from "../hooks/useSalesReturns.js";
import PosSearchBar from "../components/PosSearchBar.jsx";
import PosStatusBadge, { DispositionBadge, PaymentMethodTypeBadge } from "../components/PosStatusBadge.jsx";
import SalesReturnModal from "../components/SalesReturnModal.jsx";
import PosConfirmActionModal from "../components/PosConfirmActionModal.jsx";
import {
  POS_CODE_BADGE_CLASS,
  SALES_RETURN_REASON_LABELS,
  SALES_RETURN_SETTLEMENT_LABELS,
  SALES_RETURN_SETTLEMENT_TYPES,
  SALES_RETURN_STATUSES,
  extractEntity,
  extractList,
  extractMeta,
  extractPosError,
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatQty,
} from "../utils/posHelper.js";
import { ROUTES } from "../../../constants/routes.js";

function SalesReturnDetailModal({ returnDoc, onClose }) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    Boolean(returnDoc),
    onClose
  );
  if (!isRendered || !returnDoc) return null;

  const items = Array.isArray(returnDoc.items) ? returnDoc.items : [];
  const refunds = Array.isArray(returnDoc.refunds) ? returnDoc.refunds : [];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-4xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[88vh] ${cardClasses}`}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-rose-500/10 via-amber-500/5 to-transparent border-b border-base-300 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-600/15 text-rose-600 flex items-center justify-center border border-rose-500/20">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-extrabold text-base-content">Sales Return Note</h3>
                <span className={POS_CODE_BADGE_CLASS}>{returnDoc.return_number}</span>
                <PosStatusBadge status={returnDoc.status} />
              </div>
              <p className="text-xs text-base-content/60 mt-0.5">
                Original Bill: {returnDoc.original_sale_number} •{" "}
                {returnDoc.customer_name || "Walk-in"} • {formatDateTime(returnDoc.return_date)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl hover:bg-base-200 text-base-content/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-4">
          <div className="rounded-2xl border border-base-300 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Item</th>
                  <th className="px-4 py-3 text-right">Return Qty</th>
                  <th className="px-4 py-3 text-left">Disposition</th>
                  <th className="px-4 py-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {items.map((it) => (
                  <tr key={it.id}>
                    <td className="px-4 py-3 font-bold text-base-content">
                      {it.product_name_snapshot || `Variant #${it.variant_id}`}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">
                      {formatQty(it.return_quantity)}
                    </td>
                    <td className="px-4 py-3">
                      <DispositionBadge disposition={it.stock_disposition} />
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold tabular-nums">
                      {formatCurrency(it.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {refunds.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-base-content/60">
                Refund Payouts ({refunds.length})
              </div>
              {refunds.map((rf) => (
                <div
                  key={rf.id}
                  className="p-3 rounded-2xl bg-base-200/40 border border-base-300 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <PaymentMethodTypeBadge type={rf.method_type} />
                    <span className="font-mono">{rf.refund_number}</span>
                    {rf.reference_number && <span className="opacity-65">Ref: {rf.reference_number}</span>}
                  </div>
                  <span className="font-black text-rose-600 tabular-nums">
                    {formatCurrency(rf.refund_amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-base-300 flex items-center justify-between">
          <span className="text-sm font-black text-rose-600 tabular-nums">
            Grand Return Total: {formatCurrency(returnDoc.grand_total)}
          </span>
          <Button variant="ghost" onClick={handleClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function SalesReturnsPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [companyFilter, setCompanyFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [settlementFilter, setSettlementFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("return_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState(null);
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
        label:
          c.companyName ||
          c.company_name ||
          c.displayName ||
          c.legalName ||
          c.name ||
          `Company #${c.id}`,
        badge: c.companyCode || c.company_code || undefined,
      })),
    ],
    [companiesResp]
  );

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(settlementFilter ? { settlement_type: settlementFilter } : {}),
      ...(fromDate ? { from_date: `${fromDate}T00:00:00.000Z` } : {}),
      ...(toDate ? { to_date: `${toDate}T23:59:59.999Z` } : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [page, limit, search, activeCompanyScope, statusFilter, settlementFilter, fromDate, toDate, sortBy, sortOrder]
  );

  const { data: listResp, isFetching, refetch } = useSalesReturns(queryParams);
  const { data: statsResp, refetch: refetchStats } = useSalesReturnStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });

  const rows = useMemo(() => extractList(listResp, ["sales_returns"]), [listResp]);
  const meta = extractMeta(listResp, page, limit, rows.length);
  const stats = extractEntity(statsResp) || {};

  const createRet = useCreateSalesReturn();
  const postRet = usePostSalesReturn();
  const cancelRet = useCancelSalesReturn();

  const handleOpenDetail = async (ret) => {
    try {
      const fullRes = await getSalesReturnById(ret.id);
      setDetailTarget(extractEntity(fullRes) || ret);
    } catch {
      setDetailTarget(ret);
    }
  };

  const handleSaveReturn = async (payload, done) => {
    try {
      const res = await createRet.mutateAsync(payload);
      toast.success(res?.message || "Sales return recorded");
      setCreateModalOpen(false);
      done?.();
      refetchStats();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to process sales return"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, ret } = confirmAction;
    try {
      if (type === "post") {
        await postRet.mutateAsync({ id: ret.id, data: {} });
        toast.success(`${ret.return_number} posted`);
      } else if (type === "cancel") {
        await cancelRet.mutateAsync(ret.id);
        toast.success(`${ret.return_number} cancelled`);
      }
      setConfirmAction(null);
      refetchStats();
    } catch (err) {
      toast.error(extractPosError(err, "Return action failed"));
    }
  };

  const hasFilters = Boolean(search || companyFilter || statusFilter || settlementFilter || fromDate || toDate);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Sales Returns & Credit Notes"
        subtitle="Handle customer returns, restock or isolate damaged pieces & settle refunds or customer credit"
        icon={RotateCcw}
        accent="rose"
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => {
                refetch();
                refetchStats();
              }}
            />
            <Button
              variant="outline"
              size="sm"
              icon={Receipt}
              onClick={() => navigate(`${ROUTES.BILLING}?view=invoices`)}
            >
              Sales Bills
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setCreateModalOpen(true)}
            >
              New Return
            </Button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Returns
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{stats.total_returns ?? 0}</div>
          <span className="text-xs text-base-content/50">{stats.draft_count ?? 0} drafts</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Posted Returns
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {stats.posted_count ?? 0}
          </div>
          <span className="text-xs text-base-content/50">Stock & ledger settled</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Cancelled
          </span>
          <div className="text-2xl font-black text-slate-600 mt-1 tabular-nums">
            {stats.cancelled_count ?? 0}
          </div>
          <span className="text-xs text-base-content/50">Voided return drafts</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Return Value
          </span>
          <div className="text-2xl font-black text-rose-600 mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_returned_amount ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">Refunded & credited volume</span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PosSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            onClear={() => {
              setSearch("");
              setPage(1);
            }}
            placeholder="Search return number, bill #, customer or notes... (Press /)"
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
              { value: SALES_RETURN_STATUSES.DRAFT, label: "Draft" },
              { value: SALES_RETURN_STATUSES.POSTED, label: "Posted" },
              { value: SALES_RETURN_STATUSES.CANCELLED, label: "Cancelled" },
            ]}
          />

          <MasterFilterDropdown
            label="Settlement"
            value={settlementFilter}
            onChange={(val) => {
              setSettlementFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Settlements" },
              { value: SALES_RETURN_SETTLEMENT_TYPES.REFUND, label: "Cash / Bank Refund" },
              { value: SALES_RETURN_SETTLEMENT_TYPES.CUSTOMER_CREDIT, label: "Customer Credit" },
              { value: SALES_RETURN_SETTLEMENT_TYPES.EXCHANGE, label: "Exchange" },
            ]}
          />

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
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
            placeholder="Return Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "return_date")}
            options={[
              { value: "return_date", label: "Return Date" },
              { value: "return_number", label: "Return No" },
              { value: "grand_total", label: "Amount" },
              { value: "status", label: "Status" },
            ]}
          />

          <button
            type="button"
            onClick={() => setSortOrder((p) => (p === "asc" ? "desc" : "asc"))}
            className="px-3 py-1.5 rounded-xl border border-base-300 bg-base-100 text-xs font-bold hover:bg-base-200 cursor-pointer"
          >
            {sortOrder === "asc" ? "↑ ASC" : "↓ DESC"}
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCompanyFilter("");
                setStatusFilter("");
                setSettlementFilter("");
                setFromDate("");
                setToDate("");
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <RotateCcw className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No sales returns found</h4>
          <Button
            className="mt-4"
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setCreateModalOpen(true)}
          >
            Create Sales Return
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Return # / Date</th>
                  <th className="px-4 py-3 text-left">Original Bill & Customer</th>
                  <th className="px-4 py-3 text-left">Reason / Settlement</th>
                  <th className="px-4 py-3 text-right">Return Total</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((ret) => {
                  const isDraft = ret.status === SALES_RETURN_STATUSES.DRAFT;
                  return (
                    <tr key={ret.id} className="hover:bg-base-200/35 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={POS_CODE_BADGE_CLASS}>{ret.return_number}</span>
                        <div className="text-[11px] text-base-content/55 mt-1">
                          {formatDateTime(ret.return_date)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-base-content">
                          {ret.customer_name || "Walk-in Customer"}
                        </div>
                        <div className="text-xs text-base-content/60 font-mono">
                          Bill: {ret.original_sale_number}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold text-base-content">
                          {SALES_RETURN_REASON_LABELS[ret.return_reason] || ret.return_reason}
                        </div>
                        <div className="text-base-content/60">
                          {SALES_RETURN_SETTLEMENT_LABELS[ret.settlement_type] || ret.settlement_type}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-rose-600 tabular-nums">
                        {formatCurrency(ret.grand_total)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <PosStatusBadge status={ret.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="tooltip tooltip-left" data-tip="View Return Note">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(ret)}
                              className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer"
                              aria-label="View Return Note"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                          {isDraft && (
                            <>
                              <div
                                className="tooltip tooltip-left tooltip-primary"
                                data-tip="Post & Restock Return"
                              >
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "post", ret })}
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                  aria-label="Post & Restock Return"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Post
                                </button>
                              </div>
                              <div className="tooltip tooltip-left tooltip-error" data-tip="Cancel Draft">
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "cancel", ret })}
                                  className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                                  aria-label="Cancel Draft"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </div>
                            </>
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

      <SalesReturnModal
        isOpen={createModalOpen}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createRet.isPending}
        onClose={() => setCreateModalOpen(false)}
        onSubmit={handleSaveReturn}
      />

      <SalesReturnDetailModal returnDoc={detailTarget} onClose={() => setDetailTarget(null)} />

      <PosConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={confirmAction?.type === "post" ? "Post Sales Return" : "Cancel Draft Return"}
        description={
          confirmAction?.type === "post"
            ? `Post ${confirmAction?.ret?.return_number}? Returned items will restock and refund/credit settlement will apply.`
            : `Cancel unposted return draft ${confirmAction?.ret?.return_number}?`
        }
        highlightCode={confirmAction?.ret?.return_number}
        confirmLabel={confirmAction?.type === "post" ? "Post Return" : "Cancel Return"}
        tone={confirmAction?.type === "post" ? "success" : "danger"}
        loading={postRet.isPending || cancelRet.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
