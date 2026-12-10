import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  History,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Minus,
  RefreshCw,
  Building,
  MapPin,
  Store,
  ArrowUpDown,
  Boxes,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import { useAllStockLocations } from "../hooks/useStockLocations.js";
import { useStockMovements, useCreateStockMovement } from "../hooks/useStockMovements.js";
import StockSearchBar from "../components/StockSearchBar.jsx";
import { MovementTypeBadge } from "../components/StockStatusBadge.jsx";
import StockMovementModal from "../components/StockMovementModal.jsx";
import VariantStockCardModal from "../components/VariantStockCardModal.jsx";
import {
  STOCK_MOVEMENT_TYPES,
  STOCK_MOVEMENT_LABELS,
  STOCK_CODE_BADGE_CLASS,
  extractList,
  extractMeta,
  extractStockError,
  formatCurrency,
  formatDateTime,
  formatQty,
} from "../utils/stockHelper.js";
import { ROUTES } from "../../../constants/routes.js";

const INWARD_DEFAULT = STOCK_MOVEMENT_TYPES.OPENING_STOCK;
const OUTWARD_DEFAULT = STOCK_MOVEMENT_TYPES.ADJUSTMENT_OUT;

const DIRECTION_HEADER = {
  all: {
    title: "Stock Movement Ledger",
    subtitle: "Immutable audit trail of every stock receipt, sale dispatch, transfer, adjustment & opening balance",
    icon: History,
    accent: "indigo",
  },
  in: {
    title: "Stock Inward & Opening Entries",
    subtitle: "Record opening stock, manual receipts and inspect inbound GRN & return movements",
    icon: ArrowDownLeft,
    accent: "emerald",
  },
  out: {
    title: "Stock Outward & Dispatches",
    subtitle: "Record manual outward deductions and trace sales, returns & transfer dispatches",
    icon: ArrowUpRight,
    accent: "rose",
  },
};

