import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Plus,
  RefreshCw,
  Building,
  MapPin,
  ArrowUpDown,
  Unlock,
  CheckCircle2,
  Clock,
  XCircle,
  Boxes,
  History,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllStockLocations } from "../hooks/useStockLocations.js";
import {
  useStockReservations,
  useCreateStockReservation,
  useReleaseStockReservation,
  useConvertStockReservation,
  useExpireStockReservation,
  useCancelStockReservation,
} from "../hooks/useStockReservations.js";
import StockSearchBar from "../components/StockSearchBar.jsx";
import StockStatusBadge from "../components/StockStatusBadge.jsx";
import StockReservationModal from "../components/StockReservationModal.jsx";
import StockConfirmActionModal from "../components/StockConfirmActionModal.jsx";
import VariantStockCardModal from "../components/VariantStockCardModal.jsx";
import {
  STOCK_RESERVATION_STATUSES,
  STOCK_CODE_BADGE_CLASS,
  extractList,
  extractMeta,
  extractStockError,
  formatDateTime,
  formatQty,
} from "../utils/stockHelper.js";
import { ROUTES } from "../../../constants/routes.js";

function ReservationConvertModal({ reservation, saving, onClose, onConfirm }) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    Boolean(reservation),
    onClose
  );
  if (!isRendered || !reservation) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-md bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
      >
        <ConvertBody
          key={reservation.id}
          reservation={reservation}
          saving={saving}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function ConvertBody({ reservation, saving, handleClose, onConfirm }) {
  const [deductStock, setDeductStock] = useState(true);
  const [unitCost, setUnitCost] = useState("0");
  const [remarks, setRemarks] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm?.(
      {
        id: reservation.id,
        data: {
          deduct_stock: Boolean(deductStock),
          unit_cost: Number(unitCost || 0),
          ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
        },
      },
      handleClose
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="px-6 py-4 border-b border-base-300 flex items-center justify-between bg-emerald-500/5">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <h3 className="text-base font-extrabold text-base-content">Convert Reservation to Sale</h3>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6 space-y-4">
        <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 text-xs space-y-1">
          <div className="font-mono font-bold text-indigo-600">{reservation.reservation_number}</div>
          <div className="font-bold text-base-content">
            {reservation.product_name} — {reservation.variant_name}
          </div>
          <div className="text-base-content/65">
            Reserved Qty: <span className="font-bold">{formatQty(reservation.quantity)}</span> at{" "}
            {reservation.location_name}
          </div>
        </div>

        <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-base-300 cursor-pointer hover:bg-base-200/30">
          <input
            type="checkbox"
            checked={deductStock}
            onChange={(e) => setDeductStock(e.target.checked)}
            className="checkbox checkbox-primary checkbox-sm mt-0.5"
          />
          <div>
            <span className="text-xs font-bold text-base-content block">
              Deduct on-hand stock immediately (`deduct_stock`)
            </span>
            <span className="text-[11px] text-base-content/60">
              Unlocks the reservation and writes a `sale` outbound movement in the stock ledger
            </span>
          </div>
        </label>

        {deductStock && (
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5">
              Unit Cost (Optional)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-base-100 border border-base-300 text-sm tabular-nums"
            />
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5">
            Remarks
          </label>
          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="POS Bill # or dispatch note..."
            className="w-full h-10 px-3 rounded-xl bg-base-100 border border-base-300 text-sm"
          />
        </div>
      </div>

      <div className="px-6 py-3.5 border-t border-base-300 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" disabled={saving}>
          {saving ? "Converting..." : "Convert Now"}
        </Button>
      </div>
    </form>
  );
}

export default function StockReservationsPage() {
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
  const [refTypeFilter, setRefTypeFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [convertTarget, setConvertTarget] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type, res }
  const [stockCardVariant, setStockCardVariant] = useState(null);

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
      ...(refTypeFilter ? { reference_type: refTypeFilter } : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [page, limit, search, activeCompanyScope, locationFilter, statusFilter, refTypeFilter, sortBy, sortOrder]
  );

  const { data: listResp, isFetching, refetch } = useStockReservations(queryParams);
  const rows = useMemo(() => extractList(listResp), [listResp]);
  const meta = extractMeta(listResp, page, limit, rows.length);

  const pageStats = useMemo(() => {
    let activeLocks = 0;
    let activeQty = 0;
    let converted = 0;
    for (const r of rows) {
      if (r.status === STOCK_RESERVATION_STATUSES.ACTIVE) {
        activeLocks += 1;
        activeQty += Number(r.quantity || 0);
      } else if (r.status === STOCK_RESERVATION_STATUSES.CONVERTED) {
        converted += 1;
      }
    }
    return { activeLocks, activeQty, converted };
  }, [rows]);

  const createReservation = useCreateStockReservation();
  const releaseReservation = useReleaseStockReservation();
  const convertReservation = useConvertStockReservation();
  const expireReservation = useExpireStockReservation();
  const cancelReservation = useCancelStockReservation();

  const handleSaveReservation = async (payload, done) => {
    try {
      const res = await createReservation.mutateAsync(payload);
      toast.success(res?.message || "Stock reservation created & qty locked");
      setCreateModalOpen(false);
      done?.();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to reserve stock"));
    }
  };

  const handleConvertSubmit = async ({ id, data }, done) => {
    try {
      const res = await convertReservation.mutateAsync({ id, data });
      toast.success(res?.message || "Reservation converted cleanly");
      setConvertTarget(null);
      done?.();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to convert reservation"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, res: item } = confirmAction;
    try {
      if (type === "release") {
        await releaseReservation.mutateAsync(item.id);
        toast.success(`${item.reservation_number} released back to available stock`);
      } else if (type === "expire") {
        await expireReservation.mutateAsync(item.id);
        toast.success(`${item.reservation_number} marked expired`);
      } else if (type === "cancel") {
        await cancelReservation.mutateAsync(item.id);
        toast.success(`${item.reservation_number} cancelled`);
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractStockError(err, "Reservation action failed"));
    }
  };

  const confirmBusy =
    releaseReservation.isPending || expireReservation.isPending || cancelReservation.isPending;

  const confirmCopy = useMemo(() => {
    if (!confirmAction) return {};
    const { type, res: item } = confirmAction;
    if (type === "release") {
      return {
        title: "Release Reserved Stock",
        tone: "stock",
        confirmLabel: "Release Stock",
        description: `Unlock ${formatQty(item.quantity)} units held under ${item.reservation_number} back into free sellable stock?`,
      };
    }
    if (type === "expire") {
      return {
        title: "Expire Reservation Hold",
        tone: "warning",
        confirmLabel: "Mark Expired",
        description: `Expire ${item.reservation_number} and unlock its held units?`,
      };
    }
    return {
      title: "Cancel Stock Reservation",
      tone: "danger",
      confirmLabel: "Cancel Hold",
      description: `Cancel stock reservation ${item.reservation_number} and free its reserved quantity?`,
    };
  }, [confirmAction]);

  const hasFilters = Boolean(search || companyFilter || locationFilter || statusFilter || refTypeFilter);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Stock Reservations & Holds"
        subtitle="Lock quantities for confirmed customer orders, VIP bookings or pending retail holds"
        icon={ShieldCheck}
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
            <Button variant="outline" size="sm" icon={Boxes} onClick={() => navigate(ROUTES.STOCK)}>
              Stock Overview
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setCreateModalOpen(true)}
            >
              Reserve Stock
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Reservations
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{meta.total}</div>
          <span className="text-xs text-base-content/50">Tracked holds</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Active Holds (Page)
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {pageStats.activeLocks} ({formatQty(pageStats.activeQty)} qty)
          </div>
          <span className="text-xs text-base-content/50">Currently subtracted from available</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Converted to Sales (Page)
          </span>
          <div className="text-2xl font-black text-indigo-600 mt-1 tabular-nums">
            {pageStats.converted}
          </div>
          <span className="text-xs text-base-content/50">Fulfilled reservations</span>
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
            placeholder="Search by reservation number, product, variant or reference... (Press /)"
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
              { value: STOCK_RESERVATION_STATUSES.ACTIVE, label: "Active Lock" },
              { value: STOCK_RESERVATION_STATUSES.CONVERTED, label: "Converted to Sale" },
              { value: STOCK_RESERVATION_STATUSES.RELEASED, label: "Released" },
              { value: STOCK_RESERVATION_STATUSES.EXPIRED, label: "Expired" },
              { value: STOCK_RESERVATION_STATUSES.CANCELLED, label: "Cancelled" },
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

          <MasterFilterDropdown
            label="Reference Type"
            value={refTypeFilter}
            onChange={(val) => {
              setRefTypeFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All References" },
              { value: "manual", label: "Manual Hold" },
              { value: "sales_order", label: "Sales Order" },
              { value: "customer_booking", label: "Customer Booking" },
              { value: "alteration", label: "Tailoring / Alteration" },
            ]}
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

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "created_at")}
            options={[
              { value: "created_at", label: "Created Time" },
              { value: "reservation_number", label: "Reservation No" },
              { value: "expires_at", label: "Expiry Date" },
              { value: "quantity", label: "Reserved Qty" },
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
                setLocationFilter("");
                setStatusFilter("");
                setRefTypeFilter("");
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
          <ShieldCheck className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No stock reservations found</h4>
          <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
            Create a reservation hold to soft-lock inventory units against a customer booking or sales order.
          </p>
          <Button
            className="mt-4"
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setCreateModalOpen(true)}
          >
            Reserve Stock
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Reservation #</th>
                  <th className="px-4 py-3 text-left">Product / Variant</th>
                  <th className="px-4 py-3 text-left">Location</th>
                  <th className="px-4 py-3 text-right">Locked Qty</th>
                  <th className="px-4 py-3 text-left">Expires At</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Hold Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((item) => {
                  const isActive = item.status === STOCK_RESERVATION_STATUSES.ACTIVE;
                  return (
                    <tr key={item.id} className="hover:bg-base-200/35 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={STOCK_CODE_BADGE_CLASS}>{item.reservation_number}</span>
                        <div className="text-[11px] text-base-content/55 mt-1">
                          {item.reference_type || "manual"}
                          {item.reference_id ? ` #${item.reference_id}` : ""}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            setStockCardVariant({
                              variant_id: item.variant_id,
                              product_name: item.product_name,
                              variant_name: item.variant_name,
                              variant_code: item.variant_code,
                              stock_location_id: item.stock_location_id,
                            })
                          }
                          className="text-left group cursor-pointer"
                        >
                          <div className="font-bold text-base-content group-hover:text-indigo-600 flex items-center gap-1.5">
                            <span>{item.product_name || "Product"}</span>
                            <History className="w-3 h-3 opacity-0 group-hover:opacity-100" />
                          </div>
                          <div className="text-xs text-base-content/60">
                            {item.variant_name || `Variant #${item.variant_id}`}
                            {item.variant_code ? ` • ${item.variant_code}` : ""}
                          </div>
                        </button>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-semibold text-base-content text-xs">
                          {item.location_name || `Loc #${item.stock_location_id}`}
                        </div>
                        <div className="text-[11px] text-base-content/55">
                          {item.location_code || "—"}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right font-extrabold text-amber-600 tabular-nums">
                        {formatQty(item.quantity)}
                      </td>

                      <td className="px-4 py-3 text-xs text-base-content/70 whitespace-nowrap">
                        {item.expires_at ? formatDateTime(item.expires_at) : "No expiry"}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <StockStatusBadge status={item.status} />
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {isActive ? (
                            <>
                              <div
                                className="tooltip tooltip-left tooltip-primary"
                                data-tip="Convert Hold to Sale"
                              >
                                <button
                                  type="button"
                                  onClick={() => setConvertTarget(item)}
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                  aria-label="Convert Hold to Sale"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Convert
                                </button>
                              </div>
                              <div
                                className="tooltip tooltip-left"
                                data-tip="Release Back to Available"
                              >
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "release", res: item })}
                                  className="p-2 rounded-xl hover:bg-sky-500/10 text-sky-600 cursor-pointer transition-colors"
                                  aria-label="Release Back to Available"
                                >
                                  <Unlock className="w-4 h-4" />
                                </button>
                              </div>
                              <div className="tooltip tooltip-left" data-tip="Mark Expired">
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "expire", res: item })}
                                  className="p-2 rounded-xl hover:bg-amber-500/10 text-amber-600 cursor-pointer transition-colors"
                                  aria-label="Mark Expired"
                                >
                                  <Clock className="w-4 h-4" />
                                </button>
                              </div>
                              <div
                                className="tooltip tooltip-left tooltip-error"
                                data-tip="Cancel Reservation"
                              >
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "cancel", res: item })}
                                  className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500 cursor-pointer transition-colors"
                                  aria-label="Cancel Reservation"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </div>
                            </>
                          ) : (
                            <span className="text-xs text-base-content/40 italic">Settled</span>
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

      <StockReservationModal
        isOpen={createModalOpen}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createReservation.isPending}
        onClose={() => setCreateModalOpen(false)}
        onSubmit={handleSaveReservation}
      />

      <ReservationConvertModal
        reservation={convertTarget}
        saving={convertReservation.isPending}
        onClose={() => setConvertTarget(null)}
        onConfirm={handleConvertSubmit}
      />

      <StockConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        highlightCode={confirmAction?.res?.reservation_number}
        confirmLabel={confirmCopy.confirmLabel}
        tone={confirmCopy.tone}
        loading={confirmBusy}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />

      <VariantStockCardModal
        isOpen={Boolean(stockCardVariant)}
        variant={stockCardVariant}
        onClose={() => setStockCardVariant(null)}
      />
    </div>
  );
}
