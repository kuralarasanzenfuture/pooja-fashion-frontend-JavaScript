import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Download,
  Printer,
  RefreshCw,
  Building,
  GitBranch,
  Building2,
  Clock,
  Users,
  X,
  AlertTriangle,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../../common/components/ui/date/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { EmployeeSearchBar } from "../../shared/components/EmployeeSharedUI.jsx";
import { useEmployeeFilterLookups } from "../../shared/hooks/useEmployeeFilterLookups.js";
import {
  ATTENDANCE_STATUS_META,
  ATTENDANCE_STATUSES,
  canUserSelectCompany,
  extractEntity,
  formatDurationMinutes,
  formatTime12h,
  formatTime24h,
} from "../../shared/utils/employeeHelper.js";
import {
  useAttendanceReportSummary,
  useDailyRegisterReport,
  useDepartmentBranchReport,
  useEmployeeSummaryReport,
  useLateOvertimeReport,
  useMonthlyMusterSheet,
  usePunchExceptionsReport,
} from "../hooks/useAttendanceReports.js";
import {
  buildDailyRegisterCsvColumns,
  buildEmployeeSummaryCsvColumns,
  exportRowsToCsv,
} from "../utils/reportExportHelper.js";
import {
  DailyRegisterReportTable,
  DepartmentBranchSummaryView,
  EmployeeSummaryReportTable,
  LateOvertimeReportTable,
  MonthlyMusterRollView,
  PunchExceptionsReportTable,
  ReportSummaryStrip,
} from "../components/index.js";

const REPORT_TABS = [
  { id: "employee_summary", label: "Employee Summary" },
  { id: "daily_register", label: "Daily Register" },
  { id: "late_overtime", label: "Late & Overtime" },
  { id: "department_branch", label: "Dept & Branch" },
  { id: "monthly_sheet", label: "Monthly Muster" },
  { id: "punch_exceptions", label: "Exceptions & Audit" },
];