export default function StockMovementsPage({ initialDirection = "all" }) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const headerCfg = DIRECTION_HEADER[initialDirection] || DIRECTION_HEADER.all;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [companyFilter, setCompanyFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [movementTypeFilter, setMovementTypeFilter] = useState(
    initialDirection === "in"
      ? STOCK_MOVEMENT_TYPES.OPENING_STOCK
      : initialDirection === "out"
      ? STOCK_MOVEMENT_TYPES.SALE
      : ""
  );
  const [sourceTypeFilter, setSourceTypeFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("movement_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [movementModal, setMovementModal] = useState({ open: false, direction: "in" });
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

  const { data: branchResp } = useBranchesByCompany(activeCompanyScope || userCompanyId || "", {
    enabled: Boolean(activeCompanyScope || userCompanyId),
  });
  const branches = useMemo(() => extractList(branchResp, ["branches"]), [branchResp]);
  const branchOptions = useMemo(
    () => [
      { value: "", label: "All Branches" },
      ...branches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.name || `Branch #${b.id}`,
      })),
    ],
    [branches]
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
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(locationFilter ? { stock_location_id: Number(locationFilter) } : {}),
      ...(movementTypeFilter ? { movement_type: movementTypeFilter } : {}),
      ...(sourceTypeFilter ? { source_type: sourceTypeFilter } : {}),
      ...(fromDate ? { from_date: `${fromDate}T00:00:00.000Z` } : {}),
      ...(toDate ? { to_date: `${toDate}T23:59:59.999Z` } : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [
      page,
      limit,
      search,
      activeCompanyScope,
      branchFilter,
      locationFilter,
      movementTypeFilter,
      sourceTypeFilter,
      fromDate,
      toDate,
      sortBy,
      sortOrder,
    ]
  );

  const { data: listResp, isFetching, refetch } = useStockMovements(queryParams);
  const rows = useMemo(() => extractList(listResp), [listResp]);
  const meta = extractMeta(listResp, page, limit, rows.length);

  const pageStats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const r of rows) {
      totalIn += Number(r.quantity_in || 0);
      totalOut += Number(r.quantity_out || 0);
    }
    return { totalIn, totalOut };
  }, [rows]);

  const createMovement = useCreateStockMovement();

  const handleSaveMovement = async (payload, done) => {
    try {
      const res = await createMovement.mutateAsync(payload);
      toast.success(res?.message || "Stock movement posted");
      setMovementModal({ open: false, direction: "in" });
      done?.();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to record movement"));
    }
  };

  const hasFilters = Boolean(
    search || companyFilter || branchFilter || locationFilter || movementTypeFilter || sourceTypeFilter || fromDate || toDate
  );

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
            {initialDirection !== "in" && (
              <Button
                variant="outline"
                size="sm"
                icon={Minus}
                onClick={() => setMovementModal({ open: true, direction: "out" })}
              >
                Stock Out (-)
              </Button>
            )}
            <Button
              variant="clip-six"
              size="sm"
              icon={initialDirection === "out" ? Minus : Plus}
              onClick={() =>
                setMovementModal({
                  open: true,
                  direction: initialDirection === "out" ? "out" : "in",
                })
              }
            >
              {initialDirection === "out" ? "Record Stock Out" : "Record Stock In"}
            </Button>
          </div>
        }
      />

      {/* Quick Movement Type Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { value: "", label: "All Movements" },
          { value: STOCK_MOVEMENT_TYPES.OPENING_STOCK, label: "Opening Stock (+)" },
          { value: STOCK_MOVEMENT_TYPES.PURCHASE_RECEIPT, label: "Purchase GRN (+)" },
          { value: STOCK_MOVEMENT_TYPES.SALE, label: "Sales Dispatch (-)" },
          { value: STOCK_MOVEMENT_TYPES.TRANSFER_IN, label: "Transfer In (+)" },
          { value: STOCK_MOVEMENT_TYPES.TRANSFER_OUT, label: "Transfer Out (-)" },
          { value: STOCK_MOVEMENT_TYPES.ADJUSTMENT_IN, label: "Adjustment In (+)" },
          { value: STOCK_MOVEMENT_TYPES.ADJUSTMENT_OUT, label: "Adjustment Out (-)" },
        ].map((chip) => (
          <button
            key={chip.value || "all"}
            type="button"
            onClick={() => {
              setMovementTypeFilter(chip.value);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
              movementTypeFilter === chip.value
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
            Ledger Entries
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{meta.total}</div>
          <span className="text-xs text-base-content/50">Showing {rows.length} on this page</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Page Inward Qty
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            +{formatQty(pageStats.totalIn)}
          </div>
          <span className="text-xs text-base-content/50">Sum of credits on current page</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Page Outward Qty
          </span>
          <div className="text-2xl font-black text-rose-600 mt-1 tabular-nums">
            -{formatQty(pageStats.totalOut)}
          </div>
          <span className="text-xs text-base-content/50">Sum of deductions on current page</span>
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
            placeholder="Search by movement number, product, variant, SKU or remarks... (Press /)"
            className="w-full lg:max-w-xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200">
          <MasterFilterDropdown
            label="Movement Type"
            value={movementTypeFilter}
            onChange={(val) => {
              setMovementTypeFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Movement Types" },
              ...Object.values(STOCK_MOVEMENT_TYPES).map((t) => ({
                value: t,
                label: STOCK_MOVEMENT_LABELS[t] || t,
              })),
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

          {branchOptions.length > 1 && (
            <MasterFilterDropdown
              label="Branch"
              icon={Store}
              value={branchFilter}
              onChange={(val) => {
                setBranchFilter(val);
                setPage(1);
              }}
              options={branchOptions}
            />
          )}

          <MasterFilterDropdown
            label="Source"
            value={sourceTypeFilter}
            onChange={(val) => {
              setSourceTypeFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Sources" },
              { value: "manual", label: "Manual Entry" },
              { value: "grn", label: "Purchase GRN" },
              { value: "purchase_return", label: "Purchase Return" },
              { value: "transfer", label: "Stock Transfer" },
              { value: "adjustment", label: "Stock Adjustment" },
              { value: "count", label: "Physical Count" },
              { value: "reservation", label: "Reservation Convert" },
            ]}
          />

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setBranchFilter("");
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
            placeholder="Movement Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "movement_date")}
            options={[
              { value: "movement_date", label: "Movement Date" },
              { value: "movement_number", label: "Movement No" },
              { value: "quantity_in", label: "Qty In" },
              { value: "quantity_out", label: "Qty Out" },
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
                setBranchFilter("");
                setLocationFilter("");
                setMovementTypeFilter("");
                setSourceTypeFilter("");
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

      {/* Ledger Table */}
      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <History className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No stock movements found</h4>
          <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
            Try clearing active filters or post a manual Opening Stock / Stock Out adjustment.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Movement # / Date</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Product / Variant</th>
                  <th className="px-4 py-3 text-left">Location</th>
                  <th className="px-4 py-3 text-right">In (+)</th>
                  <th className="px-4 py-3 text-right">Out (-)</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  <th className="px-4 py-3 text-right">Cost</th>
                  <th className="px-4 py-3 text-left">Source / Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((m) => (
                  <tr key={m.id} className="hover:bg-base-200/35 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={STOCK_CODE_BADGE_CLASS}>{m.movement_number}</span>
                      <div className="text-[11px] text-base-content/55 mt-1">
                        {formatDateTime(m.movement_date)}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <MovementTypeBadge movementType={m.movement_type} />
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className="tooltip tooltip-right tooltip-primary"
                        data-tip="View Full Stock Card"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setStockCardVariant({
                              variant_id: m.variant_id,
                              product_name: m.product_name,
                              variant_name: m.variant_name,
                              variant_code: m.variant_code,
                              stock_location_id: m.stock_location_id,
                            })
                          }
                          className="text-left group cursor-pointer"
                          aria-label="View Full Stock Card"
                        >
                          <div className="font-bold text-base-content group-hover:text-indigo-600 transition-colors">
                            {m.product_name || "Product"}
                          </div>
                          <div className="text-xs text-base-content/60">
                            {m.variant_name || `Variant #${m.variant_id}`}
                            {m.variant_code ? ` • ${m.variant_code}` : ""}
                          </div>
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-base-content text-xs">
                        {m.location_name || "—"}
                      </div>
                      <div className="text-[11px] text-base-content/55">
                        {m.branch_name || m.location_code || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {Number(m.quantity_in) > 0 ? `+${formatQty(m.quantity_in)}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                      {Number(m.quantity_out) > 0 ? `-${formatQty(m.quantity_out)}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-base-content tabular-nums">
                      {formatQty(m.balance_after)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums">
                      {formatCurrency(m.unit_cost)}
                    </td>
                    <td className="px-4 py-3 text-xs text-base-content/70 max-w-[220px]">
                      {m.source_type && (
                        <span className="inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-base-200 text-base-content/70 mr-1.5">
                          {m.source_type}
                          {m.source_id ? ` #${m.source_id}` : ""}
                        </span>
                      )}
                      <span className="truncate block">{m.remarks || "—"}</span>
                    </td>
                  </tr>
                ))}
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

      <StockMovementModal
        isOpen={movementModal.open}
        direction={movementModal.direction}
        prefill={{
          movement_type: movementModal.direction === "out" ? OUTWARD_DEFAULT : INWARD_DEFAULT,
        }}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createMovement.isPending}
        onClose={() => setMovementModal({ open: false, direction: "in" })}
        onSubmit={handleSaveMovement}
      />

      <VariantStockCardModal
        isOpen={Boolean(stockCardVariant)}
        variant={stockCardVariant}
        onClose={() => setStockCardVariant(null)}
      />
    </div>
  );
}
