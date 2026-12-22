import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Users,
  UserCheck,
  Clock,
  Wallet,
  RefreshCw,
  FileBarChart2,
  UserPlus,
  Building,
  Building2,
  GitBranch,
  X,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../../common/components/ui/date/index.js";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useEmployeeFilterLookups } from "../../shared/hooks/useEmployeeFilterLookups.js";
import {
  canUserSelectCompany,
  extractEntity,
  formatCurrencyINR,
  formatDate,
  formatDurationMinutes,
} from "../../shared/utils/employeeHelper.js";
import { useEmployeeDashboardOverview } from "../hooks/useEmployeeDashboard.js";
import {
  AttendanceTrendCard,
  HrAlertsCard,
  TodayAttendancePulseCard,
  WorkforceBreakdownCard,
} from "../components/index.js";

const toLocalIso = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export default function EmployeeDashboardPage() {
  const navigate = useNavigate();
  const currentUser = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(currentUser);
  const userCompanyId = currentUser?.companyId || currentUser?.company_id || "";

  const [companyFilter, setCompanyFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [trendDays, setTrendDays] = useState(30);

  const {
    activeCompanyScope,
    effectiveBranchCompanyId,
    companyOptions,
    branchOptions,
    departmentOptions,
  } = useEmployeeFilterLookups({
    canSelectCompany,
    companyFilter,
    userCompanyId,
  });

  const overviewParams = useMemo(
    () => ({
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(departmentFilter ? { department_id: Number(departmentFilter) } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
      days: trendDays,
      limit: 10,
      timezone: "Asia/Kolkata",
    }),
    [activeCompanyScope, branchFilter, departmentFilter, fromDate, toDate, trendDays]
  );

  const {
    data: overviewResp,
    isFetching,
    isError,
    refetch,
  } = useEmployeeDashboardOverview(overviewParams);

  const overview = useMemo(() => extractEntity(overviewResp) || {}, [overviewResp]);
  const kpis = useMemo(() => overview.kpis || {}, [overview]);
  const workforce = kpis.workforce || {};
  const todayStats = kpis.today || {};
  const periodStats = kpis.period || {};
  const payroll = kpis.payroll || {};
  const compliance = kpis.compliance || {};
  const charts = overview.charts || {};
  const livePulse = overview.live_pulse || {};
  const alerts = overview.alerts || {};

  const todayStr = toLocalIso();
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  const weekStartStr = toLocalIso(weekStart);
  const nowDate = new Date();
  const monthStartStr = toLocalIso(new Date(nowDate.getFullYear(), nowDate.getMonth(), 1));

  const activePreset =
    !fromDate && !toDate
      ? "month_default"
      : fromDate === todayStr && toDate === todayStr
      ? "today"
      : fromDate === weekStartStr && toDate === todayStr
      ? "7d"
      : fromDate === monthStartStr && toDate === todayStr
      ? "month"
      : "";

  const applyQuickRange = (id) => {
    if (id === "today") {
      setFromDate(todayStr);
      setToDate(todayStr);
      setTrendDays(7);
    } else if (id === "7d") {
      setFromDate(weekStartStr);
      setToDate(todayStr);
      setTrendDays(7);
    } else if (id === "month") {
      setFromDate(monthStartStr);
      setToDate(todayStr);
      setTrendDays(30);
    } else {
      setFromDate("");
      setToDate("");
      setTrendDays(30);
    }
  };

  const hasFilters = Boolean(
    companyFilter || branchFilter || departmentFilter || fromDate || toDate
  );

  const handleRefresh = async () => {
    await refetch();
    toast.success("Employee dashboard refreshed.");
  };

  const kpiCards = [
    {
      label: "Active Workforce",
      icon: Users,
      iconClass: "bg-indigo-500/12 border-indigo-500/20 text-indigo-600",
      value: workforce.active_employees ?? 0,
      badge: `${workforce.total_employees ?? 0} total`,
      footer: `${workforce.permanent_count ?? 0} permanent · ${
        workforce.probation_count ?? 0
      } probation · +${workforce.joined_this_month ?? 0} joined MTD`,
      onClick: () => navigate(ROUTES.EMPLOYEES),
    },
    {
      label: `Today (${formatDate(kpis.reference_date || todayStr)})`,
      icon: UserCheck,
      iconClass: "bg-emerald-500/12 border-emerald-500/20 text-emerald-600",
      value: `${todayStats.attendance_rate_pct ?? 0}%`,
      badge: `${todayStats.working_count ?? 0} / ${todayStats.roster_count ?? 0} present`,
      footer: `${todayStats.checked_in_count ?? 0} checked in · ${
        todayStats.pending_check_out_count ?? 0
      } open out · ${todayStats.late_count ?? 0} late`,
      onClick: () => navigate(ROUTES.ATTENDANCE),
    },
    {
      label: "Period Work & Overtime",
      icon: Clock,
      iconClass: "bg-amber-500/12 border-amber-500/20 text-amber-600",
      value: formatDurationMinutes(periodStats.total_work_minutes ?? 0),
      badge: `OT ${formatDurationMinutes(periodStats.total_overtime_minutes ?? 0)}`,
      footer: `Rate ${periodStats.attendance_rate_pct ?? 0}% · Punctuality ${
        periodStats.punctuality_rate_pct ?? 0
      }% · Late ${formatDurationMinutes(periodStats.total_late_minutes ?? 0)}`,
      onClick: () => navigate(ROUTES.EMPLOYEE_ATTENDANCE_REPORTS),
    },
    {
      label: "Est. Monthly Net Payroll",
      icon: Wallet,
      iconClass: "bg-violet-500/12 border-violet-500/20 text-violet-600",
      value: formatCurrencyINR(payroll.estimated_monthly_net ?? 0),
      badge: `${payroll.salaried_employees_count ?? 0} salaried`,
      footer: `Gross ${formatCurrencyINR(payroll.estimated_monthly_gross ?? 0)} · Avg ${formatCurrencyINR(
        payroll.average_monthly_net ?? 0
      )}`,
      onClick: () => navigate(ROUTES.EMPLOYEE_SALARY_HISTORY),
    },
  ];

  const todayPillItems = [
    {
      label: "Present (On Time)",
      count: todayStats.present_count ?? 0,
      tone: "bg-emerald-500/10 border-emerald-500/25 text-emerald-700",
    },
    {
      label: "Late",
      count: todayStats.late_count ?? 0,
      tone: "bg-amber-500/10 border-amber-500/25 text-amber-700",
    },
    {
      label: "Half Day",
      count: todayStats.half_day_count ?? 0,
      tone: "bg-violet-500/10 border-violet-500/25 text-violet-700",
    },
    {
      label: "Pending Check-Out",
      count: todayStats.pending_check_out_count ?? 0,
      tone: "bg-sky-500/10 border-sky-500/25 text-sky-700",
    },
    {
      label: "Not Checked In",
      count: todayStats.not_checked_in_count ?? 0,
      tone: "bg-base-200 border-base-300 text-base-content/80",
    },
    {
      label: "Absent / Leave",
      count: (todayStats.absent_count ?? 0) + (todayStats.leave_count ?? 0),
      tone: "bg-rose-500/10 border-rose-500/25 text-rose-700",
    },
  ];

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Employee & HR Dashboard"
        subtitle="Real-time workforce headcount, today check-in/out pulse, department breakdown, payroll cost, and compliance alerts."
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={handleRefresh}
            />
            <Button
              variant="outline"
              size="sm"
              icon={FileBarChart2}
              onClick={() => navigate(ROUTES.EMPLOYEE_ATTENDANCE_REPORTS)}
            >
              Attendance Reports
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={CalendarDays}
              onClick={() => navigate(ROUTES.ATTENDANCE)}
            >
              Daily Attendance
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={UserPlus}
              onClick={() => navigate(ROUTES.EMPLOYEE_NEW)}
            >
              Add Employee
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="rounded-2xl border border-base-300/80 bg-base-100 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setBranchFilter("");
                setDepartmentFilter("");
              }}
              options={companyOptions}
            />
          )}

          {effectiveBranchCompanyId && (
            <MasterFilterDropdown
              label="Branch"
              icon={GitBranch}
              value={branchFilter}
              onChange={setBranchFilter}
              options={branchOptions}
              searchable={branchOptions.length > 6}
            />
          )}

          <MasterFilterDropdown
            label="Department"
            icon={Building2}
            value={departmentFilter}
            onChange={setDepartmentFilter}
            options={departmentOptions}
            searchable={departmentOptions.length > 6}
          />

          <DateRangePicker
            fromDate={fromDate}
            toDate={toDate}
            onChange={({ fromDate: nextFrom, toDate: nextTo }) => {
              setFromDate(nextFrom);
              setToDate(nextTo);
            }}
            placeholder="Report Period"
          />

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setCompanyFilter("");
                setBranchFilter("");
                setDepartmentFilter("");
                setFromDate("");
                setToDate("");
                setTrendDays(30);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>

        <SlidingTabs
          variant="pill"
          size="xs"
          activeTab={activePreset}
          onChange={applyQuickRange}
          tabs={[
            { id: "month_default", label: "Month to Date" },
            { id: "today", label: "Today" },
            { id: "7d", label: "7 Days" },
            { id: "month", label: "This Month" },
          ]}
        />
      </div>

      {isError && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-700 text-xs font-medium flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Unable to load employee dashboard analytics. Please verify backend status and retry.
          </span>
          <Button variant="outline" size="xs" onClick={handleRefresh}>
            Retry
          </Button>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="rounded-3xl border border-base-300/80 bg-base-100 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-primary/40 hover:shadow-md transition-all text-left w-full cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                  {card.label}
                </span>
                <div
                  className={`w-9 h-9 rounded-2xl border flex items-center justify-center shrink-0 ${card.iconClass}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl font-black tracking-tight text-base-content tabular-nums">
                  {card.value}
                </span>
                <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-lg tabular-nums">
                  {card.badge}
                </span>
              </div>
              <p className="text-[11.5px] text-base-content/60 mt-2 truncate">{card.footer}</p>
            </button>
          );
        })}
      </div>

      {/* Today Status Breakdown Strip */}
      <div className="rounded-2xl border border-base-300/80 bg-base-100 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-base-content/75">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Today&apos;s Roster Breakdown</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {todayPillItems.map((item) => (
            <div
              key={item.label}
              className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold tabular-nums ${item.tone}`}
            >
              {item.label}: {item.count}
            </div>
          ))}
        </div>
      </div>

      {/* Trend + Workforce Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <AttendanceTrendCard
            data={charts.attendance_trend || []}
            days={trendDays}
            onDaysChange={(d) => {
              setTrendDays(d);
              setFromDate("");
              setToDate("");
            }}
            periodSummary={periodStats}
            loading={isFetching}
          />
        </div>
        <div className="lg:col-span-5">
          <WorkforceBreakdownCard
            departments={charts.departments_breakdown || []}
            branches={charts.branches_breakdown || []}
            shifts={charts.shifts_breakdown || []}
          />
        </div>
      </div>

      {/* Live Check-In/Out Pulse + HR Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6">
          <TodayAttendancePulseCard livePulse={livePulse} />
        </div>
        <div className="lg:col-span-6">
          <HrAlertsCard alerts={alerts} compliance={compliance} />
        </div>
      </div>
    </div>
  );
}
