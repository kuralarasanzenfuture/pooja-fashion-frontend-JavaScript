import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Plus,
  RefreshCw,
  CheckCircle2,
  UserCheck,
  UserMinus,
  Building,
  Building2,
  Briefcase,
  ArrowUpDown,
  Table as TableIcon,
  LayoutGrid,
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
import { useAllDepartments } from "../../departments/hooks/useDepartments.js";
import { useAllDesignations } from "../../designations/hooks/useDesignations.js";
import {
  useEmployees,
  useEmployeeStats,
  useUpdateEmployeeStatus,
  useDeleteEmployee,
} from "../hooks/useEmployees.js";
import {
  EmployeeSearchBar,
  EmployeeStatCard,
  EmployeeDeleteModal,
} from "../../shared/components/EmployeeSharedUI.jsx";
import EmployeesTable from "../components/EmployeesTable.jsx";
import EmployeeCardsView from "../components/EmployeeCardsView.jsx";
import EmployeeStatusModal from "../components/EmployeeStatusModal.jsx";
import EmployeeWizardModal from "../components/wizard/EmployeeWizardModal.jsx";
import {
  EMPLOYMENT_TYPES,
  EMPLOYMENT_TYPE_META,
  EMPLOYMENT_STATUSES,
  EMPLOYMENT_STATUS_META,
  canUserSelectCompany,
  extractList,
  extractEmployeeError,
} from "../../shared/utils/employeeHelper.js";

