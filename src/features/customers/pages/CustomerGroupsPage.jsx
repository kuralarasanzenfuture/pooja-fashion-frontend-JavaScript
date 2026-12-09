import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Sparkles,
  Building,
  ArrowUpDown,
  Table as TableIcon,
  LayoutGrid,
  ChevronLeft,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../common/components/tabs/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import {
  useCustomerGroups,
  useCustomerGroupStats,
  useCreateCustomerGroup,
  useUpdateCustomerGroup,
  useUpdateCustomerGroupStatus,
  useSeedDefaultCustomerGroups,
  useDeleteCustomerGroup,
} from "../hooks/useCustomerGroups.js";
import CustomerGroupFormModal from "../components/CustomerGroupFormModal.jsx";
import CustomerGroupSeedModal from "../components/CustomerGroupSeedModal.jsx";
import CustomerGroupDeleteModal from "../components/CustomerGroupDeleteModal.jsx";
import CustomerGroupsTable from "../components/CustomerGroupsTable.jsx";
import CustomerGroupCardsView from "../components/CustomerGroupCardsView.jsx";
import CustomerSearchBar from "../components/CustomerSearchBar.jsx";
import {
  extractList,
  formatCompactCurrency,
  extractCustomerError,
} from "../utils/customerHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function CustomerGroupsPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [sortBy, setSortBy] = useState("group_name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [seedModalOpen, setSeedModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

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

  const queryParams = useMemo(() => {
    const p = {
      page,
      limit,
      search: search.trim() || undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (statusFilter === "active") p.is_active = true;
    if (statusFilter === "inactive") p.is_active = false;
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [page, limit, search, statusFilter, sortBy, sortOrder, canSelectCompany, companyFilter, userCompanyId]);

  const statsParams = useMemo(() => {
    const p = {};
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [canSelectCompany, companyFilter, userCompanyId]);

  const { data: groupsResp, isLoading, isFetching, refetch } = useCustomerGroups(queryParams);
  const { data: statsResp } = useCustomerGroupStats(statsParams);

  const createMut = useCreateCustomerGroup();
  const updateMut = useUpdateCustomerGroup();
  const statusMut = useUpdateCustomerGroupStatus();
  const seedMut = useSeedDefaultCustomerGroups();
  const deleteMut = useDeleteCustomerGroup();

  const groups = useMemo(() => extractList(groupsResp, ["customer_groups"]), [groupsResp]);
  const meta = groupsResp?.meta || { page: 1, limit: 10, total: groups.length, totalPages: 1 };
  const stats = statsResp?.data || statsResp || {};

  const activeFiltersCount = [
    search.trim(),
    statusFilter,
    canSelectCompany ? companyFilter : "",
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("");
    if (canSelectCompany) setCompanyFilter("");
    setPage(1);
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(`Customer group "${payload.group_name}" updated.`);
      } else {
        await createMut.mutateAsync(payload);
        toast.success(`Customer group "${payload.group_name}" created.`);
      }
      refetch();
      return true;
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to save customer group."));
      return false;
    }
  };

  const handleToggleStatus = async (g) => {
    setStatusUpdatingId(g.id);
    try {
      await statusMut.mutateAsync({ id: g.id, is_active: !g.is_active });
      toast.success(`Group "${g.group_name}" marked ${!g.is_active ? "Active" : "Inactive"}.`);
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to update group status."));
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleSeedConfirm = async (companyId) => {
    try {
      const res = await seedMut.mutateAsync(companyId ? { company_id: companyId } : {});
      const info = res?.data || res;
      toast.success(
        `Seeded ${info?.seeded_count ?? 0} group(s), skipped ${info?.skipped_count ?? 0}.`
      );
      refetch();
      return true;
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to seed default groups."));
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Group "${deleteTarget.group_name}" deleted.`);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to delete customer group."));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Customers", href: ROUTES.CUSTOMERS },
          { label: "Customer Groups" },
        ]}
        title="Customer Groups"
        description="Segment Retail, Wholesale, and VIP accounts with default credit limits and payment terms."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ChevronLeft}
              onClick={() => navigate(ROUTES.CUSTOMERS)}
            >
              Customers
            </Button>
            <div className="tooltip tooltip-bottom" data-tip="Refresh Groups">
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
              icon={Sparkles}
              onClick={() => setSeedModalOpen(true)}
            >
              Seed Defaults
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              New Group
            </Button>
          </div>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Total Groups
            </span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content">
            {stats.total ?? meta.total ?? groups.length}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Configured tiers</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Active Tiers
            </span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {stats.active ?? 0}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Assignable to buyers</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Inactive Tiers
            </span>
            <div className="w-9 h-9 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content/80">
            {stats.inactive ?? 0}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Archived segments</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
              Max Default Credit
            </span>
            <div className="w-9 h-9 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content font-mono">
            {formatCompactCurrency(stats.max_credit_limit ?? 0)}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">
            Highest tier credit cap
          </span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <CustomerSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search groups by name or code..."
            className="w-full lg:max-w-lg"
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
                { value: "inactive", label: "Inactive", dotColor: "bg-rose-500" },
              ]}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              minWidth="min-w-[130px]"
            />

            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                value={companyFilter}
                options={companyOptions}
                onChange={(val) => {
                  setCompanyFilter(val);
                  setPage(1);
                }}
                icon={Building}
                minWidth="min-w-[150px]"
                searchable={true}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <MasterFilterDropdown
              label="Sort By"
              value={sortBy}
              options={[
                { value: "group_name", label: "Group Name" },
                { value: "group_code", label: "Group Code" },
                { value: "default_credit_limit", label: "Credit Limit" },
                { value: "default_credit_days", label: "Credit Days" },
                { value: "created_at", label: "Created Date" },
              ]}
              onChange={(val) => {
                setSortBy(val);
                setPage(1);
              }}
              icon={ArrowUpDown}
              minWidth="min-w-[135px]"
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

      {/* Content */}
      {isLoading ? (
        <div className="p-12 rounded-3xl border border-base-300 bg-base-100 flex items-center justify-center">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : (
        <AnimatedTabContent activeTab={viewMode}>
          {viewMode === "table" ? (
            <CustomerGroupsTable
              groups={groups}
              onEdit={(g) => setFormModal({ open: true, data: g })}
              onDelete={(g) => setDeleteTarget(g)}
              onToggleStatus={handleToggleStatus}
              onCopyText={handleCopy}
              copiedKey={copiedKey}
              statusUpdatingId={statusUpdatingId}
            />
          ) : (
            <CustomerGroupCardsView
              groups={groups}
              onEdit={(g) => setFormModal({ open: true, data: g })}
              onDelete={(g) => setDeleteTarget(g)}
              onToggleStatus={handleToggleStatus}
              onCopyText={handleCopy}
              copiedKey={copiedKey}
              statusUpdatingId={statusUpdatingId}
            />
          )}
        </AnimatedTabContent>
      )}

      {!isLoading && groups.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || groups.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <CustomerGroupFormModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={companyFilter}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSubmit}
      />

      <CustomerGroupSeedModal
        isOpen={seedModalOpen}
        defaultCompanyId={companyFilter}
        isSeeding={seedMut.isPending}
        onClose={() => setSeedModalOpen(false)}
        onConfirm={handleSeedConfirm}
      />

      <CustomerGroupDeleteModal
        isOpen={Boolean(deleteTarget)}
        group={deleteTarget}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