export default function AttendanceReportsPage() {
  const navigate = useNavigate();
  const currentUser = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(currentUser);
  const userCompanyId = currentUser?.companyId || currentUser?.company_id || "";

  const [activeTab, setActiveTab] = useState("employee_summary");
  const [companyFilter, setCompanyFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [shiftFilter, setShiftFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [exceptionType, setExceptionType] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  const [musterYear, setMusterYear] = useState(() => new Date().getFullYear());
  const [musterMonth, setMusterMonth] = useState(() => new Date().getMonth() + 1);

  const {
    activeCompanyScope,
    effectiveBranchCompanyId,
    companyOptions,
    branchOptions,
    departmentOptions,
    shiftOptions,
    employeeOptions,
  } = useEmployeeFilterLookups({
    canSelectCompany,
    companyFilter,
    userCompanyId,
    includeShifts: true,
    includeEmployees: true,
  });

  const sharedScope = useMemo(
    () => ({
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(departmentFilter ? { department_id: Number(departmentFilter) } : {}),
      ...(shiftFilter ? { shift_id: Number(shiftFilter) } : {}),
      ...(employeeFilter ? { employee_id: Number(employeeFilter) } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
      timezone: "Asia/Kolkata",
    }),
    [
      activeCompanyScope,
      branchFilter,
      departmentFilter,
      shiftFilter,
      employeeFilter,
      fromDate,
      toDate,
    ]
  );

  const paginatedScope = useMemo(
    () => ({
      ...sharedScope,
      ...(search.trim() ? { search: search.trim() } : {}),
      page,
      limit,
    }),
    [sharedScope, search, page, limit]
  );

  const summaryQuery = useAttendanceReportSummary(sharedScope);
  const empSummaryQuery = useEmployeeSummaryReport(paginatedScope, {
    enabled: activeTab === "employee_summary",
  });
  const dailyRegisterQuery = useDailyRegisterReport(
    {
      ...paginatedScope,
      ...(statusFilter ? { attendance_status: statusFilter } : {}),
    },
    { enabled: activeTab === "daily_register" }
  );
  const lateOvertimeQuery = useLateOvertimeReport(
    {
      ...paginatedScope,
      exception_type: exceptionType,
    },
    { enabled: activeTab === "late_overtime" }
  );
  const deptBranchQuery = useDepartmentBranchReport(sharedScope, {
    enabled: activeTab === "department_branch",
  });
  const monthlySheetQuery = useMonthlyMusterSheet(
    {
      ...sharedScope,
      ...(search.trim() ? { search: search.trim() } : {}),
      year: musterYear,
      month: musterMonth,
    },
    { enabled: activeTab === "monthly_sheet" }
  );
  const punchExceptionsQuery = usePunchExceptionsReport(paginatedScope, {
    enabled: activeTab === "punch_exceptions",
  });

  const summaryData = useMemo(
    () => extractEntity(summaryQuery.data) || {},
    [summaryQuery.data]
  );
  const empSummaryData = useMemo(
    () => extractEntity(empSummaryQuery.data) || {},
    [empSummaryQuery.data]
  );
  const dailyRegisterData = useMemo(
    () => extractEntity(dailyRegisterQuery.data) || {},
    [dailyRegisterQuery.data]
  );
  const lateOvertimeData = useMemo(
    () => extractEntity(lateOvertimeQuery.data) || {},
    [lateOvertimeQuery.data]
  );
  const deptBranchData = useMemo(
    () => extractEntity(deptBranchQuery.data) || {},
    [deptBranchQuery.data]
  );
  const monthlySheetData = useMemo(
    () => extractEntity(monthlySheetQuery.data) || {},
    [monthlySheetQuery.data]
  );
  const punchExceptionsData = useMemo(
    () => extractEntity(punchExceptionsQuery.data) || {},
    [punchExceptionsQuery.data]
  );

  const activeQueryMap = {
    employee_summary: empSummaryQuery,
    daily_register: dailyRegisterQuery,
    late_overtime: lateOvertimeQuery,
    department_branch: deptBranchQuery,
    monthly_sheet: monthlySheetQuery,
    punch_exceptions: punchExceptionsQuery,
  };
  const currentQuery = activeQueryMap[activeTab];
  const anyError = summaryQuery.isError || currentQuery?.isError;

  const activePagination =
    activeTab === "employee_summary"
      ? empSummaryData.pagination
      : activeTab === "daily_register"
      ? dailyRegisterData.pagination
      : activeTab === "late_overtime"
      ? lateOvertimeData.pagination
      : activeTab === "punch_exceptions"
      ? punchExceptionsData.pagination
      : null;

  const statusFilterOptions = useMemo(
    () => [
      { value: "", label: "All Statuses" },
      ...ATTENDANCE_STATUSES.map((s) => ({
        value: s,
        label: ATTENDANCE_STATUS_META[s]?.label || s,
      })),
    ],
    []
  );

  const handleResetFilters = () => {
    setCompanyFilter("");
    setBranchFilter("");
    setDepartmentFilter("");
    setShiftFilter("");
    setEmployeeFilter("");
    setStatusFilter("");
    setExceptionType("all");
    setFromDate("");
    setToDate("");
    setSearch("");
    setPage(1);
  };

  const hasFilters = Boolean(
    companyFilter ||
      branchFilter ||
      departmentFilter ||
      shiftFilter ||
      employeeFilter ||
      statusFilter ||
      fromDate ||
      toDate ||
      search.trim() ||
      exceptionType !== "all"
  );

  const handleRefresh = async () => {
    await Promise.all([summaryQuery.refetch(), currentQuery?.refetch?.()]);
    toast.success("Report data refreshed.");
  };

  const handleExportCsv = () => {
    const suffix = `${fromDate || "mtd"}_to_${toDate || "today"}`;

    if (activeTab === "employee_summary") {
      exportRowsToCsv({
        filename: `employee-attendance-summary-${suffix}.csv`,
        columns: buildEmployeeSummaryCsvColumns(),
        rows: empSummaryData.employees || [],
      });
    } else if (activeTab === "daily_register") {
      exportRowsToCsv({
        filename: `daily-attendance-register-${suffix}.csv`,
        columns: buildDailyRegisterCsvColumns(),
        rows: dailyRegisterData.records || [],
      });
    } else if (activeTab === "late_overtime") {
      exportRowsToCsv({
        filename: `late-overtime-report-${suffix}.csv`,
        columns: buildDailyRegisterCsvColumns(),
        rows: lateOvertimeData.records || [],
      });
    } else if (activeTab === "department_branch") {
      const deptRows = (deptBranchData.departments || []).map((d) => ({
        type: "Department",
        name: d.department_name,
        code: d.department_code || "",
        staff: d.active_employees,
        present: d.present_days,
        late: d.late_days,
        absent: d.absent_days,
        leave: d.leave_days,
        work: formatDurationMinutes(d.total_work_minutes, "0m"),
        ot: formatDurationMinutes(d.overtime_minutes, "0m"),
        rate: `${d.attendance_rate_pct}%`,
      }));
      const brRows = (deptBranchData.branches || []).map((b) => ({
        type: "Branch",
        name: b.branch_name,
        code: b.branch_code || "",
        staff: b.assigned_staff_count,
        present: b.present_days,
        late: b.late_days,
        absent: b.absent_days,
        leave: b.leave_days,
        work: formatDurationMinutes(b.total_work_minutes, "0m"),
        ot: formatDurationMinutes(b.overtime_minutes, "0m"),
        rate: `${b.attendance_rate_pct}%`,
      }));
      exportRowsToCsv({
        filename: `dept-branch-attendance-${suffix}.csv`,
        columns: [
          { label: "Group Type", key: "type" },
          { label: "Name", key: "name" },
          { label: "Code", key: "code" },
          { label: "Staff Count", key: "staff" },
          { label: "Present Days", key: "present" },
          { label: "Late Days", key: "late" },
          { label: "Absent Days", key: "absent" },
          { label: "Leave Days", key: "leave" },
          { label: "Work Duration", key: "work" },
          { label: "Overtime", key: "ot" },
          { label: "Attendance Rate %", key: "rate" },
        ],
        rows: [...deptRows, ...brRows],
      });
    } else if (activeTab === "monthly_sheet") {
      const days = monthlySheetData.days || [];
      const columns = [
        { label: "Employee Code", value: (r) => r.employee_code || "" },
        { label: "Employee Name", value: (r) => r.employee_name || "" },
        { label: "Department", value: (r) => r.department_name || "" },
        ...days.map((d) => ({
          label: `${String(d.day).padStart(2, "0")} ${d.weekday}`,
          value: (r) => r.daily?.[d.date] || "-",
        })),
        { label: "Present", value: (r) => r.totals?.present ?? 0 },
        { label: "Late", value: (r) => r.totals?.late ?? 0 },
        { label: "Absent", value: (r) => r.totals?.absent ?? 0 },
        { label: "Work", value: (r) => formatDurationMinutes(r.totals?.total_work_minutes, "0m") },
        { label: "Attendance %", value: (r) => `${r.totals?.attendance_rate_pct ?? 0}%` },
      ];
      exportRowsToCsv({
        filename: `monthly-muster-${musterYear}-${String(musterMonth).padStart(2, "0")}.csv`,
        columns,
        rows: monthlySheetData.rows || [],
      });
    } else if (activeTab === "punch_exceptions") {
      exportRowsToCsv({
        filename: `missing-checkouts-${suffix}.csv`,
        columns: [
          { label: "Date", value: (r) => r.attendance_date || "" },
          { label: "Employee Code", value: (r) => r.employee_code || "" },
          { label: "Employee Name", value: (r) => r.employee_name || "" },
          { label: "Department", value: (r) => r.department_name || "" },
          { label: "Branch", value: (r) => r.branch_name || "" },
          { label: "Check In (12h)", value: (r) => (r.check_in_time ? formatTime12h(r.check_in_time) : "") },
          { label: "Check In (24h)", value: (r) => (r.check_in_time ? formatTime24h(r.check_in_time) : "") },
          { label: "Late (mins)", value: (r) => r.late_minutes ?? 0 },
          { label: "Remarks", value: (r) => r.remarks || "" },
        ],
        rows: punchExceptionsData.missing_checkouts || [],
      });
    }
    toast.success("CSV report downloaded.");
  };

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Employee Attendance Reports"
        subtitle="Audit employee-wise attendance rates, daily check-in/out registers (12h & 24h), overtime exceptions, muster rolls, and export CSV sheets."
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2 print:hidden">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={summaryQuery.isFetching || currentQuery?.isFetching}
              onClick={handleRefresh}
            />
            <Button
              variant="outline"
              size="sm"
              icon={LayoutDashboard}
              onClick={() => navigate(ROUTES.EMPLOYEE_DASHBOARD)}
            >
              Employee Dashboard
            </Button>
            <Button variant="outline" size="sm" icon={Printer} onClick={() => window.print()}>
              Print
            </Button>
            <Button variant="clip-six" size="sm" icon={Download} onClick={handleExportCsv}>
              Export CSV
            </Button>
          </div>
        }
      />

      {/* Period Summary KPI Strip */}
      <ReportSummaryStrip summary={summaryData} />

      {/* Report Tab Switcher + Filters */}
      <div className="rounded-2xl border border-base-300/80 bg-base-100 p-4 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SlidingTabs
            variant="pill"
            size="sm"
            activeTab={activeTab}
            onChange={(nextTab) => {
              setActiveTab(nextTab);
              setPage(1);
            }}
            tabs={REPORT_TABS}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-base-200/80">
          {activeTab !== "department_branch" && (
            <EmployeeSearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search staff, code, branch..."
              className="w-full sm:w-64"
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
                setDepartmentFilter("");
                setPage(1);
              }}
              options={companyOptions}
            />
          )}

          {effectiveBranchCompanyId && (
            <MasterFilterDropdown
              label="Branch"
              icon={GitBranch}
              value={branchFilter}
              onChange={(val) => {
                setBranchFilter(val);
                setPage(1);
              }}
              options={branchOptions}
              searchable={branchOptions.length > 6}
            />
          )}

          <MasterFilterDropdown
            label="Department"
            icon={Building2}
            value={departmentFilter}
            onChange={(val) => {
              setDepartmentFilter(val);
              setPage(1);
            }}
            options={departmentOptions}
            searchable={departmentOptions.length > 6}
          />

          {activeTab !== "department_branch" && (
            <>
              <MasterFilterDropdown
                label="Shift"
                icon={Clock}
                value={shiftFilter}
                onChange={(val) => {
                  setShiftFilter(val);
                  setPage(1);
                }}
                options={shiftOptions}
              />

              <MasterFilterDropdown
                label="Employee"
                icon={Users}
                value={employeeFilter}
                onChange={(val) => {
                  setEmployeeFilter(val);
                  setPage(1);
                }}
                options={employeeOptions}
                searchable={employeeOptions.length > 6}
              />
            </>
          )}

          {activeTab === "daily_register" && (
            <MasterFilterDropdown
              label="Status"
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              options={statusFilterOptions}
            />
          )}

          {activeTab === "late_overtime" && (
            <MasterFilterDropdown
              label="Exception"
              value={exceptionType}
              onChange={(val) => {
                setExceptionType(val || "all");
                setPage(1);
              }}
              options={[
                { value: "all", label: "All Exceptions" },
                { value: "late", label: "Late Arrivals" },
                { value: "overtime", label: "Overtime Worked" },
                { value: "early_departure", label: "Early Departures" },
              ]}
            />
          )}

          {activeTab !== "monthly_sheet" && (
            <DateRangePicker
              fromDate={fromDate}
              toDate={toDate}
              onChange={({ fromDate: nextFrom, toDate: nextTo }) => {
                setFromDate(nextFrom);
                setToDate(nextTo);
                setPage(1);
              }}
              placeholder="Date Range"
            />
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-500/10 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {anyError && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-700 text-xs font-medium flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Unable to load attendance report data. Please verify backend status and retry.
          </span>
          <Button variant="outline" size="xs" onClick={handleRefresh}>
            Retry
          </Button>
        </div>
      )}

      {/* Report Content */}
      <AnimatedTabContent activeTab={activeTab}>
        {activeTab === "employee_summary" && (
          <EmployeeSummaryReportTable
            rows={empSummaryData.employees || []}
            loading={empSummaryQuery.isLoading}
          />
        )}

        {activeTab === "daily_register" && (
          <DailyRegisterReportTable
            rows={dailyRegisterData.records || []}
            loading={dailyRegisterQuery.isLoading}
          />
        )}

        {activeTab === "late_overtime" && (
          <LateOvertimeReportTable
            rows={lateOvertimeData.records || []}
            loading={lateOvertimeQuery.isLoading}
          />
        )}

        {activeTab === "department_branch" && (
          <DepartmentBranchSummaryView
            departments={deptBranchData.departments || []}
            branches={deptBranchData.branches || []}
            loading={deptBranchQuery.isLoading}
          />
        )}

        {activeTab === "monthly_sheet" && (
          <MonthlyMusterRollView
            sheet={monthlySheetData}
            month={musterMonth}
            year={musterYear}
            loading={monthlySheetQuery.isLoading}
            onPrevMonth={() => {
              if (musterMonth === 1) {
                setMusterMonth(12);
                setMusterYear((y) => y - 1);
              } else {
                setMusterMonth((m) => m - 1);
              }
            }}
            onNextMonth={() => {
              if (musterMonth === 12) {
                setMusterMonth(1);
                setMusterYear((y) => y + 1);
              } else {
                setMusterMonth((m) => m + 1);
              }
            }}
          />
        )}

        {activeTab === "punch_exceptions" && (
          <PunchExceptionsReportTable
            sourceBreakdown={punchExceptionsData.source_breakdown || []}
            missingCheckouts={punchExceptionsData.missing_checkouts || []}
            loading={punchExceptionsQuery.isLoading}
          />
        )}
      </AnimatedTabContent>

      {activePagination && Number(activePagination.total || 0) > 0 && (
        <Pagination
          currentPage={Number(activePagination.page) || page}
          totalPages={Number(activePagination.totalPages) || 1}
          totalItems={Number(activePagination.total) || 0}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}
