import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  MapPin,
  Plus,
  RefreshCw,
  Building,
  Sparkles,
  Star,
  Pencil,
  Trash2,
  Eye,
  ArrowUpDown,
  LayoutGrid,
  Table as TableIcon,
  Store,
  Warehouse,
  Boxes,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import {
  useStockLocations,
  useStockLocationStats,
  useSeedDefaultStockLocations,
  useCreateStockLocation,
  useUpdateStockLocation,
  useSetDefaultStockLocation,
  useUpdateStockLocationStatus,
  useDeleteStockLocation,
} from "../hooks/useStockLocations.js";
import { useStockBalancesByLocation } from "../hooks/useStockBalances.js";
import StockSearchBar from "../components/StockSearchBar.jsx";
import { LocationTypeBadge } from "../components/StockStatusBadge.jsx";
import StockLocationModal from "../components/StockLocationModal.jsx";
import StockConfirmActionModal from "../components/StockConfirmActionModal.jsx";
import {
  STOCK_LOCATION_TYPES,
  STOCK_LOCATION_TYPE_LABELS,
  STOCK_CODE_BADGE_CLASS,
  extractEntity,
  extractList,
  extractMeta,
  extractStockError,
  formatCurrency,
  formatQty,
} from "../utils/stockHelper.js";
import { ROUTES } from "../../../constants/routes.js";

