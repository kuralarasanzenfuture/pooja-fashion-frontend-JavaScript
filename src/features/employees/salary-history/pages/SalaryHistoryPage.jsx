import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  IndianRupee,
  Plus,
  RefreshCw,
  Users,
  CheckCircle2,
  Wallet,
  Building,
  UserCheck,
  ArrowUpDown,
  Table as TableIcon,
  LayoutGrid,
  History,
  X,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useAllEmployees } from "../../staff/hooks/useEmployees.js";
import {
  useSalaryHistory,
  useSalaryStats,
  useCreateSalaryHistory,
  useUpdateSalaryHistory,
  useDeleteSalaryHistory,
} from "../hooks/useSalaryHistory.js";
import {
  SALARY_TYPES,
  SALARY_TYPE_META,
  canUserSelectCompany,
  extractList,
  extractEmployeeError,
  formatCurrencyINR,
} from "../../shared/utils/employeeHelper.js";
import {
  EmployeeSearchBar,
  EmployeeStatCard,
  EmployeeDeleteModal,
} from "../../shared/components/EmployeeSharedUI.jsx";
import {
  SalaryFormModal,
  SalaryDetailsModal,
  SalaryHistoryTable,
  SalaryHistoryCardsView,
} from "../components/index.js";

export default function SalaryHistoryPage() {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [salaryTypeFilter, setSalaryTypeFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [currentOnly, setCurrentOnly] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("effective_from");
  const [sortOrder, setSortOrder] = useState("desc");
  const [viewMode, setViewMode] = useState("table");

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [detailsTarget, setDetailsTarget] = useState(null);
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

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
      : companies.length === 1
      ? Number(companies[0].id)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: empResp } = useAllEmployees(
    activeCompanyScope ? { company_id: activeCompanyScope } : {}
  );
  const allEmployees = useMemo(() => extractList(empResp, ["employees"]), [empResp]);
  const employeeFilterOptions = useMemo(
    () => [
      { value: "", label: "All Employees" },
      ...allEmployees.map((e) => ({
        value: String(e.id),
        label: `${e.full_name || e.first_name} (${e.employee_code})`,
      })),
    ],
    [allEmployees]
  );

  const queryParams = useMemo(() => {
    const p = {
      page,
      limit,
      search: search.trim() || undefined,
      salary_type: salaryTypeFilter || undefined,
      employee_id: employeeFilter ? Number(employeeFilter) : undefined,
      ...(currentOnly ? { current_only: "true" } : {}),
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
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
    salaryTypeFilter,
    employeeFilter,
    currentOnly,
    fromDate,
    toDate,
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

  const { data: salaryResp, isLoading, isFetching, refetch } = useSalaryHistory(queryParams);
  const { data: statsResp } = useSalaryStats(statsParams);

  const createMut = useCreateSalaryHistory();
  const updateMut = useUpdateSalaryHistory();
  const deleteMut = useDeleteSalaryHistory();

  const records = useMemo(
    () => extractList(salaryResp, ["salary_history", "records"]),
    [salaryResp]
  );
  const meta = salaryResp?.meta || {
    page: 1,
    limit: 10,
    total: records.length,
    totalPages: 1,
  };
  const stats = statsResp?.data || statsResp || {};

  const activeFiltersCount = [
    search.trim(),
    salaryTypeFilter,
    employeeFilter,
    currentOnly ? "current" : "",
    fromDate,
    toDate,
    canSelectCompany ? companyFilter : "",
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setSalaryTypeFilter("");
    setEmployeeFilter("");
    setCurrentOnly(false);
    setFromDate("");
    setToDate("");
    if (canSelectCompany) setCompanyFilter("");
    setPage(1);
  };

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success("Salary record updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Salary structure recorded.");
      }
      refetch();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save salary record."));
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success("Salary record deleted.");
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete salary record."));
    }
  };

  const effectiveDefaultCompanyId =
    companyFilter || (canSelectCompany && companies.length === 1 ? String(companies[0].id) : "");

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Employees", href: ROUTES.EMPLOYEES },
          { label: "Salary History" },
        ]}
        title="Employee Salary History"
        description="Manage employee compensation structures, increments, allowances, deductions, and historical payroll revisions."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={Users}
              onClick={() => navigate(ROUTES.EMPLOYEES)}
            >
              Employees
            </Button>
            <div className="tooltip tooltip-bottom" data-tip="Refresh Salary Records">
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
              onClick={() => setFormModal({ open: true, data: null })}
            >
              Record Salary Revision
            </Button>
          </div>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <EmployeeStatCard
          label="Total Revisions"
          value={stats.total_records ?? meta.total ?? records.length}
          sublabel="Recorded salary entries"
          icon={History}
          iconClassName="bg-indigo-500/10 border-indigo-500/20 text-indigo-600"
        />
        <EmployeeStatCard
          label="Covered Staff"
          value={stats.covered_employees ?? 0}
          sublabel="Employees with pay records"
          icon={Users}
          iconClassName="bg-sky-500/10 border-sky-500/20 text-sky-600"
        />
        <EmployeeStatCard
          label="Active Structures"
          value={stats.active_structures ?? 0}
          sublabel="Open-ended or current"
          icon={CheckCircle2}
          iconClassName="bg-emerald-500/10 border-emerald-500/20 text-emerald-600"
          valueClassName="text-emerald-600 dark:text-emerald-400"
        />
        <EmployeeStatCard
          label="Current Net Payroll"
          value={formatCurrencyINR(stats.current_total_net_payroll ?? 0)}
          sublabel="Active structures sum"
          icon={Wallet}
          iconClassName="bg-amber-500/10 border-amber-500/20 text-amber-600"
          valueClassName="text-xl sm:text-2xl text-emerald-700 dark:text-emerald-300"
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
            placeholder="Search by employee name, code, or revision reason..."
          />

          <div className="flex items-center justify-end gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setCurrentOnly((prev) => !prev);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                currentOnly
                  ? "bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                  : "bg-base-100 border-base-300 text-base-content/70 hover:bg-base-200"
              }`}
            >
              {currentOnly ? "Showing Current Pay Only" : "Current Structures Only"}
            </button>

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
              label="Salary Type"
              value={salaryTypeFilter}
              options={[
                { value: "", label: "All Types" },
                ...SALARY_TYPES.map((t) => ({
                  value: t,
                  label: SALARY_TYPE_META[t]?.label || t,
                })),
              ]}
              onChange={(val) => {
                setSalaryTypeFilter(val);
                setPage(1);
              }}
              icon={IndianRupee}
              minWidth="min-w-[140px]"
            />

            <MasterFilterDropdown
              label="Employee"
              value={employeeFilter}
              options={employeeFilterOptions}
              onChange={(val) => {
                setEmployeeFilter(val);
                setPage(1);
              }}
              icon={UserCheck}
              minWidth="min-w-[165px]"
              searchable={true}
            />

            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                value={companyFilter}
                options={companyOptions}
                onChange={(val) => {
                  setCompanyFilter(val);
                  setEmployeeFilter("");
                  setPage(1);
                }}
                icon={Building}
                minWidth="min-w-[145px]"
                searchable={true}
              />
            )}

            <div className="w-[155px]">
              <DatePicker
                value={fromDate}
                onChange={(v) => {
                  setFromDate(v);
                  setPage(1);
                }}
                placeholder="From date..."
                size="sm"
                showQuickChips={false}
              />
            </div>

            <div className="w-[155px]">
              <DatePicker
                value={toDate}
                min={fromDate}
                onChange={(v) => {
                  setToDate(v);
                  setPage(1);
                }}
                placeholder="To date..."
                size="sm"
                showQuickChips={false}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <MasterFilterDropdown
              label="Sort By"
              value={sortBy}
              options={[
                { value: "effective_from", label: "Effective Date" },
                { value: "net_salary", label: "Net Salary" },
                { value: "gross_salary", label: "Gross Salary" },
                { value: "basic_salary", label: "Basic Salary" },
                { value: "salary_type", label: "Pay Type" },
                { value: "id", label: "ID" },
                { value: "created_at", label: "Recorded Date" },
              ]}
              onChange={(val) => {
                setSortBy(val);
                setPage(1);
              }}
              icon={ArrowUpDown}
              minWidth="min-w-[145px]"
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
            <SalaryHistoryTable
              records={records}
              onView={(r) => setDetailsTarget(r)}
              onEdit={(r) => setFormModal({ open: true, data: r })}
              onDelete={(r) => setDeleteTarget(r)}
              onCreate={() => setFormModal({ open: true, data: null })}
            />
          ) : (
            <SalaryHistoryCardsView
              records={records}
              onView={(r) => setDetailsTarget(r)}
              onEdit={(r) => setFormModal({ open: true, data: r })}
              onDelete={(r) => setDeleteTarget(r)}
              onCreate={() => setFormModal({ open: true, data: null })}
            />
          )}
        </AnimatedTabContent>
      )}

      {!isLoading && records.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || records.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <SalaryFormModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={effectiveDefaultCompanyId}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSubmit}
      />

      <SalaryDetailsModal
        isOpen={Boolean(detailsTarget)}
        record={detailsTarget}
        onClose={() => setDetailsTarget(null)}
        onEdit={(r) => setFormModal({ open: true, data: r })}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Salary Record"
        itemName={
          deleteTarget
            ? `${deleteTarget.employee_name || `Employee #${deleteTarget.employee_id}`} (${formatCurrencyINR(
                deleteTarget.net_salary
              )})`
            : ""
        }
        itemCode={deleteTarget?.effective_from || ""}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
