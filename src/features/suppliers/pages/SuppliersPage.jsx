import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Truck,
  Plus,
  RefreshCw,
  CheckCircle2,
  Wallet,
  Building,
  ArrowUpDown,
  LayoutGrid,
  Table as TableIcon,
  Layers,
  Banknote,
  AlertCircle,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../common/components/tabs/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllSupplierGroups } from "../hooks/useSupplierGroups.js";
import {
  useSuppliers,
  useSupplierStats,
  useCreateSupplier,
  useUpdateSupplier,
  useUpdateSupplierStatus,
  useDeleteSupplier,
} from "../hooks/useSuppliers.js";
import SupplierSearchBar from "../components/SupplierSearchBar.jsx";
import SupplierFormModal from "../components/SupplierFormModal.jsx";
import SupplierStatusModal from "../components/SupplierStatusModal.jsx";
import SupplierDeleteModal from "../components/SupplierDeleteModal.jsx";
import SupplierPaymentModal from "../components/SupplierPaymentModal.jsx";
import SupplierTableView from "../components/SupplierTableView.jsx";
import SupplierCardsView from "../components/SupplierCardsView.jsx";
import {
  extractList,
  formatCompactCurrency,
  extractSupplierError,
  SUPPLIER_GST_LABELS,
} from "../utils/supplierHelper.js";
import { ROUTES } from "../../../constants/routes.js";

const RECENT_KEY = "pooja_suppliers_recent_searches";

