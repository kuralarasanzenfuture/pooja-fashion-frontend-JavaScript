import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  SlidersHorizontal,
  Plus,
  RefreshCw,
  Building,
  MapPin,
  ArrowUpDown,
  Eye,
  Pencil,
  CheckCircle2,
  XCircle,
  Trash2,
  Boxes,
  AlertOctagon,
  PackageMinus,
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
import { getStockAdjustmentById } from "../services/stockAdjustmentService.js";
import {
  useStockAdjustments,
  useCreateStockAdjustment,
  useUpdateStockAdjustment,
  usePostStockAdjustment,
  useCancelStockAdjustment,
  useDeleteStockAdjustment,
} from "../hooks/useStockAdjustments.js";
import StockSearchBar from "../components/StockSearchBar.jsx";
import StockStatusBadge, { AdjustmentReasonBadge } from "../components/StockStatusBadge.jsx";
import StockAdjustmentModal from "../components/StockAdjustmentModal.jsx";
import StockConfirmActionModal from "../components/StockConfirmActionModal.jsx";
import {
  STOCK_ADJUSTMENT_REASONS,
  STOCK_ADJUSTMENT_REASON_LABELS,
  STOCK_ADJUSTMENT_STATUSES,
  STOCK_CODE_BADGE_CLASS,
  extractEntity,
  extractList,
  extractMeta,
  extractStockError,
  formatCurrency,
  formatDate,
  formatQty,
} from "../utils/stockHelper.js";
import { ROUTES } from "../../../constants/routes.js";

const PRESET_HEADER = {
  damaged: {
    title: "Damaged Stock Entries",
    subtitle: "Write off or isolate torn, water-damaged & factory-defective garments with ledger traceability",
    icon: AlertOctagon,
    accent: "rose",
  },
  missing: {
    title: "Lost Stock & Shrinkage",
    subtitle: "Record missing, stolen or unaccounted stock write-offs for audit reconciliation",
    icon: PackageMinus,
    accent: "amber",
  },
  default: {
    title: "Stock Adjustments & Write-Offs",
    subtitle: "Increase or decrease physical inventory balances with reason codes & immutable ledger posting",
    icon: SlidersHorizontal,
    accent: "indigo",
  },
};