export default function EmployeesPage() {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [companyFilter, setCompanyFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [designationFilter, setDesignationFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("id");
  const [sortOrder, setSortOrder] = useState("asc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);

  const [wizardModal, setWizardModal] = useState({ open: false, employeeId: null });
  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);
  const singleCompanyId =
    canSelectCompany && companies.length === 1 ? String(companies[0].id) : "";

  const effectiveDefaultCompanyId = companyFilter || singleCompanyId || userCompanyId;

  const { data: deptsResp } = useAllDepartments(
    { ...(effectiveDefaultCompanyId ? { company_id: Number(effectiveDefaultCompanyId) } : {}) },
    { enabled: !canSelectCompany || Boolean(effectiveDefaultCompanyId) }
  );
  const departments = useMemo(() => extractList(deptsResp, ["departments"]), [deptsResp]);

  const { data: desigsResp } = useAllDesignations(
    {
      ...(effectiveDefaultCompanyId ? { company_id: Number(effectiveDefaultCompanyId) } : {}),
      ...(departmentFilter ? { department_id: Number(departmentFilter) } : {}),
    },
    { enabled: !canSelectCompany || Boolean(effectiveDefaultCompanyId) }
  );
  const designations = useMemo(() => extractList(desigsResp, ["designations"]), [desigsResp]);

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
      department_id: departmentFilter ? Number(departmentFilter) : undefined,
      designation_id: designationFilter ? Number(designationFilter) : undefined,
      employment_type: typeFilter || undefined,
      employment_status: statusFilter || undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [
    page,
    limit,
    search,
    departmentFilter,
    designationFilter,
    typeFilter,
    statusFilter,
    sortBy,
    sortOrder,
    canSelectCompany,
    companyFilter,
    userCompanyId,
  ]);

  const statsParams = useMemo(() => {
    const p = {};
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [canSelectCompany, companyFilter, userCompanyId]);

  const { data: employeesResp, isLoading, isFetching, refetch } = useEmployees(queryParams);
  const { data: statsResp } = useEmployeeStats(statsParams);

  const statusMut = useUpdateEmployeeStatus();
  const deleteMut = useDeleteEmployee();

  const employees = useMemo(() => extractList(employeesResp, ["employees"]), [employeesResp]);
  const meta = employeesResp?.meta || {
    page: 1,
    limit: 10,
    total: employees.length,
    totalPages: 1,
  };
  const stats = statsResp?.data || statsResp || {};

  const activeFiltersCount = [
    search.trim(),
    departmentFilter,
    designationFilter,
    typeFilter,
    statusFilter,
    canSelectCompany ? companyFilter : "",
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setDepartmentFilter("");
    setDesignationFilter("");
    setTypeFilter("");
    setStatusFilter("");
    if (canSelectCompany) setCompanyFilter("");
    setPage(1);
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleStatusSubmit = async ({ id, data }) => {
    try {
      await statusMut.mutateAsync({ id, data });
      toast.success(`Employment status updated to ${data.employment_status}.`);
      refetch();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to update employee status."));
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Employee "${deleteTarget.full_name}" deleted.`);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete employee."));
    }
  };

  const totalCount = stats.total_employees ?? meta.total ?? employees.length;
  const activeCount = stats.active_employees ?? 0;
  const permanentCount = stats.permanent_count ?? 0;
  const probationNonPerm = (stats.probation_count ?? 0) + (stats.non_permanent_count ?? 0);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[{ label: "Employees" }]}
        title="Shop Staff & Employees"
        description="Manage store associates, cashiers, branch assignments, emergency contacts, bank accounts & KYC documents."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={Building2}
              onClick={() => navigate(ROUTES.EMPLOYEE_DEPARTMENTS)}
            >
              Departments
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Briefcase}
              onClick={() => navigate(ROUTES.EMPLOYEE_DESIGNATIONS)}
            >
              Designations
            </Button>
            <div className="tooltip tooltip-bottom" data-tip="Refresh Employees">
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => refetch()}
                loading={isFetching && !isLoading}
              />
            </div>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setWizardModal({ open: true, employeeId: null })}
            >
              Add Employee
            </Button>
          </div>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <EmployeeStatCard
          label="Total Staff"
          value={totalCount}
          sublabel="Registered employee profiles"
          icon={Users}
          iconClassName="bg-indigo-500/10 border-indigo-500/20 text-indigo-600"
        />
        <EmployeeStatCard
          label="Active Workforce"
          value={activeCount}
          sublabel="Currently working staff"
          icon={CheckCircle2}
          iconClassName="bg-emerald-500/10 border-emerald-500/20 text-emerald-600"
          valueClassName="text-emerald-600 dark:text-emerald-400"
        />
        <EmployeeStatCard
          label="Permanent Rolls"
          value={permanentCount}
          sublabel="Full-time confirmed team"
          icon={UserCheck}
          iconClassName="bg-sky-500/10 border-sky-500/20 text-sky-600"
        />
        <EmployeeStatCard
          label="Probation & Contract"
          value={probationNonPerm}
          sublabel={`${stats.inactive_employees ?? 0} inactive • ${stats.separated_employees ?? 0} separated`}
          icon={UserMinus}
          iconClassName="bg-amber-500/10 border-amber-500/20 text-amber-600"
        />
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <EmployeeSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by code, name, mobile, email, department, or role..."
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
            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                value={companyFilter}
                options={companyOptions}
                onChange={(val) => {
                  setCompanyFilter(val);
                  setDepartmentFilter("");
                  setDesignationFilter("");
                  setPage(1);
                }}
                icon={Building}
                minWidth="min-w-[140px]"
                searchable={true}
              />
            )}

            <MasterFilterDropdown
              label="Department"
              value={departmentFilter}
              options={[
                { value: "", label: "All Departments" },
                ...departments.map((d) => ({
                  value: String(d.id),
                  label: d.department_name,
                })),
              ]}
              onChange={(val) => {
                setDepartmentFilter(val);
                setDesignationFilter("");
                setPage(1);
              }}
              icon={Building2}
              minWidth="min-w-[145px]"
              searchable={true}
            />

            <MasterFilterDropdown
              label="Designation"
              value={designationFilter}
              options={[
                { value: "", label: "All Designations" },
                ...designations.map((d) => ({
                  value: String(d.id),
                  label: d.designation_name,
                })),
              ]}
              onChange={(val) => {
                setDesignationFilter(val);
                setPage(1);
              }}
              icon={Briefcase}
              minWidth="min-w-[145px]"
              searchable={true}
            />

            <MasterFilterDropdown
              label="Type"
              value={typeFilter}
              options={[
                { value: "", label: "All Types" },
                ...EMPLOYMENT_TYPES.map((t) => ({
                  value: t,
                  label: EMPLOYMENT_TYPE_META[t]?.label || t,
                })),
              ]}
              onChange={(val) => {
                setTypeFilter(val);
                setPage(1);
              }}
              minWidth="min-w-[120px]"
            />

            <MasterFilterDropdown
              label="Status"
              value={statusFilter}
              options={[
                { value: "", label: "All Statuses" },
                ...EMPLOYMENT_STATUSES.map((s) => ({
                  value: s,
                  label: EMPLOYMENT_STATUS_META[s]?.label || s,
                  dotColor: EMPLOYMENT_STATUS_META[s]?.dot,
                })),
              ]}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              minWidth="min-w-[125px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <MasterFilterDropdown
              label="Sort By"
              value={sortBy}
              options={[
                { value: "id", label: "ID" },
                { value: "employee_code", label: "Code" },
                { value: "first_name", label: "First Name" },
                { value: "joining_date", label: "Joining Date" },
                { value: "employment_status", label: "Status" },
                { value: "created_at", label: "Created Date" },
              ]}
              onChange={(val) => {
                setSortBy(val);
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
            <EmployeesTable
              employees={employees}
              copiedKey={copiedKey}
              onCopyText={handleCopy}
              onView={(emp) => navigate(`/employees/${emp.id}`)}
              onEdit={(emp) => setWizardModal({ open: true, employeeId: emp.id })}
              onChangeStatus={(emp) => setStatusTarget(emp)}
              onDelete={(emp) => setDeleteTarget(emp)}
              onCreate={() => setWizardModal({ open: true, employeeId: null })}
            />
          ) : (
            <EmployeeCardsView
              employees={employees}
              copiedKey={copiedKey}
              onCopyText={handleCopy}
              onView={(emp) => navigate(`/employees/${emp.id}`)}
              onEdit={(emp) => setWizardModal({ open: true, employeeId: emp.id })}
              onChangeStatus={(emp) => setStatusTarget(emp)}
              onDelete={(emp) => setDeleteTarget(emp)}
              onCreate={() => setWizardModal({ open: true, employeeId: null })}
            />
          )}
        </AnimatedTabContent>
      )}

      {!isLoading && employees.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || employees.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <EmployeeWizardModal
        isOpen={wizardModal.open}
        employeeId={wizardModal.employeeId}
        defaultCompanyId={effectiveDefaultCompanyId}
        onClose={() => setWizardModal({ open: false, employeeId: null })}
        onSuccess={() => refetch()}
        onViewEmployee={(emp) => emp?.id && navigate(`/employees/${emp.id}`)}
      />

      <EmployeeStatusModal
        isOpen={Boolean(statusTarget)}
        employee={statusTarget}
        saving={statusMut.isPending}
        onClose={() => setStatusTarget(null)}
        onSubmit={handleStatusSubmit}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Employee"
        itemName={deleteTarget?.full_name || ""}
        itemCode={deleteTarget?.employee_code || ""}
        warningMessage="If this employee has branch assignments, contacts, bank accounts, documents, or direct reports, set their status to Inactive/Resigned instead."
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
