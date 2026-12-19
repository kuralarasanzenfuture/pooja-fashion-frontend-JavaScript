import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Building,
  ArrowUpDown,
  Table as TableIcon,
  LayoutGrid,
  Briefcase,
  X,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { ROUTES } from "../../../../constants/routes.js";
import {
  useDepartments,
  useDepartmentStats,
  useCreateDepartment,
  useUpdateDepartment,
  useUpdateDepartmentStatus,
  useSeedDefaultDepartments,
  useDeleteDepartment,
} from "../hooks/useDepartments.js";
import {
  DEFAULT_DEPARTMENT_PRESETS,
  canUserSelectCompany,
  extractList,
  extractEmployeeError,
  getDepartmentTheme,
} from "../../shared/utils/employeeHelper.js";
import {
  EmployeeSearchBar,
  EmployeeStatCard,
  EmployeeDeleteModal,
  EmployeeSeedModal,
} from "../../shared/components/EmployeeSharedUI.jsx";
import {
  DepartmentFormModal,
  DepartmentDetailsModal,
  DepartmentsTable,
  DepartmentCardsView,
} from "../components/index.js";

export default function DepartmentsPage() {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [sortBy, setSortBy] = useState("id");
  const [sortOrder, setSortOrder] = useState("asc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [detailsTarget, setDetailsTarget] = useState(null);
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
    if (statusFilter === "active") p.is_active = "true";
    if (statusFilter === "inactive") p.is_active = "false";
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [page, limit, search, statusFilter, sortBy, sortOrder, canSelectCompany, companyFilter, userCompanyId]);

  const statsParams = useMemo(() => {
    const p = {};
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [canSelectCompany, companyFilter, userCompanyId]);

  const { data: departmentsResp, isLoading, isFetching, refetch } = useDepartments(queryParams);
  const { data: statsResp } = useDepartmentStats(statsParams);

  const createMut = useCreateDepartment();
  const updateMut = useUpdateDepartment();
  const statusMut = useUpdateDepartmentStatus();
  const seedMut = useSeedDefaultDepartments();
  const deleteMut = useDeleteDepartment();

  const departments = useMemo(
    () => extractList(departmentsResp, ["departments"]),
    [departmentsResp]
  );
  const meta = departmentsResp?.meta || {
    page: 1,
    limit: 10,
    total: departments.length,
    totalPages: 1,
  };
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
        toast.success(`Department "${payload.department_name}" updated.`);
      } else {
        await createMut.mutateAsync(payload);
        toast.success(`Department "${payload.department_name}" created.`);
      }
      refetch();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save department."));
      return false;
    }
  };

  const handleToggleStatus = async (dept) => {
    setStatusUpdatingId(dept.id);
    try {
      await statusMut.mutateAsync({ id: dept.id, is_active: !dept.is_active });
      toast.success(
        `Department "${dept.department_name}" marked ${!dept.is_active ? "Active" : "Inactive"}.`
      );
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to update department status."));
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleSeedConfirm = async (companyId) => {
    try {
      const res = await seedMut.mutateAsync(companyId ? { company_id: companyId } : {});
      const list = extractList(res, ["departments"]);
      toast.success(
        res?.message || `Default departments verified & ready (${list.length} total).`
      );
      refetch();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to seed default departments."));
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Department "${deleteTarget.department_name}" deleted.`);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete department."));
    }
  };

  const handleFilterDesignations = (dept) => {
    navigate(`${ROUTES.EMPLOYEE_DESIGNATIONS}?department_id=${dept.id}`);
  };

  const totalCount = stats.total_departments ?? meta.total ?? departments.length;
  const activeCount = stats.active_departments ?? 0;
  const inactiveCount = stats.inactive_departments ?? 0;
  const activeRate = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;

  const effectiveDefaultCompanyId =
    companyFilter || (canSelectCompany && companies.length === 1 ? String(companies[0].id) : "");

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Employees", href: ROUTES.EMPLOYEES },
          { label: "Departments" },
        ]}
        title="Store Departments"
        description="Manage core store divisions across Sales, Billing, Inventory, Accounts, and Administration."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={Briefcase}
              onClick={() => navigate(ROUTES.EMPLOYEE_DESIGNATIONS)}
            >
              Designations
            </Button>
            <div className="tooltip tooltip-bottom" data-tip="Refresh Departments">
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
              New Department
            </Button>
          </div>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <EmployeeStatCard
          label="Total Departments"
          value={totalCount}
          sublabel="Configured store divisions"
          icon={Building2}
          iconClassName="bg-indigo-500/10 border-indigo-500/20 text-indigo-600"
        />
        <EmployeeStatCard
          label="Active Divisions"
          value={activeCount}
          sublabel={`${activeRate}% operational`}
          icon={CheckCircle2}
          iconClassName="bg-emerald-500/10 border-emerald-500/20 text-emerald-600"
          valueClassName="text-emerald-600 dark:text-emerald-400"
        />
        <EmployeeStatCard
          label="Inactive"
          value={inactiveCount}
          sublabel="Archived divisions"
          icon={AlertCircle}
          iconClassName="bg-rose-500/10 border-rose-500/20 text-rose-600"
          valueClassName="text-base-content/80"
        />
        <EmployeeStatCard
          label="Role Mapping"
          value="Designations →"
          sublabel="Manage store roles by department"
          icon={Briefcase}
          iconClassName="bg-amber-500/10 border-amber-500/20 text-amber-600"
          valueClassName="text-lg sm:text-xl text-primary"
          onClick={() => navigate(ROUTES.EMPLOYEE_DESIGNATIONS)}
        />
      </div>

      {/* Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <EmployeeSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search departments by code, name, or notes..."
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
                { value: "id", label: "ID" },
                { value: "department_code", label: "Code" },
                { value: "department_name", label: "Department Name" },
                { value: "is_active", label: "Status" },
                { value: "created_at", label: "Created Date" },
              ]}
              onChange={(val) => {
                setSortBy(val);
                setPage(1);
              }}
              icon={ArrowUpDown}
              minWidth="min-w-[140px]"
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
            <DepartmentsTable
              departments={departments}
              copiedKey={copiedKey}
              statusUpdatingId={statusUpdatingId}
              onCopyText={handleCopy}
              onView={(d) => setDetailsTarget(d)}
              onEdit={(d) => setFormModal({ open: true, data: d })}
              onDelete={(d) => setDeleteTarget(d)}
              onToggleStatus={handleToggleStatus}
              onFilterDesignations={handleFilterDesignations}
              onSeedDefaults={() => setSeedModalOpen(true)}
              onCreate={() => setFormModal({ open: true, data: null })}
            />
          ) : (
            <DepartmentCardsView
              departments={departments}
              copiedKey={copiedKey}
              statusUpdatingId={statusUpdatingId}
              onCopyText={handleCopy}
              onView={(d) => setDetailsTarget(d)}
              onEdit={(d) => setFormModal({ open: true, data: d })}
              onDelete={(d) => setDeleteTarget(d)}
              onToggleStatus={handleToggleStatus}
              onFilterDesignations={handleFilterDesignations}
              onSeedDefaults={() => setSeedModalOpen(true)}
              onCreate={() => setFormModal({ open: true, data: null })}
            />
          )}
        </AnimatedTabContent>
      )}

      {!isLoading && departments.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || departments.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <DepartmentFormModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={effectiveDefaultCompanyId}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSubmit}
      />

      <DepartmentDetailsModal
        isOpen={Boolean(detailsTarget)}
        department={detailsTarget}
        onClose={() => setDetailsTarget(null)}
        onEdit={(d) => setFormModal({ open: true, data: d })}
        onViewDesignations={handleFilterDesignations}
      />

      <EmployeeSeedModal
        isOpen={seedModalOpen}
        title="Seed Default Store Departments"
        subtitle="Initialize SALES, BILLING, INVENTORY, ACCOUNTS & ADMIN without overwriting existing ones."
        confirmLabel="Seed 5 Default Departments"
        items={DEFAULT_DEPARTMENT_PRESETS}
        columns={[
          {
            key: "id",
            label: "ID",
            thClassName: "text-center w-14",
            tdClassName: "text-center whitespace-nowrap",
            render: (_, idx) => (
              <span className="font-mono text-xs font-semibold text-base-content/65 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                {idx + 1}
              </span>
            ),
          },
          {
            key: "code",
            label: "Code",
            tdClassName: "whitespace-nowrap",
            render: (item) => {
              const theme = getDepartmentTheme(item.name, item.code);
              return (
                <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold border ${theme.badge}`}>
                  {item.code}
                </span>
              );
            },
          },
          {
            key: "name",
            label: "Department Name",
            render: (item) => (
              <div>
                <div className="font-bold text-base-content">{item.name}</div>
                <div className="text-[11px] text-base-content/55 mt-0.5">{item.description}</div>
              </div>
            ),
          },
          {
            key: "status",
            label: "Status",
            thClassName: "text-right",
            tdClassName: "text-right whitespace-nowrap",
            render: (item) => (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {item.status}
              </span>
            ),
          },
        ]}
        defaultCompanyId={effectiveDefaultCompanyId}
        isSeeding={seedMut.isPending}
        onClose={() => setSeedModalOpen(false)}
        onConfirm={handleSeedConfirm}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Department"
        itemName={deleteTarget?.department_name || ""}
        itemCode={deleteTarget?.department_code || ""}
        warningMessage={
          deleteTarget &&
          (Number(deleteTarget.designations_count) > 0 || Number(deleteTarget.employees_count) > 0)
            ? `Linked to ${deleteTarget.designations_count ?? 0} designation(s) and ${
                deleteTarget.employees_count ?? 0
              } employee(s). Deactivate instead if referenced.`
            : ""
        }
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