function LocationBalancesDrawerModal({ location, onClose }) {
  const isOpen = Boolean(location);
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );
  const { data: balResp, isLoading } = useStockBalancesByLocation(location?.id, {
    enabled: Boolean(location?.id),
  });
  const balances = useMemo(() => extractList(balResp, ["balances", "stock_balances"]), [balResp]);

  if (!isRendered || !location) return null;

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
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center border border-indigo-500/20">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-extrabold text-base-content">{location.location_name}</h3>
                <span className={STOCK_CODE_BADGE_CLASS}>{location.location_code}</span>
                <LocationTypeBadge type={location.location_type} />
              </div>
              <p className="text-xs text-base-content/60">
                Live inventory quantities currently stored in this location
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

        <div className="overflow-y-auto flex-1 p-6">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-base-content/60">Loading location stock...</div>
          ) : balances.length === 0 ? (
            <div className="py-12 text-center text-sm text-base-content/60 border border-dashed border-base-300 rounded-2xl">
              No stock balance rows recorded at this location yet.
            </div>
          ) : (
            <div className="rounded-2xl border border-base-300 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase text-base-content/60">
                  <tr>
                    <th className="px-4 py-3 text-left">Product / Variant</th>
                    <th className="px-4 py-3 text-right">On Hand</th>
                    <th className="px-4 py-3 text-right">Reserved</th>
                    <th className="px-4 py-3 text-right">Available</th>
                    <th className="px-4 py-3 text-right">Avg Cost</th>
                    <th className="px-4 py-3 text-right">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {balances.map((b) => (
                    <tr key={b.id || b.variant_id} className="hover:bg-base-200/30">
                      <td className="px-4 py-3">
                        <div className="font-bold text-base-content">{b.product_name}</div>
                        <div className="text-xs text-base-content/60">
                          {b.variant_name} {b.sku ? `• ${b.sku}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {formatQty(b.quantity_on_hand)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-amber-600 tabular-nums">
                        {formatQty(b.quantity_reserved)}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-emerald-600 tabular-nums">
                        {formatQty(b.available_quantity)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs tabular-nums">
                        {formatCurrency(b.average_cost)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-primary tabular-nums">
                        {formatCurrency(b.stock_value)}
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

export default function StockLocationsPage() {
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
  const [branchFilter, setBranchFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("location_name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [viewMode, setViewMode] = useState("table");

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [inspectLoc, setInspectLoc] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'delete' | 'seed', loc? }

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

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(typeFilter ? { location_type: typeFilter } : {}),
      ...(statusFilter === "active"
        ? { is_active: true }
        : statusFilter === "inactive"
        ? { is_active: false }
        : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [page, limit, search, activeCompanyScope, branchFilter, typeFilter, statusFilter, sortBy, sortOrder]
  );

  const { data: listResp, isFetching, refetch } = useStockLocations(queryParams);
  const { data: statsResp, refetch: refetchStats } = useStockLocationStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });

  const rows = useMemo(() => extractList(listResp), [listResp]);
  const meta = extractMeta(listResp, page, limit, rows.length);
  const stats = extractEntity(statsResp) || {};

  const seedDefaults = useSeedDefaultStockLocations();
  const createLocation = useCreateStockLocation();
  const updateLocation = useUpdateStockLocation();
  const setDefaultLoc = useSetDefaultStockLocation();
  const updateStatusLoc = useUpdateStockLocationStatus();
  const deleteLocation = useDeleteStockLocation();

  const handleSaveLocation = async (payload, done) => {
    try {
      if (formModal.data?.id) {
        const res = await updateLocation.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(res?.message || "Stock location updated");
      } else {
        const res = await createLocation.mutateAsync(payload);
        toast.success(res?.message || "Stock location created");
      }
      setFormModal({ open: false, data: null });
      done?.();
      refetchStats();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to save stock location"));
    }
  };

  const handleSetDefault = async (loc) => {
    try {
      const res = await setDefaultLoc.mutateAsync(loc.id);
      toast.success(res?.message || `${loc.location_name} is now the default location`);
      refetchStats();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to set default location"));
    }
  };

  const handleToggleStatus = async (loc) => {
    try {
      const res = await updateStatusLoc.mutateAsync({ id: loc.id, is_active: !loc.is_active });
      toast.success(res?.message || "Location status updated");
      refetchStats();
    } catch (err) {
      toast.error(extractStockError(err, "Failed to toggle location status"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.type === "seed") {
        const res = await seedDefaults.mutateAsync({
          ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
          ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
        });
        toast.success(res?.message || "Default locations (MAIN-SHOP, MAIN-WH, DAMAGED-BIN) ready");
      } else if (confirmAction.type === "delete" && confirmAction.loc) {
        const res = await deleteLocation.mutateAsync(confirmAction.loc.id);
        toast.success(res?.message || "Stock location removed");
      }
      setConfirmAction(null);
      refetchStats();
    } catch (err) {
      toast.error(extractStockError(err, "Action failed"));
    }
  };

  const hasFilters = Boolean(search || companyFilter || branchFilter || typeFilter || statusFilter);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Stock Locations & Storage Bins"
        subtitle="Manage showroom floors, godowns, warehouses, damaged bins & quarantine holds"
        icon={MapPin}
        accent="sky"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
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
              icon={Boxes}
              onClick={() => navigate(ROUTES.STOCK)}
            >
              Stock Overview
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Sparkles}
              onClick={() => setConfirmAction({ type: "seed" })}
            >
              Seed Default Bins
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              New Location
            </Button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Locations
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{stats.total_locations ?? 0}</div>
          <span className="text-xs text-base-content/50">
            {stats.active_locations ?? 0} active • {stats.inactive_locations ?? 0} inactive
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              Showroom / POS
            </span>
            <Store className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-indigo-600 mt-1 tabular-nums">
            {stats.shop_locations ?? 0}
          </div>
          <span className="text-xs text-base-content/50">Retail counter locations</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              Warehouses / Godowns
            </span>
            <Warehouse className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-black text-sky-600 mt-1 tabular-nums">
            {stats.warehouse_locations ?? 0}
          </div>
          <span className="text-xs text-base-content/50">Bulk storage facilities</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Damaged Bins
          </span>
          <div className="text-2xl font-black text-rose-600 mt-1 tabular-nums">
            {stats.damaged_locations ?? 0}
          </div>
          <span className="text-xs text-base-content/50">Defective & hold Segregation</span>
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
            placeholder="Search by location name, code, branch or address... (Press /)"
            className="w-full lg:max-w-xl"
          />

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

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200">
          <MasterFilterDropdown
            label="Location Type"
            value={typeFilter}
            onChange={(val) => {
              setTypeFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Types" },
              ...Object.values(STOCK_LOCATION_TYPES).map((t) => ({
                value: t,
                label: STOCK_LOCATION_TYPE_LABELS[t] || t,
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
              { value: "active", label: "Active Only" },
              { value: "inactive", label: "Inactive Only" },
            ]}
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

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setBranchFilter("");
                setPage(1);
              }}
              options={companyOptions}
            />
          )}

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "location_name")}
            options={[
              { value: "location_name", label: "Location Name" },
              { value: "location_code", label: "Code" },
              { value: "location_type", label: "Type" },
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
                setTypeFilter("");
                setStatusFilter("");
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Table / Cards */}
      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <MapPin className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No stock locations configured</h4>
          <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
            Seed your default Main Showroom, Main Warehouse & Damaged Bin in one click or create custom godowns.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={Sparkles}
              onClick={() => setConfirmAction({ type: "seed" })}
            >
              Seed Default Locations
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              Create Location
            </Button>
          </div>
        </div>
      ) : viewMode === "table" ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Location Name</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Branch</th>
                  <th className="px-4 py-3 text-left">Status / Default</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((loc) => (
                  <tr key={loc.id} className="hover:bg-base-200/35 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={STOCK_CODE_BADGE_CLASS}>{loc.location_code}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-base-content">{loc.location_name}</div>
                      {loc.address && (
                        <div className="text-xs text-base-content/55 truncate max-w-xs">{loc.address}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <LocationTypeBadge type={loc.location_type} />
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-base-content/80">
                      {loc.branch_name || loc.branch_code || "Company Default"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="tooltip tooltip-right" data-tip="Toggle Active / Inactive">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(loc)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                              loc.is_active
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
                                : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                            }`}
                            aria-label="Toggle Active / Inactive"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                loc.is_active ? "bg-emerald-500" : "bg-slate-400"
                              }`}
                            />
                            {loc.is_active ? "Active" : "Inactive"}
                          </button>
                        </div>

                        {loc.is_default ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                            <Star className="w-3 h-3 fill-current" /> Default
                          </span>
                        ) : (
                          loc.is_active && (
                            <button
                              type="button"
                              onClick={() => handleSetDefault(loc)}
                              className="text-[11px] font-semibold text-base-content/55 hover:text-amber-600 cursor-pointer"
                            >
                              Set Default
                            </button>
                          )
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <div className="tooltip tooltip-left" data-tip="View Stock in Location">
                          <button
                            type="button"
                            onClick={() => setInspectLoc(loc)}
                            className="p-2 rounded-xl hover:bg-indigo-500/10 text-indigo-600 cursor-pointer transition-colors"
                            aria-label="View Stock in Location"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-primary" data-tip="Edit Location">
                          <button
                            type="button"
                            onClick={() => setFormModal({ open: true, data: loc })}
                            className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer transition-colors"
                            aria-label="Edit Location"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </div>
                        {!loc.is_default && (
                          <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Location">
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "delete", loc })}
                              className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500 cursor-pointer transition-colors"
                              aria-label="Delete Location"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((loc) => (
            <div
              key={loc.id}
              className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={STOCK_CODE_BADGE_CLASS}>{loc.location_code}</span>
                  <LocationTypeBadge type={loc.location_type} />
                </div>
                <div className="flex items-center gap-2">
                  <h4 className="font-extrabold text-base text-base-content">{loc.location_name}</h4>
                  {loc.is_default && (
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-base-content/60">
                  Branch: <span className="font-semibold text-base-content">{loc.branch_name || "Default"}</span>
                </p>
                {loc.address && <p className="text-xs text-base-content/55 line-clamp-2">{loc.address}</p>}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-base-200">
                <button
                  type="button"
                  onClick={() => handleToggleStatus(loc)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                    loc.is_active
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {loc.is_active ? "Active" : "Inactive"}
                </button>
                <div className="flex items-center gap-1">
                  <Button size="xs" variant="outline" icon={Eye} onClick={() => setInspectLoc(loc)}>
                    Stock
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={Pencil}
                    onClick={() => setFormModal({ open: true, data: loc })}
                  />
                  {!loc.is_default && (
                    <Button
                      size="xs"
                      variant="ghost"
                      icon={Trash2}
                      onClick={() => setConfirmAction({ type: "delete", loc })}
                    />
                  )}
                </div>
              </div>
            </div>
          ))}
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

      <StockLocationModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createLocation.isPending || updateLocation.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSaveLocation}
      />

      <LocationBalancesDrawerModal
        location={inspectLoc}
        onClose={() => setInspectLoc(null)}
      />

      <StockConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === "seed"
            ? "Seed Default Stock Locations"
            : "Delete Stock Location"
        }
        description={
          confirmAction?.type === "seed"
            ? "Safely provision Main Showroom (MAIN-SHOP), Main Warehouse (MAIN-WH) and Damaged Bin (DAMAGED-BIN) without duplicating existing codes?"
            : `Delete stock location ${confirmAction?.loc?.location_name || ""}? Locations with existing ledger movements cannot be deleted.`
        }
        highlightCode={confirmAction?.loc?.location_code || "MAIN-SHOP • MAIN-WH • DAMAGED-BIN"}
        confirmLabel={confirmAction?.type === "seed" ? "Seed Locations Now" : "Delete Location"}
        tone={confirmAction?.type === "seed" ? "stock" : "danger"}
        loading={seedDefaults.isPending || deleteLocation.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
