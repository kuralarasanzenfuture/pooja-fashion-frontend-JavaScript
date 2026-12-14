import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Plus,
  RefreshCw,
  CheckCircle2,
  Wallet,
  Building,
  ArrowUpDown,
  LayoutGrid,
  Table as TableIcon,
  Layers,
  CreditCard,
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
import { useAllCustomerGroups } from "../hooks/useCustomerGroups.js";
import {
  useCustomers,
  useCustomerStats,
  useCreateCustomer,
  useUpdateCustomer,
  useUpdateCustomerStatus,
  useDeleteCustomer,
} from "../hooks/useCustomers.js";
import CustomerFormModal from "../components/CustomerFormModal.jsx";
import CustomerStatusModal from "../components/CustomerStatusModal.jsx";
import CustomerDeleteModal from "../components/CustomerDeleteModal.jsx";
import CustomerTableView from "../components/CustomerTableView.jsx";
import CustomerCardsView from "../components/CustomerCardsView.jsx";
import CustomerSearchBar from "../components/CustomerSearchBar.jsx";
import {
  extractList,
  formatCompactCurrency,
  extractCustomerError,
  GST_TYPE_LABELS,
} from "../utils/customerHelper.js";
import { ROUTES } from "../../../constants/routes.js";

const RECENT_KEY = "pooja_customers_recent_searches";

