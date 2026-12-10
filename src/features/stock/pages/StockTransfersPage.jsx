import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ArrowRightLeft,
  Plus,
  RefreshCw,
  Building,
  MapPin,
  ArrowUpDown,
  Truck,
  PackageCheck,
  Pencil,
  XCircle,
  Trash2,
  Eye,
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
import { getStockTransferById } from "../services/stockTransferService.js";
import {
  useStockTransfers,
  useCreateStockTransfer,
  useUpdateStockTransfer,
  useShipStockTransfer,
  useReceiveStockTransfer,
  useCancelStockTransfer,
  useDeleteStockTransfer,
} from "../hooks/useStockTransfers.js";
import StockSearchBar from "../components/StockSearchBar.jsx";
import StockStatusBadge from "../components/StockStatusBadge.jsx";
import StockTransferModal from "../components/StockTransferModal.jsx";
import StockTransferReceiveModal from "../components/StockTransferReceiveModal.jsx";
import StockConfirmActionModal from "../components/StockConfirmActionModal.jsx";
import {
  STOCK_TRANSFER_STATUSES,
  STOCK_CODE_BADGE_CLASS,
  extractEntity,
  extractList,
  extractMeta,
  extractStockError,
  formatDate,
  formatQty,
} from "../utils/stockHelper.js";
import { ROUTES } from "../../../constants/routes.js";

