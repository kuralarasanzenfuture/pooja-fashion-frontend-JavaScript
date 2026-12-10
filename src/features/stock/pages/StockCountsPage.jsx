import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ClipboardCheck,
  Plus,
  RefreshCw,
  Building,
  MapPin,
  ArrowUpDown,
  Play,
  CheckSquare,
  CheckCircle2,
  Eye,
  Pencil,
  XCircle,
  Trash2,
  Boxes,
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
import { useAllStockLocations } from "../hooks/useStockLocations.js";
import { getStockCountById } from "../services/stockCountService.js";
import {
  useStockCounts,
  useCreateStockCount,
  useUpdateStockCount,
  useStartStockCount,
  useCompleteStockCount,
  usePostStockCount,
  useCancelStockCount,
  useDeleteStockCount,
} from "../hooks/useStockCounts.js";
import StockSearchBar from "../components/StockSearchBar.jsx";
import StockStatusBadge from "../components/StockStatusBadge.jsx";
import StockCountModal from "../components/StockCountModal.jsx";
import StockCountCompleteModal from "../components/StockCountCompleteModal.jsx";
import StockConfirmActionModal from "../components/StockConfirmActionModal.jsx";
import {
  STOCK_COUNT_STATUSES,
  STOCK_CODE_BADGE_CLASS,
  extractEntity,
  extractList,
  extractMeta,
  extractStockError,
  formatDate,
  formatQty,
} from "../utils/stockHelper.js";
import { ROUTES } from "../../../constants/routes.js";