export default function CustomersPage({ openCreateOnMount = false }) {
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
  const [outstandingFilter, setOutstandingFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [sortBy, setSortBy] = useState("display_name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);

  const [dismissedMountCreate, setDismissedMountCreate] = useState(false);
  const [formModal, setFormModal] = useState({ open: false, data: null });
  const isCreateOrEditOpen = formModal.open || (Boolean(openCreateOnMount) && !dismissedMountCreate);
  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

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

  const activeFiltersCount = [
    statusFilter,
    typeFilter,
    groupFilter,
    gstFilter,
    outstandingFilter,
    canSelectCompany ? companyFilter : "",
    search.trim(),
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setTypeFilter("");
    setGroupFilter("");
    setGstFilter("");
    setOutstandingFilter("");
    if (canSelectCompany) setCompanyFilter("");
    setPage(1);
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

  const { data: groupsResp } = useAllCustomerGroups({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const groups = useMemo(() => extractList(groupsResp, ["customer_groups"]), [groupsResp]);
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
    if (typeFilter) p.customer_type = typeFilter;
    if (groupFilter) p.customer_group_id = Number(groupFilter);
    if (gstFilter) p.gst_registration_type = gstFilter;
    if (outstandingFilter === "due") p.has_outstanding = true;
    if (outstandingFilter === "settled") p.has_outstanding = false;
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
    outstandingFilter,
  ]);

  const statsParams = useMemo(
    () => (activeCompanyScope ? { company_id: activeCompanyScope } : {}),
    [activeCompanyScope]
  );

  const { data: custResp, isLoading, isFetching, refetch } = useCustomers(queryParams);
  const { data: statsResp } = useCustomerStats(statsParams);

  const createMut = useCreateCustomer();
  const updateMut = useUpdateCustomer();
  const statusMut = useUpdateCustomerStatus();
  const deleteMut = useDeleteCustomer();

  const customers = useMemo(() => extractList(custResp, ["customers"]), [custResp]);
  const meta = custResp?.meta || { page: 1, limit: 10, total: customers.length, totalPages: 1 };
  const stats = statsResp?.data || statsResp || {};

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCloseForm = () => {
    setFormModal({ open: false, data: null });
    setDismissedMountCreate(true);
    if (openCreateOnMount) {
      navigate(ROUTES.CUSTOMERS, { replace: true });
    }
  };

  const handleSaveCustomer = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(`Customer "${payload.display_name}" updated.`);
      } else {
        const res = await createMut.mutateAsync(payload);
        const created = res?.data || res;
        toast.success(`Customer "${created?.display_name || payload.display_name}" created.`);
        pushRecentSearch(payload.display_name);
      }
      refetch();
      if (openCreateOnMount) navigate(ROUTES.CUSTOMERS, { replace: true });
      return true;
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to save customer."));
      return false;
    }
  };

  const handleConfirmStatus = async (status) => {
    if (!statusTarget) return;
    try {
      await statusMut.mutateAsync({ id: statusTarget.id, status });
      toast.success(`Updated status to ${status}.`);
      setStatusTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to update customer status."));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Customer "${deleteTarget.display_name}" deleted.`);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractCustomerError(err, "Cannot delete customer."));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Customers"
        description="Manage retail shoppers, B2B buyers, GST details, and credit balances."
        actions={
          <div className="flex flex-wrap items-center md:justify-end lg:flex-nowrap gap-2 whitespace-nowrap">
            <div className="tooltip tooltip-bottom" data-tip="Refresh Customers">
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
              onClick={() => navigate(ROUTES.CUSTOMER_GROUPS)}
            >
              Groups
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Wallet}
              onClick={() => navigate(ROUTES.CUSTOMER_DUE)}
            >
              Due Report
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={CreditCard}
              onClick={() => navigate(ROUTES.CUSTOMER_PAYMENTS)}
            >
              Receipts
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              New Customer
            </Button>
          </div>
        }
      />

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-base-300/80 bg-base-100 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-base-content/60">
            <span>Total customers</span>
            <Users className="w-3.5 h-3.5 text-base-content/40" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-base-content tabular-nums">
            {stats.total ?? meta.total ?? customers.length}
          </div>
          <span className="text-xs text-base-content/50 mt-1 block tabular-nums">
            {stats.individual_count ?? 0} retail · {stats.business_count ?? 0} business
          </span>
        </div>

        <div className="rounded-xl border border-base-300/80 bg-base-100 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-base-content/60">
            <span>Active accounts</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-base-content/40" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-base-content tabular-nums">
            {stats.active ?? 0}
          </div>
          <span className="text-xs text-base-content/50 mt-1 block">Ready for POS billing</span>
        </div>

        <div className="rounded-xl border border-base-300/80 bg-base-100 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-base-content/60">
            <span>Inactive / blocked</span>
            <AlertCircle className="w-3.5 h-3.5 text-base-content/40" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-base-content tabular-nums">
            {Number(stats.inactive || 0) + Number(stats.blocked || 0)}
          </div>
          <span className="text-xs text-base-content/50 mt-1 block tabular-nums">
            {stats.blocked ?? 0} credit-blocked
          </span>
        </div>

        <div className="rounded-xl border border-base-300/80 bg-base-100 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-base-content/60">
            <span>Receivable balance</span>
            <Wallet className="w-3.5 h-3.5 text-base-content/40" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums">
            {formatCompactCurrency(stats.total_outstanding ?? 0)}
          </div>
          <span className="text-xs text-base-content/50 mt-1 block">
            Open customer dues
          </span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="rounded-xl border border-base-300/80 bg-base-100 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <CustomerSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search customer by name, code, phone, email, or GSTIN..."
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
                { value: "individual", label: "Individual" },
                { value: "business", label: "Business / B2B" },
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
              label="Balance"
              value={outstandingFilter}
              options={[
                { value: "", label: "All Balances" },
                { value: "due", label: "Has Pending Due", dotColor: "bg-rose-500" },
                { value: "settled", label: "Settled / Advance", dotColor: "bg-emerald-500" },
              ]}
              onChange={(v) => {
                setOutstandingFilter(v);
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
                ...Object.entries(GST_TYPE_LABELS).map(([k, v]) => ({ value: k, label: v })),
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
                { value: "display_name", label: "Name" },
                { value: "customer_code", label: "Code" },
                { value: "outstanding_balance", label: "Outstanding Balance" },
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
        <div className="p-12 rounded-xl border border-base-300/80 bg-base-100 flex items-center justify-center">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : (
        <AnimatedTabContent activeTab={viewMode}>
          {viewMode === "table" ? (
            <CustomerTableView
              customers={customers}
              onViewProfile={(c) => navigate(`/customers/${c.id}`)}
              onViewStatement={(c) => navigate(`/customers/statements?customerId=${c.id}`)}
              onEdit={(c) => setFormModal({ open: true, data: c })}
              onDelete={(c) => setDeleteTarget(c)}
              onChangeStatus={(c) => setStatusTarget(c)}
              onCopyText={handleCopy}
              copiedKey={copiedKey}
            />
          ) : (
            <CustomerCardsView
              customers={customers}
              onViewProfile={(c) => navigate(`/customers/${c.id}`)}
              onViewStatement={(c) => navigate(`/customers/statements?customerId=${c.id}`)}
              onEdit={(c) => setFormModal({ open: true, data: c })}
              onDelete={(c) => setDeleteTarget(c)}
              onChangeStatus={(c) => setStatusTarget(c)}
              onCopyText={handleCopy}
              copiedKey={copiedKey}
            />
          )}
        </AnimatedTabContent>
      )}

      {!isLoading && customers.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || customers.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <CustomerFormModal
        isOpen={isCreateOrEditOpen}
        initialData={formModal.data}
        defaultCompanyId={companyFilter}
        saving={createMut.isPending || updateMut.isPending}
        onClose={handleCloseForm}
        onSubmit={handleSaveCustomer}
      />

      <CustomerStatusModal
        isOpen={Boolean(statusTarget)}
        customer={statusTarget}
        isUpdating={statusMut.isPending}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatus}
      />

      <CustomerDeleteModal
        isOpen={Boolean(deleteTarget)}
        customer={deleteTarget}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

