import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Boxes,
  Plus,
  RefreshCw,
  Building,
  MapPin,
  ArrowUpDown,
  LayoutGrid,
  Table as TableIcon,
  History,
  AlertTriangle,
  PackageX,
  IndianRupee,
  ArrowRightLeft,
  SlidersHorizontal,
  ClipboardCheck,
  ShieldCheck,
  Store,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import { useAllStockLocations } from "../hooks/useStockLocations.js";
import {
  useStockBalances,
  useStockBalanceSummary,
  useLowStockBalances,
} from "../hooks/useStockBalances.js";
import { useCreateStockMovement } from "../hooks/useStockMovements.js";
import StockSearchBar from "../components/StockSearchBar.jsx";
import { LocationTypeBadge } from "../components/StockStatusBadge.jsx";
import StockMovementModal from "../components/StockMovementModal.jsx";
import VariantStockCardModal from "../components/VariantStockCardModal.jsx";
import {
  STOCK_MOVEMENT_TYPES,
  STOCK_CODE_BADGE_CLASS,
  extractEntity,
  extractList,
  extractMeta,
  extractStockError,
  formatCompactCurrency,
  formatCurrency,
  formatQty,
  formatDateTime,
} from "../utils/stockHelper.js";
import { ROUTES } from "../../../constants/routes.js";

const MODE_META = {
  overview: {
    title: "Inventory & Stock Balances",
    subtitle: "Real-time SKU on-hand, reserved locks, available qty & stock valuation across locations",
    icon: Boxes,
    accent: "indigo",
  },
  branches: {
    title: "Branch-Wise Stock Distribution",
    subtitle: "Inspect live stock availability segmented by showroom & warehouse branches",
    icon: Store,
    accent: "sky",
  },
  low: {
    title: "Low Stock Reorder Alerts",
    subtitle: "Monitor variants approaching minimum stock threshold and trigger replenishment",
    icon: AlertTriangle,
    accent: "amber",
  },
  out_of_stock: {
    title: "Out of Stock Items",
    subtitle: "SKUs with zero or depleted available inventory needing immediate purchase or opening stock",
    icon: PackageX,
    accent: "rose",
  },
  valuation: {
    title: "Inventory Valuation Ledger",
    subtitle: "Weighted average unit cost and total asset value per SKU and warehouse bin",
    icon: IndianRupee,
    accent: "emerald",
  },
};