function TransferDetailModal({ transfer, onClose }) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    Boolean(transfer),
    onClose
  );
  if (!isRendered || !transfer) return null;

  const items = Array.isArray(transfer.items) ? transfer.items : [];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-4xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[88vh] ${cardClasses}`}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-600/10 via-sky-500/5 to-transparent border-b border-base-300 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/15 text-indigo-600 flex items-center justify-center border border-indigo-500/20">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-extrabold text-base-content">Stock Transfer Sheet</h3>
                <span className={STOCK_CODE_BADGE_CLASS}>{transfer.transfer_number}</span>
                <StockStatusBadge status={transfer.status} />
              </div>
              <p className="text-xs text-base-content/60 mt-0.5">
                {transfer.from_location_name} → {transfer.to_location_name} • {formatDate(transfer.transfer_date)}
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
          {transfer.notes && (
            <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 text-xs text-base-content/80">
              <span className="font-bold">Notes:</span> {transfer.notes}
            </div>
          )}

          <div className="rounded-2xl border border-base-300 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Product / Variant</th>
                  <th className="px-4 py-3 text-right">Planned</th>
                  <th className="px-4 py-3 text-right">Shipped</th>
                  <th className="px-4 py-3 text-right">Received</th>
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
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatQty(it.quantity)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-indigo-600 tabular-nums">
                      {formatQty(it.shipped_quantity)}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-emerald-600 tabular-nums">
                      {formatQty(it.received_quantity)}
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

export default function StockTransfersPage() {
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
  const [fromLocFilter, setFromLocFilter] = useState("");
  const [toLocFilter, setToLocFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("transfer_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [receiveTarget, setReceiveTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type, transfer }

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
  const fromLocOptions = useMemo(
    () => [
      { value: "", label: "All Origin Locations" },
      ...locations.map((l) => ({
        value: String(l.id),
        label: `${l.location_name} (${l.location_code})`,
      })),
    ],
    [locations]
  );
  const toLocOptions = useMemo(
    () => [
      { value: "", label: "All Destination Locations" },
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
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(fromLocFilter ? { from_location_id: Number(fromLocFilter) } : {}),
      ...(toLocFilter ? { to_location_id: Number(toLocFilter) } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [page, limit, search, activeCompanyScope, statusFilter, fromLocFilter, toLocFilter, fromDate, toDate, sortBy, sortOrder]
  );

  const { data: listResp, isFetching, refetch } = useStockTransfers(queryParams);
  const rows = useMemo(() => extractList(listResp), [listResp]);
  const meta = extractMeta(listResp, page, limit, rows.length);

  const pageCounts = useMemo(() => {
    let draft = 0;
    let inTransit = 0;
    let received = 0;
    for (const r of rows) {
      if (r.status === STOCK_TRANSFER_STATUSES.DRAFT) draft += 1;
      else if (
        r.status === STOCK_TRANSFER_STATUSES.SHIPPED ||
        r.status === STOCK_TRANSFER_STATUSES.PARTIALLY_RECEIVED
      ) {
        inTransit += 1;
      } else if (r.status === STOCK_TRANSFER_STATUSES.RECEIVED) received += 1;
    }
    return { draft, inTransit, received };
  }, [rows]);

  const createTransfer = useCreateStockTransfer();
  const updateTransfer = useUpdateStockTransfer();
  const shipTransfer = useShipStockTransfer();
  const receiveTransfer = useReceiveStockTransfer();
  const cancelTransfer = useCancelStockTransfer();
  const deleteTransfer = useDeleteStockTransfer();

  const handleOpenEdit = async (tr) => {
    try {
      const fullRes = await getStockTransferById(tr.id);
      setFormModal({ open: true, data: extractEntity(fullRes) || tr });
    } catch {
      setFormModal({ open: true, data: tr });
    }
  };

  const handleOpenReceive = async (tr) => {
    try {
      const fullRes = await getStockTransferById(tr.id);
      setReceiveTarget(extractEntity(fullRes) || tr);
    } catch {
      setReceiveTarget(tr);
    }
  };

  const handleOpenDetail = async (tr) => {
    try {
      const fullRes = await getStockTransferById(tr.id);
      setDetailTarget(extractEntity(fullRes) || tr);
    } catch {
      setDetailTarget(tr);
    }
  };

  const handleSaveTransfer = async (payload, done) => {
    try {
      if (formModal.data?.id) {
        const res = await updateTransfer.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(res?.message || "Draft transfer updated");
      } else {
        const res = await createTransfer.mutateAsync(payload);
        toast.success(res?.message || "Stock transfer created");
      }
      setFormModal({ open: false, data: null });
      done?.();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to save transfer"));
    }
  };

  const handleConfirmReceive = async ({ id, data }, done) => {
    try {
      const res = await receiveTransfer.mutateAsync({ id, data });
      toast.success(res?.message || "Stock transfer received at destination");
      setReceiveTarget(null);
      done?.();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to receive stock transfer"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, transfer } = confirmAction;
    try {
      if (type === "ship") {
        const res = await shipTransfer.mutateAsync(transfer.id);
        toast.success(res?.message || `${transfer.transfer_number} dispatched into transit`);
      } else if (type === "cancel") {
        const res = await cancelTransfer.mutateAsync(transfer.id);
        toast.success(res?.message || `${transfer.transfer_number} cancelled`);
      } else if (type === "delete") {
        const res = await deleteTransfer.mutateAsync(transfer.id);
        toast.success(res?.message || `${transfer.transfer_number} deleted`);
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractStockError(err, "Transfer action failed"));
    }
  };

  const confirmBusy = shipTransfer.isPending || cancelTransfer.isPending || deleteTransfer.isPending;

  const confirmCopy = useMemo(() => {
    if (!confirmAction) return {};
    const { type, transfer } = confirmAction;
    if (type === "ship") {
      return {
        title: "Dispatch Stock Transfer",
        tone: "ship",
        confirmLabel: "Ship Stock Now",
        description: `Deduct items from ${transfer.from_location_name} and mark ${transfer.transfer_number} as In Transit?`,
      };
    }
    if (type === "cancel") {
      return {
        title: "Cancel Stock Transfer",
        tone: "warning",
        confirmLabel: "Cancel Transfer",
        description: `Cancel transfer ${transfer.transfer_number}? If shipped, dispatched stock will be rolled back to origin.`,
      };
    }
    return {
      title: "Delete Draft Transfer",
      tone: "danger",
      confirmLabel: "Delete Draft",
      description: `Permanently delete draft transfer ${transfer.transfer_number}?`,
    };
  }, [confirmAction]);

  const hasFilters = Boolean(search || companyFilter || statusFilter || fromLocFilter || toLocFilter || fromDate || toDate);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Inter-Location Stock Transfers"
        subtitle="Move stock between showrooms, central warehouses and godowns with full in-transit & partial receipt tracking"
        icon={ArrowRightLeft}
        accent="indigo"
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
              New Transfer
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Transfers
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{meta.total}</div>
          <span className="text-xs text-base-content/50">Matched documents</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Drafts (Page)
          </span>
          <div className="text-2xl font-black text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
            {pageCounts.draft}
          </div>
          <span className="text-xs text-base-content/50">Ready for dispatch</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            In Transit / Partial
          </span>
          <div className="text-2xl font-black text-indigo-600 mt-1 tabular-nums">
            {pageCounts.inTransit}
          </div>
          <span className="text-xs text-base-content/50">Awaiting destination check-in</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Completed (Page)
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {pageCounts.received}
          </div>
          <span className="text-xs text-base-content/50">Fully received at destination</span>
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
            placeholder="Search by transfer number, location name or notes... (Press /)"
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
              { value: STOCK_TRANSFER_STATUSES.DRAFT, label: "Draft" },
              { value: STOCK_TRANSFER_STATUSES.SHIPPED, label: "In Transit (Shipped)" },
              { value: STOCK_TRANSFER_STATUSES.PARTIALLY_RECEIVED, label: "Partially Received" },
              { value: STOCK_TRANSFER_STATUSES.RECEIVED, label: "Received" },
              { value: STOCK_TRANSFER_STATUSES.CANCELLED, label: "Cancelled" },
            ]}
          />

          <MasterFilterDropdown
            label="From Location"
            icon={MapPin}
            value={fromLocFilter}
            onChange={(val) => {
              setFromLocFilter(val);
              setPage(1);
            }}
            options={fromLocOptions}
            searchable
          />

          <MasterFilterDropdown
            label="To Location"
            icon={MapPin}
            value={toLocFilter}
            onChange={(val) => {
              setToLocFilter(val);
              setPage(1);
            }}
            options={toLocOptions}
            searchable
          />

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setFromLocFilter("");
                setToLocFilter("");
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
            placeholder="Transfer Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "transfer_date")}
            options={[
              { value: "transfer_date", label: "Transfer Date" },
              { value: "transfer_number", label: "Transfer No" },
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
                setStatusFilter("");
                setFromLocFilter("");
                setToLocFilter("");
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

      {/* Transfers Table */}
      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <ArrowRightLeft className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No stock transfers found</h4>
          <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
            Create a transfer to dispatch inventory from Warehouse to Showroom or between locations.
          </p>
          <Button
            className="mt-4"
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setFormModal({ open: true, data: null })}
          >
            New Transfer
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Transfer # / Date</th>
                  <th className="px-4 py-3 text-left">Route (From → To)</th>
                  <th className="px-4 py-3 text-right">Items / Planned</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Notes</th>
                  <th className="px-4 py-3 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((tr) => {
                  const isDraft = tr.status === STOCK_TRANSFER_STATUSES.DRAFT;
                  const canReceive =
                    tr.status === STOCK_TRANSFER_STATUSES.SHIPPED ||
                    tr.status === STOCK_TRANSFER_STATUSES.PARTIALLY_RECEIVED;
                  const canCancel =
                    tr.status === STOCK_TRANSFER_STATUSES.DRAFT ||
                    tr.status === STOCK_TRANSFER_STATUSES.SHIPPED;

                  return (
                    <tr key={tr.id} className="hover:bg-base-200/35 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={STOCK_CODE_BADGE_CLASS}>{tr.transfer_number}</span>
                        <div className="text-[11px] text-base-content/55 mt-1">
                          {formatDate(tr.transfer_date)}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-semibold text-base-content flex-wrap">
                          <span>{tr.from_location_name || `Loc #${tr.from_location_id}`}</span>
                          <span className="text-indigo-500 font-bold">→</span>
                          <span>{tr.to_location_name || `Loc #${tr.to_location_id}`}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        <div className="font-bold text-base-content">
                          {tr.item_count ?? tr.items?.length ?? 0} SKUs
                        </div>
                        <div className="text-xs text-base-content/55">
                          Qty: {formatQty(tr.total_quantity ?? 0)}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <StockStatusBadge status={tr.status} />
                      </td>

                      <td className="px-4 py-3 text-xs text-base-content/65 max-w-[200px] truncate">
                        {tr.notes || "—"}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="tooltip tooltip-left" data-tip="View Transfer Items">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(tr)}
                              className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer transition-colors"
                              aria-label="View Transfer Items"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>

                          {isDraft && (
                            <>
                              <div className="tooltip tooltip-left tooltip-primary" data-tip="Edit Draft">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(tr)}
                                  className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer transition-colors"
                                  aria-label="Edit Draft"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                              </div>
                              <div
                                className="tooltip tooltip-left tooltip-primary"
                                data-tip="Ship / Dispatch Stock"
                              >
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "ship", transfer: tr })}
                                  className="px-2.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                  aria-label="Ship / Dispatch Stock"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                  Ship
                                </button>
                              </div>
                            </>
                          )}

                          {canReceive && (
                            <div
                              className="tooltip tooltip-left tooltip-primary"
                              data-tip="Receive Stock at Destination"
                            >
                              <button
                                type="button"
                                onClick={() => handleOpenReceive(tr)}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                aria-label="Receive Stock at Destination"
                              >
                                <PackageCheck className="w-3.5 h-3.5" />
                                Receive
                              </button>
                            </div>
                          )}

                          {canCancel && (
                            <div className="tooltip tooltip-left" data-tip="Cancel Transfer">
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "cancel", transfer: tr })}
                                className="p-2 rounded-xl hover:bg-amber-500/10 text-amber-600 cursor-pointer transition-colors"
                                aria-label="Cancel Transfer"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          {isDraft && (
                            <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Draft">
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "delete", transfer: tr })}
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

      <StockTransferModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createTransfer.isPending || updateTransfer.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSaveTransfer}
      />

      <StockTransferReceiveModal
        isOpen={Boolean(receiveTarget)}
        transfer={receiveTarget}
        saving={receiveTransfer.isPending}
        onClose={() => setReceiveTarget(null)}
        onSubmit={handleConfirmReceive}
      />

      <TransferDetailModal
        transfer={detailTarget}
        onClose={() => setDetailTarget(null)}
      />

      <StockConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        highlightCode={confirmAction?.transfer?.transfer_number}
        confirmLabel={confirmCopy.confirmLabel}
        tone={confirmCopy.tone}
        loading={confirmBusy}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