function AdjustmentDetailModal({ adjustment, onClose }) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    Boolean(adjustment),
    onClose
  );
  if (!isRendered || !adjustment) return null;

  const items = Array.isArray(adjustment.items) ? adjustment.items : [];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-4xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[88vh] ${cardClasses}`}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-600/10 via-rose-500/5 to-transparent border-b border-base-300 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/15 text-indigo-600 flex items-center justify-center border border-indigo-500/20">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-extrabold text-base-content">Adjustment Sheet</h3>
                <span className={STOCK_CODE_BADGE_CLASS}>{adjustment.adjustment_number}</span>
                <AdjustmentReasonBadge reason={adjustment.adjustment_reason} />
                <StockStatusBadge status={adjustment.status} />
              </div>
              <p className="text-xs text-base-content/60 mt-0.5">
                {adjustment.location_name || "Location"} • {formatDate(adjustment.adjustment_date)}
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
          {adjustment.notes && (
            <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 text-xs text-base-content/80">
              <span className="font-bold">Notes:</span> {adjustment.notes}
            </div>
          )}

          <div className="rounded-2xl border border-base-300 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Product / Variant</th>
                  <th className="px-4 py-3 text-left">Direction</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Unit Cost</th>
                  <th className="px-4 py-3 text-left">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {items.map((it) => (
                  <tr key={it.id} className="hover:bg-base-200/30">
                    <td className="px-4 py-3">
                      <div className="font-bold text-base-content">{it.product_name}</div>
                      <div className="text-xs text-base-content/60">
                        {it.variant_name} {it.variant_code ? `• ${it.variant_code}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                          it.adjustment_type === "increase"
                            ? "bg-emerald-500/10 text-emerald-700"
                            : "bg-rose-500/10 text-rose-700"
                        }`}
                      >
                        {it.adjustment_type === "increase" ? "+ Increase" : "- Decrease"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">
                      {formatQty(it.quantity)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      {formatCurrency(it.unit_cost)}
                    </td>
                    <td className="px-4 py-3 text-xs text-base-content/65">{it.remarks || "—"}</td>
                  </tr>
                ))}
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

export default function StockAdjustmentsPage({ presetReason = "" }) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const headerCfg = PRESET_HEADER[presetReason] || PRESET_HEADER.default;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [companyFilter, setCompanyFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [reasonFilter, setReasonFilter] = useState(presetReason || "");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("adjustment_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [formModal, setFormModal] = useState({ open: false, data: null });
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
      ...(reasonFilter ? { adjustment_reason: reasonFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [page, limit, search, activeCompanyScope, locationFilter, reasonFilter, statusFilter, fromDate, toDate, sortBy, sortOrder]
  );

  const { data: listResp, isFetching, refetch } = useStockAdjustments(queryParams);
  const rows = useMemo(() => extractList(listResp), [listResp]);
  const meta = extractMeta(listResp, page, limit, rows.length);

  const pageCounts = useMemo(() => {
    let draft = 0;
    let posted = 0;
    for (const r of rows) {
      if (r.status === STOCK_ADJUSTMENT_STATUSES.DRAFT) draft += 1;
      else if (r.status === STOCK_ADJUSTMENT_STATUSES.POSTED) posted += 1;
    }
    return { draft, posted };
  }, [rows]);

  const createAdj = useCreateStockAdjustment();
  const updateAdj = useUpdateStockAdjustment();
  const postAdj = usePostStockAdjustment();
  const cancelAdj = useCancelStockAdjustment();
  const deleteAdj = useDeleteStockAdjustment();

  const handleOpenEdit = async (adj) => {
    try {
      const fullRes = await getStockAdjustmentById(adj.id);
      setFormModal({ open: true, data: extractEntity(fullRes) || adj });
    } catch {
      setFormModal({ open: true, data: adj });
    }
  };

  const handleOpenDetail = async (adj) => {
    try {
      const fullRes = await getStockAdjustmentById(adj.id);
      setDetailTarget(extractEntity(fullRes) || adj);
    } catch {
      setDetailTarget(adj);
    }
  };

  const handleSaveAdjustment = async (payload, done) => {
    try {
      if (formModal.data?.id) {
        const res = await updateAdj.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(res?.message || "Draft adjustment updated");
      } else {
        const res = await createAdj.mutateAsync(payload);
        toast.success(res?.message || "Stock adjustment saved");
      }
      setFormModal({ open: false, data: null });
      done?.();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to save stock adjustment"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, adj } = confirmAction;
    try {
      if (type === "post") {
        const res = await postAdj.mutateAsync(adj.id);
        toast.success(res?.message || `${adj.adjustment_number} posted to stock ledger`);
      } else if (type === "cancel") {
        const res = await cancelAdj.mutateAsync(adj.id);
        toast.success(res?.message || `${adj.adjustment_number} cancelled`);
      } else if (type === "delete") {
        const res = await deleteAdj.mutateAsync(adj.id);
        toast.success(res?.message || `${adj.adjustment_number} deleted`);
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractStockError(err, "Adjustment action failed"));
    }
  };

  const confirmBusy = postAdj.isPending || cancelAdj.isPending || deleteAdj.isPending;

  const confirmCopy = useMemo(() => {
    if (!confirmAction) return {};
    const { type, adj } = confirmAction;
    if (type === "post") {
      return {
        title: "Post Stock Adjustment",
        tone: "stock",
        confirmLabel: "Post to Ledger",
        description: `Apply balance increases/decreases from ${adj.adjustment_number} at ${adj.location_name || "location"}?`,
      };
    }
    if (type === "cancel") {
      return {
        title: "Cancel Adjustment",
        tone: "warning",
        confirmLabel: "Cancel Adjustment",
        description: `Cancel draft stock adjustment ${adj.adjustment_number}?`,
      };
    }
    return {
      title: "Delete Draft Adjustment",
      tone: "danger",
      confirmLabel: "Delete Draft",
      description: `Permanently delete draft stock adjustment ${adj.adjustment_number}?`,
    };
  }, [confirmAction]);

  const hasFilters = Boolean(search || companyFilter || locationFilter || reasonFilter || statusFilter || fromDate || toDate);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title={headerCfg.title}
        subtitle={headerCfg.subtitle}
        icon={headerCfg.icon}
        accent={headerCfg.accent}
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
              Balances
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              New Adjustment
            </Button>
          </div>
        }
      />

      {/* Quick Reason Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { value: "", label: "All Reasons" },
          { value: STOCK_ADJUSTMENT_REASONS.DAMAGED, label: "Damaged Stock" },
          { value: STOCK_ADJUSTMENT_REASONS.MISSING, label: "Lost / Missing" },
          { value: STOCK_ADJUSTMENT_REASONS.EXCESS, label: "Excess Found" },
          { value: STOCK_ADJUSTMENT_REASONS.CORRECTION, label: "Corrections" },
          { value: STOCK_ADJUSTMENT_REASONS.OTHER, label: "Other" },
        ].map((chip) => (
          <button
            key={chip.value || "all"}
            type="button"
            onClick={() => {
              setReasonFilter(chip.value);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
              reasonFilter === chip.value
                ? "bg-primary text-primary-content border-primary shadow-sm"
                : "bg-base-100 text-base-content/70 border-base-300 hover:border-indigo-400/60"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Adjustments
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{meta.total}</div>
          <span className="text-xs text-base-content/50">Matched entries</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Drafts Awaiting Post (Page)
          </span>
          <div className="text-2xl font-black text-amber-600 mt-1 tabular-nums">
            {pageCounts.draft}
          </div>
          <span className="text-xs text-base-content/50">Post to impact stock balance</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Posted to Ledger (Page)
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {pageCounts.posted}
          </div>
          <span className="text-xs text-base-content/50">Committed stock adjustments</span>
        </div>
      </div>

      {/* Filter Toolbar */}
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
            placeholder="Search by adjustment number, location or notes... (Press /)"
            className="w-full lg:max-w-xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200">
          <MasterFilterDropdown
            label="Reason"
            value={reasonFilter}
            onChange={(val) => {
              setReasonFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Reasons" },
              ...Object.values(STOCK_ADJUSTMENT_REASONS).map((r) => ({
                value: r,
                label: STOCK_ADJUSTMENT_REASON_LABELS[r] || r,
              })),
            ]}
          />

          <MasterFilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Statuses" },
              { value: STOCK_ADJUSTMENT_STATUSES.DRAFT, label: "Draft" },
              { value: STOCK_ADJUSTMENT_STATUSES.POSTED, label: "Posted" },
              { value: STOCK_ADJUSTMENT_STATUSES.CANCELLED, label: "Cancelled" },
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
            placeholder="Adjustment Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "adjustment_date")}
            options={[
              { value: "adjustment_date", label: "Adjustment Date" },
              { value: "adjustment_number", label: "Adjustment No" },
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
                setReasonFilter("");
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
          <SlidersHorizontal className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No stock adjustments found</h4>
          <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
            Create an adjustment to write off damaged pieces, log missing items or record found excess.
          </p>
          <Button
            className="mt-4"
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setFormModal({ open: true, data: null })}
          >
            New Adjustment
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Adjustment # / Date</th>
                  <th className="px-4 py-3 text-left">Location</th>
                  <th className="px-4 py-3 text-left">Reason</th>
                  <th className="px-4 py-3 text-right">Items</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Notes</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((adj) => {
                  const isDraft = adj.status === STOCK_ADJUSTMENT_STATUSES.DRAFT;
                  return (
                    <tr key={adj.id} className="hover:bg-base-200/35 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={STOCK_CODE_BADGE_CLASS}>{adj.adjustment_number}</span>
                        <div className="text-[11px] text-base-content/55 mt-1">
                          {formatDate(adj.adjustment_date)}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-base-content">
                          {adj.location_name || `Loc #${adj.stock_location_id}`}
                        </div>
                        <div className="text-xs text-base-content/55">
                          {adj.branch_name || adj.location_code || "—"}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <AdjustmentReasonBadge reason={adj.adjustment_reason} />
                      </td>

                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {adj.item_count ?? adj.items?.length ?? 0} SKUs
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <StockStatusBadge status={adj.status} />
                      </td>

                      <td className="px-4 py-3 text-xs text-base-content/65 max-w-[200px] truncate">
                        {adj.notes || "—"}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="tooltip tooltip-left" data-tip="View Adjustment Items">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(adj)}
                              className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer transition-colors"
                              aria-label="View Adjustment Items"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>

                          {isDraft && (
                            <>
                              <div className="tooltip tooltip-left tooltip-primary" data-tip="Edit Draft">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(adj)}
                                  className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer transition-colors"
                                  aria-label="Edit Draft"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                              </div>
                              <div
                                className="tooltip tooltip-left tooltip-primary"
                                data-tip="Post Adjustment to Ledger"
                              >
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "post", adj })}
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                  aria-label="Post Adjustment to Ledger"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Post
                                </button>
                              </div>
                              <div className="tooltip tooltip-left" data-tip="Cancel Draft">
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "cancel", adj })}
                                  className="p-2 rounded-xl hover:bg-amber-500/10 text-amber-600 cursor-pointer transition-colors"
                                  aria-label="Cancel Draft"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </div>
                              <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Draft">
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "delete", adj })}
                                  className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500 cursor-pointer transition-colors"
                                  aria-label="Delete Draft"
                                >
                                  <Trash2 className="w-4 h-4" />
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

      <StockAdjustmentModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultReason={presetReason || STOCK_ADJUSTMENT_REASONS.CORRECTION}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createAdj.isPending || updateAdj.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSaveAdjustment}
      />

      <AdjustmentDetailModal adjustment={detailTarget} onClose={() => setDetailTarget(null)} />

      <StockConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        highlightCode={confirmAction?.adj?.adjustment_number}
        confirmLabel={confirmCopy.confirmLabel}
        tone={confirmCopy.tone}
        loading={confirmBusy}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