export default function StockOverviewPage({ mode = "overview" }) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const metaCfg = MODE_META[mode] || MODE_META.overview;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [companyFilter, setCompanyFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [onlyInStock, setOnlyInStock] = useState(mode === "valuation" ? "true" : "");
  const [threshold, setThreshold] = useState("5");
  const [sortBy, setSortBy] = useState(mode === "valuation" ? "average_cost" : "product_name");
  const [sortOrder, setSortOrder] = useState(mode === "valuation" ? "desc" : "asc");
  const [viewMode, setViewMode] = useState("table");

  const [movementModal, setMovementModal] = useState({
    open: false,
    direction: "in",
    prefill: null,
  });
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
      { value: "", label: "All Stock Locations" },
      ...locations.map((l) => ({
        value: String(l.id),
        label: `${l.location_name}${l.location_code ? ` (${l.location_code})` : ""}`,
      })),
    ],
    [locations]
  );

  const balanceParams = useMemo(
    () => ({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(locationFilter ? { stock_location_id: Number(locationFilter) } : {}),
      ...(mode === "out_of_stock"
        ? { max_available: 0 }
        : onlyInStock === "true"
        ? { only_in_stock: true }
        : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [page, limit, search, activeCompanyScope, branchFilter, locationFilter, mode, onlyInStock, sortBy, sortOrder]
  );

  const lowStockParams = useMemo(
    () => ({
      page,
      limit,
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(locationFilter ? { stock_location_id: Number(locationFilter) } : {}),
      threshold: Math.max(0, Number(threshold) || 0),
    }),
    [page, limit, activeCompanyScope, branchFilter, locationFilter, threshold]
  );

  const isLowMode = mode === "low";
  const balancesQuery = useStockBalances(balanceParams, { enabled: !isLowMode });
  const lowQuery = useLowStockBalances(lowStockParams, { enabled: isLowMode });
  const { data: summaryResp, refetch: refetchSummary } = useStockBalanceSummary({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
    ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
    ...(locationFilter ? { stock_location_id: Number(locationFilter) } : {}),
  });

  const activeQuery = isLowMode ? lowQuery : balancesQuery;
  const { data: listResp, isFetching, refetch } = activeQuery;

  const rawRows = useMemo(
    () => extractList(listResp, ["balances", "low_stock"]),
    [listResp]
  );

  // Low stock endpoint doesn't accept search param cleanly on backend, so apply light client filter when search is entered in low mode
  const rows = useMemo(() => {
    if (!isLowMode || !search.trim()) return rawRows;
    const q = search.trim().toLowerCase();
    return rawRows.filter((r) =>
      [r.product_name, r.product_code, r.variant_name, r.variant_code, r.sku, r.location_name]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q))
    );
  }, [rawRows, isLowMode, search]);

  const meta = extractMeta(listResp, page, limit, rows.length);
  const summary = extractEntity(summaryResp) || {};

  const createMovement = useCreateStockMovement();

  const handleSaveMovement = async (payload, done) => {
    try {
      const res = await createMovement.mutateAsync(payload);
      toast.success(res?.message || "Stock movement posted successfully");
      setMovementModal({ open: false, direction: "in", prefill: null });
      done?.();
      refetchSummary();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to post stock movement"));
    }
  };

  const hasFilters = Boolean(search || companyFilter || branchFilter || locationFilter || (mode === "overview" && onlyInStock));

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title={metaCfg.title}
        subtitle={metaCfg.subtitle}
        icon={metaCfg.icon}
        accent={metaCfg.accent}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => {
                refetch();
                refetchSummary();
              }}
            />
            <Button
              variant="outline"
              size="sm"
              icon={MapPin}
              onClick={() => navigate(ROUTES.STOCK_LOCATIONS)}
            >
              Locations
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={ArrowRightLeft}
              onClick={() => navigate(ROUTES.STOCK_TRANSFER)}
            >
              Transfers
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={ClipboardCheck}
              onClick={() => navigate(ROUTES.STOCK_COUNTS)}
            >
              Audits
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() =>
                setMovementModal({
                  open: true,
                  direction: "in",
                  prefill: { movement_type: STOCK_MOVEMENT_TYPES.OPENING_STOCK },
                })
              }
            >
              Stock In
            </Button>
          </div>
        }
      />

      {/* Quick Navigation Sub-strip */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { label: "All Stock", path: ROUTES.STOCK, key: "overview", icon: Boxes },
          { label: "By Branch", path: ROUTES.STOCK_BRANCHES, key: "branches", icon: Store },
          { label: "Low Stock Alerts", path: ROUTES.STOCK_LOW, key: "low", icon: AlertTriangle },
          { label: "Out of Stock", path: ROUTES.STOCK_OUT_OF_STOCK, key: "out_of_stock", icon: PackageX },
          { label: "Stock Valuation", path: ROUTES.STOCK_VALUATION, key: "valuation", icon: IndianRupee },
          { label: "Movement Ledger", path: ROUTES.STOCK_MOVEMENTS, key: "ledger", icon: History },
          { label: "Adjustments", path: ROUTES.STOCK_ADJUSTMENT, key: "adj", icon: SlidersHorizontal },
          { label: "Reservations", path: ROUTES.STOCK_RESERVATIONS, key: "res", icon: ShieldCheck },
        ].map((item) => {
          const active = item.key === mode;
          const IconComp = item.icon;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? "bg-primary text-primary-content border-primary shadow-sm"
                  : "bg-base-100 text-base-content/75 border-base-300 hover:border-indigo-400/60"
              }`}
            >
              <IconComp className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Balance Records
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">
            {summary.total_balance_rows ?? 0}
          </div>
          <span className="text-xs text-base-content/50">
            {summary.in_stock_rows ?? 0} in stock • {summary.out_of_stock_rows ?? 0} zero
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total On-Hand Qty
          </span>
          <div className="text-2xl font-black text-indigo-600 mt-1 tabular-nums">
            {formatQty(summary.total_quantity_on_hand ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">
            {formatQty(summary.total_quantity_reserved ?? 0)} locked in reservations
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Available To Sell
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {formatQty(summary.total_available_quantity ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">Net free quantity across bins</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Stock Valuation
          </span>
          <div className="text-2xl font-black text-primary mt-1 tabular-nums">
            {formatCompactCurrency(summary.total_valuation ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">Weighted avg cost basis</span>
        </div>
      </div>

      {/* Branch Pills Bar in branch mode */}
      {mode === "branches" && branches.length > 0 && (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 mb-2.5">
            Quick Branch Switch
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setBranchFilter("");
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                !branchFilter
                  ? "bg-sky-600 text-white border-sky-600 shadow-sm"
                  : "bg-base-200/50 text-base-content/75 border-base-300 hover:border-sky-400"
              }`}
            >
              All Branches
            </button>
            {branches.map((b) => {
              const active = String(branchFilter) === String(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setBranchFilter(String(b.id));
                    setPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? "bg-sky-600 text-white border-sky-600 shadow-sm"
                      : "bg-base-200/50 text-base-content/75 border-base-300 hover:border-sky-400"
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>{b.branch_name || b.name}</span>
                  {b.branch_code && <span className="opacity-70 font-mono">({b.branch_code})</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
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
            placeholder="Search by product name, variant, SKU or location... (Press /)"
            className="w-full lg:max-w-xl"
          />

          <div className="flex items-center gap-2">
            {isLowMode && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-amber-500/10 border border-amber-500/25">
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                  Min Qty &le;
                </span>
                <input
                  type="number"
                  min="0"
                  value={threshold}
                  onChange={(e) => {
                    setThreshold(e.target.value);
                    setPage(1);
                  }}
                  className="w-16 h-7 px-2 rounded-lg bg-base-100 border border-base-300 text-xs font-bold text-center tabular-nums"
                />
              </div>
            )}

            <div className="join rounded-2xl border border-base-300 bg-base-200/50 p-1">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "table" ? "bg-primary text-primary-content shadow-sm" : "text-base-content/65"
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" /> Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "cards" ? "bg-primary text-primary-content shadow-sm" : "text-base-content/65"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Cards
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200">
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

          {mode === "overview" && (
            <MasterFilterDropdown
              label="Availability"
              value={onlyInStock}
              onChange={(val) => {
                setOnlyInStock(val);
                setPage(1);
              }}
              options={[
                { value: "", label: "All SKUs" },
                { value: "true", label: "Only In-Stock (> 0)" },
              ]}
            />
          )}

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

          {!isLowMode && (
            <>
              <MasterFilterDropdown
                label="Sort"
                icon={ArrowUpDown}
                value={sortBy}
                onChange={(val) => setSortBy(val || "product_name")}
                options={[
                  { value: "product_name", label: "Product Name" },
                  { value: "quantity_on_hand", label: "On-Hand Qty" },
                  { value: "available_quantity", label: "Available Qty" },
                  { value: "quantity_reserved", label: "Reserved Qty" },
                  { value: "average_cost", label: "Unit Cost" },
                  { value: "updated_at", label: "Updated Time" },
                ]}
              />

              <button
                type="button"
                onClick={() => setSortOrder((p) => (p === "asc" ? "desc" : "asc"))}
                className="px-3 py-1.5 rounded-xl border border-base-300 bg-base-100 text-xs font-bold hover:bg-base-200 cursor-pointer"
              >
                {sortOrder === "asc" ? "↑ ASC" : "↓ DESC"}
              </button>
            </>
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCompanyFilter("");
                setBranchFilter("");
                setLocationFilter("");
                if (mode === "overview") setOnlyInStock("");
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Data Table / Cards View */}
      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Boxes className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No stock balance records found</h4>
          <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
            {mode === "low"
              ? `Great! No variants are currently at or below ${threshold} available units.`
              : mode === "out_of_stock"
              ? "All tracked SKUs have positive available stock."
              : "Seed stock locations and record Opening Stock or receive a Purchase GRN to track balances here."}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.STOCK_LOCATIONS)}>
              Setup Stock Locations
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() =>
                setMovementModal({
                  open: true,
                  direction: "in",
                  prefill: { movement_type: STOCK_MOVEMENT_TYPES.OPENING_STOCK },
                })
              }
            >
              Record Opening Stock
            </Button>
          </div>
        </div>
      ) : viewMode === "table" ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Product / SKU</th>
                  <th className="px-4 py-3 text-left">Location / Branch</th>
                  <th className="px-4 py-3 text-right">On Hand</th>
                  <th className="px-4 py-3 text-right">Reserved</th>
                  <th className="px-4 py-3 text-right">Available</th>
                  <th className="px-4 py-3 text-right">Avg Cost</th>
                  <th className="px-4 py-3 text-right">Stock Value</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((row) => {
                  const avail = Number(row.available_quantity ?? 0);
                  const rowKey = row.id || `${row.stock_location_id}-${row.variant_id}`;
                  return (
                    <tr key={rowKey} className="hover:bg-base-200/35 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-base-content">{row.product_name || "Product"}</div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-xs text-base-content/70">
                            {row.variant_name || `Variant #${row.variant_id}`}
                          </span>
                          {(row.sku || row.variant_code) && (
                            <span className={STOCK_CODE_BADGE_CLASS}>
                              {row.sku || row.variant_code}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-base-content">
                            {row.location_name || `Location #${row.stock_location_id}`}
                          </span>
                          <LocationTypeBadge type={row.location_type} />
                        </div>
                        <div className="text-xs text-base-content/55 mt-0.5">
                          {row.branch_name || row.branch_code || "Main Branch"}
                          {row.location_code ? ` • ${row.location_code}` : ""}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {formatQty(row.quantity_on_hand)}
                      </td>

                      <td className="px-4 py-3 text-right font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                        {Number(row.quantity_reserved) > 0 ? formatQty(row.quantity_reserved) : "0"}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold tabular-nums ${
                            avail <= 0
                              ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20"
                              : avail <= Number(threshold || 5)
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                              : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
                          }`}
                        >
                          {formatQty(avail)}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums text-base-content/80">
                        {formatCurrency(row.average_cost)}
                      </td>

                      <td className="px-4 py-3 text-right font-extrabold tabular-nums text-primary">
                        {formatCurrency(row.stock_value)}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="tooltip tooltip-left" data-tip="Open Variant Stock Card">
                            <button
                              type="button"
                              onClick={() =>
                                setStockCardVariant({
                                  variant_id: row.variant_id,
                                  product_name: row.product_name,
                                  variant_name: row.variant_name,
                                  variant_code: row.variant_code || row.sku,
                                  sku: row.sku,
                                  stock_location_id: row.stock_location_id,
                                })
                              }
                              className="px-2.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                              aria-label="Open Variant Stock Card"
                            >
                              <History className="w-3.5 h-3.5" />
                              Card
                            </button>
                          </div>

                          <div
                            className="tooltip tooltip-left tooltip-primary"
                            data-tip="Add Stock In at this location"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setMovementModal({
                                  open: true,
                                  direction: "in",
                                  prefill: {
                                    movement_type: STOCK_MOVEMENT_TYPES.OPENING_STOCK,
                                    stock_location_id: row.stock_location_id,
                                    branch_id: row.branch_id,
                                    company_id: row.company_id,
                                    product_id: row.product_id,
                                    variant_id: row.variant_id,
                                    unit_cost: row.average_cost,
                                  },
                                })
                              }
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 text-xs font-bold cursor-pointer transition-colors"
                              aria-label="Add Stock In at this location"
                            >
                              + In
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((row) => {
            const avail = Number(row.available_quantity ?? 0);
            const rowKey = row.id || `${row.stock_location_id}-${row.variant_id}`;
            return (
              <div
                key={rowKey}
                className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className={STOCK_CODE_BADGE_CLASS}>
                      {row.sku || row.variant_code || `#${row.variant_id}`}
                    </span>
                    <LocationTypeBadge type={row.location_type} />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base text-base-content leading-tight">
                      {row.product_name || "Product"}
                    </h4>
                    <p className="text-xs text-base-content/65 mt-0.5">
                      {row.variant_name || `Variant #${row.variant_id}`}
                    </p>
                  </div>
                  <div className="text-xs text-base-content/60 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="font-semibold text-base-content">{row.location_name}</span>
                    {row.branch_name && <span>• {row.branch_name}</span>}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 text-center">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-base-content/50 block">On Hand</span>
                    <span className="text-sm font-black tabular-nums">{formatQty(row.quantity_on_hand)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-base-content/50 block">Reserved</span>
                    <span className="text-sm font-bold text-amber-600 tabular-nums">
                      {formatQty(row.quantity_reserved)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-base-content/50 block">Available</span>
                    <span
                      className={`text-sm font-black tabular-nums ${
                        avail <= 0 ? "text-rose-600" : "text-emerald-600"
                      }`}
                    >
                      {formatQty(avail)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-base-200">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-base-content/50 block">
                      Valuation ({formatCurrency(row.average_cost)}/unit)
                    </span>
                    <span className="text-sm font-extrabold text-primary tabular-nums">
                      {formatCurrency(row.stock_value)}
                    </span>
                    {row.updated_at && (
                      <span className="block text-[10px] text-base-content/45">
                        {formatDateTime(row.updated_at)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="xs"
                      variant="outline"
                      icon={History}
                      onClick={() =>
                        setStockCardVariant({
                          variant_id: row.variant_id,
                          product_name: row.product_name,
                          variant_name: row.variant_name,
                          sku: row.sku || row.variant_code,
                          stock_location_id: row.stock_location_id,
                        })
                      }
                    >
                      Card
                    </Button>
                    <Button
                      size="xs"
                      variant="clip-six"
                      onClick={() =>
                        setMovementModal({
                          open: true,
                          direction: "in",
                          prefill: {
                            movement_type: STOCK_MOVEMENT_TYPES.OPENING_STOCK,
                            stock_location_id: row.stock_location_id,
                            branch_id: row.branch_id,
                            company_id: row.company_id,
                            product_id: row.product_id,
                            variant_id: row.variant_id,
                            unit_cost: row.average_cost,
                          },
                        })
                      }
                    >
                      + In
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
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
        prefill={movementModal.prefill}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createMovement.isPending}
        onClose={() => setMovementModal({ open: false, direction: "in", prefill: null })}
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
