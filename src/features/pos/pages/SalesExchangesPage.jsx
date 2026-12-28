import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Repeat,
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
import { getSalesExchangeById } from "../services/salesExchangeService.js";
import {
  useSalesExchanges,
  useSalesExchangeStats,
  useCreateSalesExchange,
  usePostSalesExchange,
  useCancelSalesExchange,
} from "../hooks/useSalesExchanges.js";
import PosSearchBar from "../components/PosSearchBar.jsx";
import PosStatusBadge from "../components/PosStatusBadge.jsx";
import SalesExchangeModal from "../components/SalesExchangeModal.jsx";
import PosConfirmActionModal from "../components/PosConfirmActionModal.jsx";
import {
  POS_CODE_BADGE_CLASS,
  SALES_EXCHANGE_STATUSES,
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

function ExchangeDetailModal({ exchangeDoc, onClose }) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    Boolean(exchangeDoc),
    onClose
  );
  if (!isRendered || !exchangeDoc) return null;

  const items = Array.isArray(exchangeDoc.items) ? exchangeDoc.items : [];
  const diff = Number(exchangeDoc.customer_difference || 0);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-4xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[88vh] ${cardClasses}`}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-500/10 via-violet-500/5 to-transparent border-b border-base-300 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/15 text-indigo-600 flex items-center justify-center border border-indigo-500/20">
              <Repeat className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-extrabold text-base-content">Sales Exchange Slip</h3>
                <span className={POS_CODE_BADGE_CLASS}>{exchangeDoc.exchange_number}</span>
                <PosStatusBadge status={exchangeDoc.status} />
              </div>
              <p className="text-xs text-base-content/60 mt-0.5">
                {exchangeDoc.customer_name || "Walk-in"} • Orig:{" "}
                {exchangeDoc.original_sale_number || "—"} → Rep:{" "}
                {exchangeDoc.replacement_sale_number || "Pending"}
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

        <div className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/20">
              <span className="text-[10px] font-bold uppercase text-rose-700/80 block">Returned</span>
              <span className="text-base font-black text-rose-700 tabular-nums">
                {formatCurrency(exchangeDoc.returned_amount)}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
              <span className="text-[10px] font-bold uppercase text-emerald-700/80 block">
                Replacement
              </span>
              <span className="text-base font-black text-emerald-700 tabular-nums">
                {formatCurrency(exchangeDoc.replacement_amount)}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-500/5 border border-indigo-500/20">
              <span className="text-[10px] font-bold uppercase text-indigo-700/80 block">
                Net Difference
              </span>
              <span className="text-base font-black text-indigo-700 tabular-nums">
                {diff > 0
                  ? `Pays ${formatCurrency(diff)}`
                  : diff < 0
                  ? `Receives ${formatCurrency(Math.abs(diff))}`
                  : "Even ₹0"}
              </span>
            </div>
          </div>

          {items.length > 0 && (
            <div className="rounded-2xl border border-base-300 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase text-base-content/60">
                  <tr>
                    <th className="px-4 py-3 text-left">Returned Piece</th>
                    <th className="px-4 py-3 text-right">Ret Qty</th>
                    <th className="px-4 py-3 text-left">Replacement Piece</th>
                    <th className="px-4 py-3 text-right">Rep Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td className="px-4 py-3 font-semibold text-base-content">
                        {it.returned_product_name || `#${it.sales_return_item_id}`}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-rose-600 tabular-nums">
                        {formatQty(it.returned_quantity)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-base-content">
                        {it.replacement_product_name || "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600 tabular-nums">
                        {formatQty(it.replacement_quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-base-300 flex justify-end">
          <Button variant="ghost" onClick={handleClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function SalesExchangesPage() {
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
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("exchange_date");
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
      ...(fromDate ? { from_date: `${fromDate}T00:00:00.000Z` } : {}),
      ...(toDate ? { to_date: `${toDate}T23:59:59.999Z` } : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [page, limit, search, activeCompanyScope, statusFilter, fromDate, toDate, sortBy, sortOrder]
  );

  const { data: listResp, isFetching, refetch } = useSalesExchanges(queryParams);
  const { data: statsResp, refetch: refetchStats } = useSalesExchangeStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });

  const rows = useMemo(() => extractList(listResp, ["sales_exchanges"]), [listResp]);
  const meta = extractMeta(listResp, page, limit, rows.length);
  const stats = extractEntity(statsResp) || {};

  const createEx = useCreateSalesExchange();
  const postEx = usePostSalesExchange();
  const cancelEx = useCancelSalesExchange();

  const handleOpenDetail = async (ex) => {
    try {
      const fullRes = await getSalesExchangeById(ex.id);
      setDetailTarget(extractEntity(fullRes) || ex);
    } catch {
      setDetailTarget(ex);
    }
  };

  const handleSaveExchange = async (payload, done) => {
    try {
      const res = await createEx.mutateAsync(payload);
      toast.success(res?.message || "Sales exchange recorded");
      setCreateModalOpen(false);
      done?.();
      refetchStats();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to save sales exchange"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, ex } = confirmAction;
    try {
      if (type === "post") {
        await postEx.mutateAsync({ id: ex.id, data: {} });
        toast.success(`${ex.exchange_number} posted`);
      } else if (type === "cancel") {
        await cancelEx.mutateAsync(ex.id);
        toast.success(`${ex.exchange_number} cancelled`);
      }
      setConfirmAction(null);
      refetchStats();
    } catch (err) {
      toast.error(extractPosError(err, "Exchange action failed"));
    }
  };

  const hasFilters = Boolean(search || companyFilter || statusFilter || fromDate || toDate);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Garment & Size Exchanges"
        subtitle="Pair returned bills with replacement items and auto-settle upgrades or refunds cleanly"
        icon={Repeat}
        accent="indigo"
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
              New Exchange
            </Button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Exchanges
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{stats.total_exchanges ?? 0}</div>
          <span className="text-xs text-base-content/50">{stats.posted_count ?? 0} posted</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Returned Value
          </span>
          <div className="text-2xl font-black text-rose-600 mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_returned_amount ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">Swapped goods in</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Replacement Value
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_replacement_amount ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">New goods billed out</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Net Customer Diff
          </span>
          <div className="text-2xl font-black text-primary mt-1 tabular-nums">
            {formatCompactCurrency(stats.net_customer_difference ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">Net upgrade revenue</span>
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
            placeholder="Search exchange number, bill #, return # or customer... (Press /)"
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
              { value: SALES_EXCHANGE_STATUSES.DRAFT, label: "Draft" },
              { value: SALES_EXCHANGE_STATUSES.POSTED, label: "Posted" },
              { value: SALES_EXCHANGE_STATUSES.CANCELLED, label: "Cancelled" },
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
            placeholder="Exchange Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "exchange_date")}
            options={[
              { value: "exchange_date", label: "Exchange Date" },
              { value: "exchange_number", label: "Exchange No" },
              { value: "replacement_amount", label: "Replacement Total" },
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
          <Repeat className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No sales exchanges recorded</h4>
          <Button
            className="mt-4"
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setCreateModalOpen(true)}
          >
            New Exchange
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Exchange # / Date</th>
                  <th className="px-4 py-3 text-left">Customer & Orig Bill</th>
                  <th className="px-4 py-3 text-right">Returned</th>
                  <th className="px-4 py-3 text-right">Replacement</th>
                  <th className="px-4 py-3 text-right">Difference</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((ex) => {
                  const isDraft = ex.status === SALES_EXCHANGE_STATUSES.DRAFT;
                  const diff = Number(ex.customer_difference || 0);
                  return (
                    <tr key={ex.id} className="hover:bg-base-200/35 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={POS_CODE_BADGE_CLASS}>{ex.exchange_number}</span>
                        <div className="text-[11px] text-base-content/55 mt-1">
                          {formatDateTime(ex.exchange_date)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-base-content">
                          {ex.customer_name || "Walk-in Customer"}
                        </div>
                        <div className="text-xs text-base-content/60 font-mono">
                          Orig: {ex.original_sale_number || "—"} • Rep:{" "}
                          {ex.replacement_sale_number || "Pending"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-rose-600 tabular-nums">
                        {formatCurrency(ex.returned_amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-600 tabular-nums">
                        {formatCurrency(ex.replacement_amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold tabular-nums">
                        <span
                          className={
                            diff > 0
                              ? "text-primary"
                              : diff < 0
                              ? "text-amber-600"
                              : "text-base-content/65"
                          }
                        >
                          {diff > 0
                            ? `+${formatCurrency(diff)} Pay`
                            : diff < 0
                            ? `${formatCurrency(Math.abs(diff))} Ref`
                            : "₹0 Even"}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <PosStatusBadge status={ex.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="tooltip tooltip-left" data-tip="View Exchange Slip">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(ex)}
                              className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer"
                              aria-label="View Exchange Slip"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                          {isDraft && (
                            <>
                              <div
                                className="tooltip tooltip-left tooltip-primary"
                                data-tip="Post & Settle Exchange"
                              >
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "post", ex })}
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                  aria-label="Post & Settle Exchange"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Post
                                </button>
                              </div>
                              <div className="tooltip tooltip-left tooltip-error" data-tip="Cancel Draft">
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "cancel", ex })}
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

      <SalesExchangeModal
        isOpen={createModalOpen}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createEx.isPending}
        onClose={() => setCreateModalOpen(false)}
        onSubmit={handleSaveExchange}
      />

      <ExchangeDetailModal exchangeDoc={detailTarget} onClose={() => setDetailTarget(null)} />

      <PosConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={confirmAction?.type === "post" ? "Post Sales Exchange" : "Cancel Draft Exchange"}
        description={
          confirmAction?.type === "post"
            ? `Post ${confirmAction?.ex?.exchange_number}? Replacement stock deducts and difference settles cleanly.`
            : `Cancel unposted exchange draft ${confirmAction?.ex?.exchange_number}?`
        }
        highlightCode={confirmAction?.ex?.exchange_number}
        confirmLabel={confirmAction?.type === "post" ? "Post Exchange" : "Cancel Exchange"}
        tone={confirmAction?.type === "post" ? "success" : "danger"}
        loading={postEx.isPending || cancelEx.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