function CountDetailModal({ countDoc, onClose }) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    Boolean(countDoc),
    onClose
  );
  if (!isRendered || !countDoc) return null;

  const items = Array.isArray(countDoc.items) ? countDoc.items : [];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-4xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[88vh] ${cardClasses}`}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-violet-600/10 via-indigo-500/5 to-transparent border-b border-base-300 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-600/15 text-violet-600 flex items-center justify-center border border-violet-500/20">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-extrabold text-base-content">Physical Count Sheet</h3>
                <span className={STOCK_CODE_BADGE_CLASS}>{countDoc.count_number}</span>
                <StockStatusBadge status={countDoc.status} />
              </div>
              <p className="text-xs text-base-content/60 mt-0.5">
                {countDoc.location_name || "Location"} • {formatDate(countDoc.count_date)}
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
          {countDoc.notes && (
            <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 text-xs text-base-content/80">
              <span className="font-bold">Notes:</span> {countDoc.notes}
            </div>
          )}

          <div className="rounded-2xl border border-base-300 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Product / Variant</th>
                  <th className="px-4 py-3 text-right">System</th>
                  <th className="px-4 py-3 text-right">Counted</th>
                  <th className="px-4 py-3 text-right">Variance</th>
                  <th className="px-4 py-3 text-left">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {items.map((it) => {
                  const v = Number(it.variance_quantity ?? Number(it.counted_quantity || 0) - Number(it.system_quantity || 0));
                  return (
                    <tr key={it.id} className="hover:bg-base-200/30">
                      <td className="px-4 py-3">
                        <div className="font-bold text-base-content">{it.product_name}</div>
                        <div className="text-xs text-base-content/60">
                          {it.variant_name} {it.variant_code ? `• ${it.variant_code}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-base-content/70 tabular-nums">
                        {formatQty(it.system_quantity)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {formatQty(it.counted_quantity)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-lg text-xs font-bold ${
                            v > 0
                              ? "bg-emerald-500/10 text-emerald-700"
                              : v < 0
                              ? "bg-rose-500/10 text-rose-700"
                              : "bg-base-200 text-base-content/60"
                          }`}
                        >
                          {v > 0 ? `+${formatQty(v)}` : v === 0 ? "Match" : formatQty(v)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-base-content/65">{it.remarks || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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

export default function StockCountsPage() {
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
  const [locationFilter, setLocationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("count_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [completeTarget, setCompleteTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type, countDoc }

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
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);
  const companyOptions = useMemo(
    () => [
      { value: "", label: "All Companies" },
      ...companies.map((c) => ({
        value: String(c.id),
        label: c.company_name || c.name,
      })),
    ],
    [companies]
  );

  const { data: locResp } = useAllStockLocations({
    is_active: true,
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const locations = useMemo(() => extractList(locResp), [locResp]);
  const locationOptions = useMemo(
    () => [
      { value: "", label: "All Locations" },
      ...locations.map((l) => ({
        value: String(l.id),
        label: `${l.location_name} (${l.location_code})`,
      })),
    ],
    [locations]
  );

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(locationFilter ? { stock_location_id: Number(locationFilter) } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [page, limit, search, activeCompanyScope, locationFilter, statusFilter, fromDate, toDate, sortBy, sortOrder]
  );

  const { data: listResp, isFetching, refetch } = useStockCounts(queryParams);
  const rows = useMemo(() => extractList(listResp), [listResp]);
  const meta = extractMeta(listResp, page, limit, rows.length);

  const pageCounts = useMemo(() => {
    let active = 0;
    let completed = 0;
    let posted = 0;
    for (const r of rows) {
      if (r.status === STOCK_COUNT_STATUSES.DRAFT || r.status === STOCK_COUNT_STATUSES.IN_PROGRESS) {
        active += 1;
      } else if (r.status === STOCK_COUNT_STATUSES.COMPLETED) completed += 1;
      else if (r.status === STOCK_COUNT_STATUSES.POSTED) posted += 1;
    }
    return { active, completed, posted };
  }, [rows]);

  const createCount = useCreateStockCount();
  const updateCount = useUpdateStockCount();
  const startCount = useStartStockCount();
  const completeCount = useCompleteStockCount();
  const postCount = usePostStockCount();
  const cancelCount = useCancelStockCount();
  const deleteCount = useDeleteStockCount();

  const handleOpenEdit = async (cnt) => {
    try {
      const fullRes = await getStockCountById(cnt.id);
      setFormModal({ open: true, data: extractEntity(fullRes) || cnt });
    } catch {
      setFormModal({ open: true, data: cnt });
    }
  };

  const handleOpenDetail = async (cnt) => {
    try {
      const fullRes = await getStockCountById(cnt.id);
      setDetailTarget(extractEntity(fullRes) || cnt);
    } catch {
      setDetailTarget(cnt);
    }
  };

  const handleSaveCount = async (payload, done) => {
    try {
      if (formModal.data?.id) {
        const res = await updateCount.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(res?.message || "Draft count updated");
      } else {
        const res = await createCount.mutateAsync(payload);
        toast.success(res?.message || "Stock count sheet created");
      }
      setFormModal({ open: false, data: null });
      done?.();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to save stock count"));
    }
  };

  const handleCompleteSubmit = async ({ id, data }, done) => {
    try {
      const res = await completeCount.mutateAsync({ id, data });
      toast.success(res?.message || "Count quantities recorded & sheet marked Completed");
      setCompleteTarget(null);
      done?.();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to complete stock count"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, countDoc } = confirmAction;
    try {
      if (type === "start") {
        const res = await startCount.mutateAsync(countDoc.id);
        toast.success(res?.message || `${countDoc.count_number} counting started`);
      } else if (type === "post") {
        const res = await postCount.mutateAsync(countDoc.id);
        toast.success(res?.message || `${countDoc.count_number} variances posted to ledger`);
      } else if (type === "cancel") {
        const res = await cancelCount.mutateAsync(countDoc.id);
        toast.success(res?.message || `${countDoc.count_number} cancelled`);
      } else if (type === "delete") {
        const res = await deleteCount.mutateAsync(countDoc.id);
        toast.success(res?.message || `${countDoc.count_number} deleted`);
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractStockError(err, "Count action failed"));
    }
  };

  const confirmBusy =
    startCount.isPending || postCount.isPending || cancelCount.isPending || deleteCount.isPending;

  const confirmCopy = useMemo(() => {
    if (!confirmAction) return {};
    const { type, countDoc } = confirmAction;
    if (type === "start") {
      return {
        title: "Start Physical Audit",
        tone: "ship",
        confirmLabel: "Start Counting",
        description: `Begin active shelf counting for ${countDoc.count_number} at ${countDoc.location_name || "location"}?`,
      };
    }
    if (type === "post") {
      return {
        title: "Post Count Variances",
        tone: "stock",
        confirmLabel: "Post Variances",
        description: `Reconcile ledger stock balances for ${countDoc.count_number}? All non-zero discrepancies will auto-post Adjustment In/Out entries.`,
      };
    }
    if (type === "cancel") {
      return {
        title: "Cancel Stock Count",
        tone: "warning",
        confirmLabel: "Cancel Sheet",
        description: `Cancel audit sheet ${countDoc.count_number}?`,
      };
    }
    return {
      title: "Delete Draft Count",
      tone: "danger",
      confirmLabel: "Delete Draft",
      description: `Permanently delete draft count sheet ${countDoc.count_number}?`,
    };
  }, [confirmAction]);

  const hasFilters = Boolean(search || companyFilter || locationFilter || statusFilter || fromDate || toDate);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Physical Stock Counts & Audits"
        subtitle="Snapshot warehouse & showroom stock, verify physical shelves & auto-post count variances"
        icon={ClipboardCheck}
        accent="violet"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            />
            <Button variant="outline" size="sm" icon={Boxes} onClick={() => navigate(ROUTES.STOCK)}>
              Stock Overview
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              New Stock Count
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Audit Sheets
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{meta.total}</div>
          <span className="text-xs text-base-content/50">Recorded counts</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Open / Counting (Page)
          </span>
          <div className="text-2xl font-black text-sky-600 mt-1 tabular-nums">
            {pageCounts.active}
          </div>
          <span className="text-xs text-base-content/50">Draft & in progress</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Ready to Post (Page)
          </span>
          <div className="text-2xl font-black text-violet-600 mt-1 tabular-nums">
            {pageCounts.completed}
          </div>
          <span className="text-xs text-base-content/50">Counted, awaiting approval post</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Reconciled / Posted (Page)
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {pageCounts.posted}
          </div>
          <span className="text-xs text-base-content/50">Variances applied to stock</span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StockSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            onClear={() => {
              setSearch("");
              setPage(1);
            }}
            placeholder="Search by count number, location or audit notes... (Press /)"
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
              { value: STOCK_COUNT_STATUSES.DRAFT, label: "Draft" },
              { value: STOCK_COUNT_STATUSES.IN_PROGRESS, label: "Counting In Progress" },
              { value: STOCK_COUNT_STATUSES.COMPLETED, label: "Count Completed" },
              { value: STOCK_COUNT_STATUSES.POSTED, label: "Posted" },
              { value: STOCK_COUNT_STATUSES.CANCELLED, label: "Cancelled" },
            ]}
          />

          <MasterFilterDropdown
            label="Location"
            icon={MapPin}
            value={locationFilter}
            onChange={(val) => {
              setLocationFilter(val);
              setPage(1);
            }}
            options={locationOptions}
            searchable
          />

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setLocationFilter("");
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
            placeholder="Count Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "count_date")}
            options={[
              { value: "count_date", label: "Count Date" },
              { value: "count_number", label: "Count No" },
              { value: "status", label: "Status" },
              { value: "created_at", label: "Created Time" },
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
                setLocationFilter("");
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

      {/* Table */}
      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <ClipboardCheck className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No physical stock counts found</h4>
          <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
            Create a physical audit count to snapshot shelf stock and reconcile discrepancies cleanly.
          </p>
          <Button
            className="mt-4"
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setFormModal({ open: true, data: null })}
          >
            New Stock Count
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Count # / Date</th>
                  <th className="px-4 py-3 text-left">Audit Location</th>
                  <th className="px-4 py-3 text-right">SKUs Counted</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Notes</th>
                  <th className="px-4 py-3 text-right">Audit Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((cnt) => {
                  const isDraft = cnt.status === STOCK_COUNT_STATUSES.DRAFT;
                  const isCounting = cnt.status === STOCK_COUNT_STATUSES.IN_PROGRESS;
                  const isCompleted = cnt.status === STOCK_COUNT_STATUSES.COMPLETED;
                  const canCancel = isDraft || isCounting || isCompleted;

                  return (
                    <tr key={cnt.id} className="hover:bg-base-200/35 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={STOCK_CODE_BADGE_CLASS}>{cnt.count_number}</span>
                        <div className="text-[11px] text-base-content/55 mt-1">
                          {formatDate(cnt.count_date)}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-base-content">
                          {cnt.location_name || `Loc #${cnt.stock_location_id}`}
                        </div>
                        <div className="text-xs text-base-content/55">
                          {cnt.branch_name || cnt.location_code || "—"}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {cnt.item_count ?? cnt.items?.length ?? 0} SKUs
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <StockStatusBadge status={cnt.status} />
                      </td>

                      <td className="px-4 py-3 text-xs text-base-content/65 max-w-[200px] truncate">
                        {cnt.notes || "—"}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="tooltip tooltip-left" data-tip="View Audit Sheet">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(cnt)}
                              className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer transition-colors"
                              aria-label="View Audit Sheet"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>

                          {isDraft && (
                            <>
                              <div className="tooltip tooltip-left tooltip-primary" data-tip="Edit Draft">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(cnt)}
                                  className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer transition-colors"
                                  aria-label="Edit Draft"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                              </div>
                              <div className="tooltip tooltip-left" data-tip="Start Counting">
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "start", countDoc: cnt })}
                                  className="px-2.5 py-1.5 rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                  aria-label="Start Counting"
                                >
                                  <Play className="w-3.5 h-3.5" />
                                  Start
                                </button>
                              </div>
                            </>
                          )}

                          {(isDraft || isCounting) && (
                            <div
                              className="tooltip tooltip-left tooltip-primary"
                              data-tip="Enter Physical Quantities"
                            >
                              <button
                                type="button"
                                onClick={() => setCompleteTarget(cnt)}
                                className="px-2.5 py-1.5 rounded-xl bg-violet-500/10 text-violet-700 dark:text-violet-300 hover:bg-violet-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                aria-label="Enter Physical Quantities"
                              >
                                <CheckSquare className="w-3.5 h-3.5" />
                                Count
                              </button>
                            </div>
                          )}

                          {isCompleted && (
                            <>
                              <div
                                className="tooltip tooltip-left"
                                data-tip="Modify Counted Quantities"
                              >
                                <button
                                  type="button"
                                  onClick={() => setCompleteTarget(cnt)}
                                  className="px-2.5 py-1.5 rounded-xl bg-base-200 hover:bg-base-300 text-xs font-bold cursor-pointer transition-colors"
                                >
                                  Edit Counts
                                </button>
                              </div>
                              <div
                                className="tooltip tooltip-left tooltip-primary"
                                data-tip="Post Variances to Stock"
                              >
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "post", countDoc: cnt })}
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                  aria-label="Post Variances to Stock"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Post
                                </button>
                              </div>
                            </>
                          )}

                          {canCancel && (
                            <div className="tooltip tooltip-left" data-tip="Cancel Count">
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "cancel", countDoc: cnt })}
                                className="p-2 rounded-xl hover:bg-amber-500/10 text-amber-600 cursor-pointer transition-colors"
                                aria-label="Cancel Count"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          {isDraft && (
                            <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Draft">
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "delete", countDoc: cnt })}
                                className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500 cursor-pointer transition-colors"
                                aria-label="Delete Draft"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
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

      <StockCountModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createCount.isPending || updateCount.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSaveCount}
      />

      <StockCountCompleteModal
        isOpen={Boolean(completeTarget)}
        countId={completeTarget?.id}
        initialCount={completeTarget}
        saving={completeCount.isPending}
        onClose={() => setCompleteTarget(null)}
        onSubmit={handleCompleteSubmit}
      />

      <CountDetailModal countDoc={detailTarget} onClose={() => setDetailTarget(null)} />

      <StockConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        highlightCode={confirmAction?.countDoc?.count_number}
        confirmLabel={confirmCopy.confirmLabel}
        tone={confirmCopy.tone}
        loading={confirmBusy}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
