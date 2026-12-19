import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CalendarClock,
  Clock,
  Plus,
  RefreshCw,
  CheckCircle2,
  Users,
  PauseCircle,
  Building,
  MapPin,
  UserCheck,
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
import { useBranchesLookup } from "../../../customers/hooks/useBranchesLookup.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useAllEmployees } from "../../staff/hooks/useEmployees.js";
import { useAllEmployeeShifts } from "../../shifts/hooks/useEmployeeShifts.js";
import {
  useShiftAssignments,
  useShiftAssignmentStats,
  useCreateShiftAssignment,
  useUpdateShiftAssignment,
  useUpdateShiftAssignmentStatus,
  useDeleteShiftAssignment,
} from "../hooks/useShiftAssignments.js";
import {
  canUserSelectCompany,
  extractList,
  extractEmployeeError,
} from "../../shared/utils/employeeHelper.js";
import {
  EmployeeSearchBar,
  EmployeeStatCard,
  EmployeeDeleteModal,
} from "../../shared/components/EmployeeSharedUI.jsx";
import {
  ShiftAssignmentFormModal,
  ShiftAssignmentsTable,
  ShiftAssignmentCardsView,
} from "../components/index.js";

export default function ShiftAssignmentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState("");
  const [shiftFilter, setShiftFilter] = useState(() => searchParams.get("shift_id") || "");
  const [branchFilter, setBranchFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [sortBy, setSortBy] = useState("effective_from");
  const [sortOrder, setSortOrder] = useState("desc");
  const [viewMode, setViewMode] = useState("table");
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  const [formModal, setFormModal] = useState({ open: false, data: null });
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

  const { data: shiftsResp } = useAllEmployeeShifts(
    activeCompanyScope ? { company_id: activeCompanyScope } : {}
  );
  const allShifts = useMemo(() => extractList(shiftsResp, ["shifts"]), [shiftsResp]);
  const shiftFilterOptions = useMemo(
    () => [
      { value: "", label: "All Shifts" },
      ...allShifts.map((s) => ({
        value: String(s.id),
        label: `${s.shift_name} (${s.shift_code})`,
      })),
    ],
    [allShifts]
  );

  const { data: branchesResp } = useBranchesLookup(activeCompanyScope, {
    enabled: Boolean(activeCompanyScope),
  });
  const allBranches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);
  const branchFilterOptions = useMemo(
    () => [
      { value: "", label: "All Branches" },
      ...allBranches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branchName || `Branch #${b.id}`,
      })),
    ],
    [allBranches]
  );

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
      assignment_status: statusFilter || undefined,
      shift_id: shiftFilter ? Number(shiftFilter) : undefined,
      branch_id: branchFilter ? Number(branchFilter) : undefined,
      employee_id: employeeFilter ? Number(employeeFilter) : undefined,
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
    statusFilter,
    shiftFilter,
    branchFilter,
    employeeFilter,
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

  const { data: assignResp, isLoading, isFetching, refetch } = useShiftAssignments(queryParams);
  const { data: statsResp } = useShiftAssignmentStats(statsParams);

  const createMut = useCreateShiftAssignment();
  const updateMut = useUpdateShiftAssignment();
  const statusMut = useUpdateShiftAssignmentStatus();
  const deleteMut = useDeleteShiftAssignment();

  const assignments = useMemo(
    () => extractList(assignResp, ["shift_assignments", "assignments"]),
    [assignResp]
  );
  const meta = assignResp?.meta || {
    page: 1,
    limit: 10,
    total: assignments.length,
    totalPages: 1,
  };
  const stats = statsResp?.data || statsResp || {};

  const activeFiltersCount = [
    search.trim(),
    statusFilter,
    shiftFilter,
    branchFilter,
    employeeFilter,
    canSelectCompany ? companyFilter : "",
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setShiftFilter("");
    setBranchFilter("");
    setEmployeeFilter("");
    if (canSelectCompany) setCompanyFilter("");
    if (searchParams.get("shift_id")) {
      const next = new URLSearchParams(searchParams);
      next.delete("shift_id");
      setSearchParams(next, { replace: true });
    }
    setPage(1);
  };

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success("Shift assignment updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Employee assigned to shift.");
      }
      refetch();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save shift assignment."));
      return false;
    }
  };

  const handleToggleStatus = async (row) => {
    setStatusUpdatingId(row.id);
    try {
      const nextStatus = row.assignment_status === "active" ? "inactive" : "active";
      await statusMut.mutateAsync({
        id: row.id,
        data: { assignment_status: nextStatus },
      });
      toast.success(`Shift assignment marked ${nextStatus}.`);
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to update assignment status."));
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success("Shift assignment deleted.");
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete shift assignment."));
    }
  };

  const totalCount = stats.total_assignments ?? meta.total ?? assignments.length;
  const activeCount = stats.active_assignments ?? 0;
  const inactiveCount = stats.inactive_assignments ?? 0;
  const assignedEmployeesCount = stats.assigned_employees ?? 0;

  const effectiveDefaultCompanyId =
    companyFilter || (canSelectCompany && companies.length === 1 ? String(companies[0].id) : "");

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Employees", href: ROUTES.EMPLOYEES },
          { label: "Work Shifts", href: ROUTES.EMPLOYEE_SHIFTS },
          { label: "Shift Assignments" },
        ]}
        title="Employee Shift Assignments"
        description="Assign employees at specific branches to active store shifts and track shift rotation history."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={Clock}
              onClick={() => navigate(ROUTES.EMPLOYEE_SHIFTS)}
            >
              Manage Shifts
            </Button>
            <div className="tooltip tooltip-bottom" data-tip="Refresh Roster">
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
              Assign Shift
            </Button>
          </div>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <EmployeeStatCard
          label="Total Assignments"
          value={totalCount}
          sublabel="All roster records"
          icon={CalendarClock}
          iconClassName="bg-indigo-500/10 border-indigo-500/20 text-indigo-600"
        />
        <EmployeeStatCard
          label="Active Roster"
          value={activeCount}
          sublabel="Currently scheduled shifts"
          icon={CheckCircle2}
          iconClassName="bg-emerald-500/10 border-emerald-500/20 text-emerald-600"
          valueClassName="text-emerald-600 dark:text-emerald-400"
        />
        <EmployeeStatCard
          label="Assigned Staff"
          value={assignedEmployeesCount}
          sublabel="Distinct employees rostered"
          icon={Users}
          iconClassName="bg-sky-500/10 border-sky-500/20 text-sky-600"
        />
        <EmployeeStatCard
          label="Past / Inactive"
          value={inactiveCount}
          sublabel="Closed shift postings"
          icon={PauseCircle}
          iconClassName="bg-rose-500/10 border-rose-500/20 text-rose-600"
          valueClassName="text-base-content/80"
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
            placeholder="Search by employee, branch, or shift..."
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
              minWidth="min-w-[125px]"
            />

            <MasterFilterDropdown
              label="Shift"
              value={shiftFilter}
              options={shiftFilterOptions}
              onChange={(val) => {
                setShiftFilter(val);
                setPage(1);
              }}
              icon={Clock}
              minWidth="min-w-[155px]"
              searchable={true}
            />

            <MasterFilterDropdown
              label="Branch"
              value={branchFilter}
              options={branchFilterOptions}
              onChange={(val) => {
                setBranchFilter(val);
                setPage(1);
              }}
              icon={MapPin}
              minWidth="min-w-[145px]"
              searchable={true}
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
                  setBranchFilter("");
                  setShiftFilter("");
                  setEmployeeFilter("");
                  setPage(1);
                }}
                icon={Building}
                minWidth="min-w-[145px]"
                searchable={true}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <MasterFilterDropdown
              label="Sort By"
              value={sortBy}
              options={[
                { value: "effective_from", label: "Effective Date" },
                { value: "id", label: "ID" },
                { value: "shift_id", label: "Shift" },
                { value: "branch_id", label: "Branch" },
                { value: "assignment_status", label: "Status" },
                { value: "created_at", label: "Created Date" },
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
            <ShiftAssignmentsTable
              assignments={assignments}
              statusUpdatingId={statusUpdatingId}
              onEdit={(row) => setFormModal({ open: true, data: row })}
              onDelete={(row) => setDeleteTarget(row)}
              onToggleStatus={handleToggleStatus}
              onCreate={() => setFormModal({ open: true, data: null })}
            />
          ) : (
            <ShiftAssignmentCardsView
              assignments={assignments}
              statusUpdatingId={statusUpdatingId}
              onEdit={(row) => setFormModal({ open: true, data: row })}
              onDelete={(row) => setDeleteTarget(row)}
              onToggleStatus={handleToggleStatus}
              onCreate={() => setFormModal({ open: true, data: null })}
            />
          )}
        </AnimatedTabContent>
      )}

      {!isLoading && assignments.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || assignments.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <ShiftAssignmentFormModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={effectiveDefaultCompanyId}
        defaultShiftId={shiftFilter}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSubmit}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Shift Assignment"
        itemName={
          deleteTarget
            ? `${deleteTarget.employee_name || `Employee #${deleteTarget.employee_id}`} → ${
                deleteTarget.shift_name || deleteTarget.shift_code
              }`
            : ""
        }
        itemCode={deleteTarget?.branch_name || ""}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