export default function SuppliersPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [gstFilter, setGstFilter] = useState("");
  const [payableFilter, setPayableFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [sortBy, setSortBy] = useState("supplier_name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [payTarget, setPayTarget] = useState(null);

  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const pushRecentSearch = (q) => {
    const term = String(q || "").trim();
    if (!term) return;
    setRecentSearches((prev) => {
      const next = [term, ...prev.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 8);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore
    }
  };

  const removeRecentSearch = (term) => {
    setRecentSearches((prev) => {
      const next = prev.filter((x) => x !== term);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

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
        label: c.companyName || c.company_name || `Company #${c.id}`,
      })),
    ],
    [companies]
  );

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: groupsResp } = useAllSupplierGroups({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const groups = useMemo(() => extractList(groupsResp, ["supplier_groups"]), [groupsResp]);
  const groupOptions = useMemo(
    () => [
      { value: "", label: "All Groups" },
      ...groups.map((g) => ({ value: String(g.id), label: g.group_name, badge: g.group_code })),
    ],
    [groups]
  );

  const queryParams = useMemo(() => {
    const p = {
      page,
      limit,
      search: search.trim() || undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (activeCompanyScope) p.company_id = activeCompanyScope;
    if (statusFilter) p.status = statusFilter;
    if (typeFilter) p.supplier_type = typeFilter;
    if (groupFilter) p.supplier_group_id = Number(groupFilter);
    if (gstFilter) p.gst_registration_type = gstFilter;
    if (payableFilter === "due") p.has_outstanding = true;
    if (payableFilter === "settled") p.has_outstanding = false;
    return p;
  }, [
    page,
    limit,
    search,
    sortBy,
    sortOrder,
    activeCompanyScope,
    statusFilter,
    typeFilter,
    groupFilter,
    gstFilter,
    payableFilter,
  ]);

  const statsParams = useMemo(
    () => (activeCompanyScope ? { company_id: activeCompanyScope } : {}),
    [activeCompanyScope]
  );

  const { data: supResp, isLoading, isFetching, refetch } = useSuppliers(queryParams);
  const { data: statsResp } = useSupplierStats(statsParams);

  const createMut = useCreateSupplier();
  const updateMut = useUpdateSupplier();
  const statusMut = useUpdateSupplierStatus();
  const deleteMut = useDeleteSupplier();

  const suppliers = useMemo(() => extractList(supResp, ["suppliers"]), [supResp]);
  const meta = supResp?.meta || { page: 1, limit: 10, total: suppliers.length, totalPages: 1 };
  const stats = statsResp?.data || statsResp || {};

  const activeFiltersCount = [
    search.trim(),
    statusFilter,
    typeFilter,
    groupFilter,
    gstFilter,
    payableFilter,
    canSelectCompany ? companyFilter : "",
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setTypeFilter("");
    setGroupFilter("");
    setGstFilter("");
    setPayableFilter("");
    if (canSelectCompany) setCompanyFilter("");
    setPage(1);
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleSaveSupplier = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(`Supplier "${payload.display_name || payload.supplier_name}" updated.`);
      } else {
        const res = await createMut.mutateAsync(payload);
        const created = res?.data || res;
        toast.success(
          `Supplier "${created?.display_name || payload.supplier_name}" onboarded.`
        );
        pushRecentSearch(payload.supplier_name);
      }
      refetch();
      return true;
    } catch (err) {
      toast.error(extractSupplierError(err, "Failed to save supplier."));
      return false;
    }
  };

  const handleConfirmStatus = async (status) => {
    if (!statusTarget) return;
    try {
      await statusMut.mutateAsync({ id: statusTarget.id, status });
      toast.success(`Supplier status updated to ${status}.`);
      setStatusTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractSupplierError(err, "Failed to update supplier status."));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Supplier "${deleteTarget.display_name || deleteTarget.supplier_name}" deleted.`);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractSupplierError(err, "Cannot delete supplier."));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Mills & Weaver Suppliers"
        description="Manage textile mills, master weavers, brand distributors, bank accounts, KYC compliance, and real-time AP payables."
        actions={
          <div className="flex flex-wrap items-center md:justify-end lg:flex-nowrap gap-2 whitespace-nowrap">
            <div className="tooltip tooltip-bottom" data-tip="Refresh Suppliers">
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => refetch()}
                loading={isFetching && !isLoading}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={Layers}
              onClick={() => navigate(ROUTES.SUPPLIER_GROUPS)}
            >
              Groups
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Wallet}
              onClick={() => navigate(ROUTES.SUPPLIER_DUE)}
            >
              Payables Due
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Banknote}
              onClick={() => navigate(ROUTES.SUPPLIER_PAYMENTS)}
            >
              Payments
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => navigate(ROUTES.SUPPLIER_NEW)}
            >
              Add Supplier
            </Button>
          </div>
        }
      />

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Total Suppliers
            </span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content">
            {stats.total ?? meta.total ?? suppliers.length}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">
            {stats.business_count ?? 0} mills/B2B • {stats.individual_count ?? 0} weavers
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Active Vendors
            </span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {stats.active ?? 0}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Ready for PO & Inward</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Inactive / Hold
            </span>
            <div className="w-9 h-9 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content/85">
            {Number(stats.inactive || 0) + Number(stats.blocked || 0)}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">
            {stats.blocked ?? 0} blocked accounts
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Net Payable Due
            </span>
            <div className="w-9 h-9 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 font-mono">
            {formatCompactCurrency(stats.total_payable ?? 0)}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">
            Live AP ledger SUM(Cr - Dr)
          </span>
        </div>
      </div>

      {/* Two-Row Search & Filters Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SupplierSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search supplier by name, code, phone, email, or GSTIN..."
            className="w-full lg:max-w-xl"
            recentSearches={recentSearches}
            onCommitSearch={pushRecentSearch}
            onClearRecent={clearRecentSearches}
            onRemoveRecent={removeRecentSearch}
          />

          <div className="flex items-center justify-end gap-2 shrink-0">
            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-bold px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset ({activeFiltersCount})</span>
              </button>
            )}

            <SlidingTabs
              tabs={[
                { id: "table", icon: TableIcon, label: "Table" },
                { id: "cards", icon: LayoutGrid, label: "Cards" },
              ]}
              activeTab={viewMode}
              onChange={setViewMode}
              variant="segmented"
              size="xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-base-200/80">
          <div className="flex flex-wrap items-center gap-2">
            <MasterFilterDropdown
              label="Status"
              value={statusFilter}
              options={[
                { value: "", label: "All Statuses" },
                { value: "active", label: "Active", dotColor: "bg-emerald-500" },
                { value: "inactive", label: "Inactive", dotColor: "bg-amber-500" },
                { value: "blocked", label: "Blocked", dotColor: "bg-rose-500" },
              ]}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[125px]"
            />

            <MasterFilterDropdown
              label="Type"
              value={typeFilter}
              options={[
                { value: "", label: "All Types" },
                { value: "business", label: "Mill / B2B" },
                { value: "individual", label: "Weaver / Artisan" },
              ]}
              onChange={(v) => {
                setTypeFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[125px]"
            />

            <MasterFilterDropdown
              label="Group"
              value={groupFilter}
              options={groupOptions}
              onChange={(v) => {
                setGroupFilter(v);
                setPage(1);
              }}
              icon={Layers}
              minWidth="min-w-[130px]"
            />

            <MasterFilterDropdown
              label="Payable"
              value={payableFilter}
              options={[
                { value: "", label: "All Balances" },
                { value: "due", label: "Has Payable Due", dotColor: "bg-rose-500" },
                { value: "settled", label: "Settled / Advance", dotColor: "bg-emerald-500" },
              ]}
              onChange={(v) => {
                setPayableFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[135px]"
            />

            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                value={companyFilter}
                options={companyOptions}
                onChange={(v) => {
                  setCompanyFilter(v);
                  setGroupFilter("");
                  setPage(1);
                }}
                icon={Building}
                minWidth="min-w-[140px]"
                searchable={true}
              />
            )}

            <MasterFilterDropdown
              label="GST Type"
              value={gstFilter}
              options={[
                { value: "", label: "All GST Types" },
                ...Object.entries(SUPPLIER_GST_LABELS).map(([k, v]) => ({ value: k, label: v })),
              ]}
              onChange={(v) => {
                setGstFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[130px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <MasterFilterDropdown
              label="Sort"
              value={sortBy}
              options={[
                { value: "supplier_name", label: "Name" },
                { value: "supplier_code", label: "Code" },
                { value: "outstanding_balance", label: "Net Payable" },
                { value: "credit_limit", label: "Credit Limit" },
                { value: "created_at", label: "Date Created" },
              ]}
              onChange={(v) => {
                setSortBy(v);
                setPage(1);
              }}
              icon={ArrowUpDown}
              minWidth="min-w-[130px]"
            />

            <button
              type="button"
              onClick={() => {
                setSortOrder((p) => (p === "asc" ? "desc" : "asc"));
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl text-xs font-semibold border border-base-300 bg-base-100 hover:bg-base-200 cursor-pointer"
            >
              {sortOrder === "asc" ? "↑ ASC" : "↓ DESC"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="p-12 rounded-3xl border border-base-300 bg-base-100 flex items-center justify-center">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : (
        <AnimatedTabContent activeTab={viewMode}>
          {viewMode === "table" ? (
            <SupplierTableView
              suppliers={suppliers}
              onViewProfile={(s) => navigate(`/suppliers/${s.id}`)}
              onViewStatement={(s) => navigate(`/suppliers/statements?supplierId=${s.id}`)}
              onPaySupplier={(s) => setPayTarget(s)}
              onEdit={(s) => navigate(`/suppliers/edit/${s.id}`)}
              onDelete={(s) => setDeleteTarget(s)}
              onChangeStatus={(s) => setStatusTarget(s)}
              onCopyText={handleCopy}
              copiedKey={copiedKey}
            />
          ) : (
            <SupplierCardsView
              suppliers={suppliers}
              onViewProfile={(s) => navigate(`/suppliers/${s.id}`)}
              onViewStatement={(s) => navigate(`/suppliers/statements?supplierId=${s.id}`)}
              onPaySupplier={(s) => setPayTarget(s)}
              onEdit={(s) => navigate(`/suppliers/edit/${s.id}`)}
              onDelete={(s) => setDeleteTarget(s)}
              onChangeStatus={(s) => setStatusTarget(s)}
              onCopyText={handleCopy}
              copiedKey={copiedKey}
            />
          )}
        </AnimatedTabContent>
      )}

      {!isLoading && suppliers.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || suppliers.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <SupplierFormModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={companyFilter}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSaveSupplier}
      />

      <SupplierPaymentModal
        isOpen={Boolean(payTarget)}
        defaultCompanyId={payTarget?.company_id || companyFilter}
        defaultSupplierId={payTarget?.id || ""}
        onClose={() => setPayTarget(null)}
        onSuccess={() => refetch()}
      />

      <SupplierStatusModal
        isOpen={Boolean(statusTarget)}
        supplier={statusTarget}
        isUpdating={statusMut.isPending}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatus}
      />

      <SupplierDeleteModal
        isOpen={Boolean(deleteTarget)}
        supplier={deleteTarget}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

