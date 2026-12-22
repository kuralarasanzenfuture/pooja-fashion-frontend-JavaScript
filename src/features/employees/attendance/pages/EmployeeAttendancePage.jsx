import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  UserCheck,
  Fingerprint,
  Plus,
  RefreshCw,
  Users,
  CalendarOff,
  Cpu,
  Clock,
  CheckCircle2,
  Timer,
  AlertCircle,
  MapPin,
  Building,
  ArrowUpDown,
  Table as TableIcon,
  LayoutGrid,
  LogIn,
  LogOut,
  X,
  CalendarDays,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useBranchesLookup } from "../../../customers/hooks/useBranchesLookup.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useAllEmployees } from "../../staff/hooks/useEmployees.js";
import { useAllDepartments } from "../../departments/hooks/useDepartments.js";
import { useAllEmployeeShifts } from "../../shifts/hooks/useEmployeeShifts.js";
import {
  useEmployeeAttendance,
  useAllEmployeeAttendance,
  useEmployeeAttendanceStats,
  useDailyAttendanceSummary,
  useDailyAttendanceQueues,
  useCreateAttendance,
  useBulkMarkAttendance,
  useManualLeaveOrHoliday,
  useUpdateAttendance,
  useDeleteAttendance,
  useManualCheckIn,
  useManualCheckOut,
} from "../hooks/useEmployeeAttendance.js";
import {
  useEmployeeAttendanceLogs,
  useEmployeeAttendanceLogStats,
  usePunchAttendance,
  useSyncDevicePunchLogs,
  useDeleteAttendanceLog,
} from "../hooks/useEmployeeAttendanceLogs.js";
import {
  ATTENDANCE_EVENTS,
  ATTENDANCE_EVENT_META,
  ATTENDANCE_SOURCES,
  ATTENDANCE_SOURCE_META,
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_META,
  canUserSelectCompany,
  extractList,
  extractEmployeeError,
  formatDate,
  formatDurationMinutes,
  formatTimeBoth,
} from "../../shared/utils/employeeHelper.js";
import {
  EmployeeSearchBar,
  EmployeeStatCard,
  EmployeeDeleteModal,
} from "../../shared/components/EmployeeSharedUI.jsx";
import {
  AttendanceFormModal,
  BulkAttendanceModal,
  ManualLeaveHolidayModal,
  AttendanceDetailsModal,
  AttendanceTable,
  AttendanceCardsView,
  QuickPunchModal,
  DeviceSyncModal,
  AttendanceLogsTable,
  DailyRegisterBanner,
  AttendanceMatrix,
  DailyCheckInOutModal,
} from "../components/index.js";

const pad2 = (n) => String(n).padStart(2, "0");

const addDaysIso = (isoStr, deltaDays) => {
  const dt = new Date(`${isoStr}T00:00:00`);
  dt.setDate(dt.getDate() + deltaDays);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
};

const getMondayIso = (isoStr) => {
  const dt = new Date(`${isoStr}T00:00:00`);
  const day = dt.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
};

const formatWeekRangeLabel = (weekStartIso) => {
  const start = new Date(`${weekStartIso}T00:00:00`);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const startTxt = start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const endTxt = end.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${startTxt} – ${endTxt}`;
};

const todayIstIso = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export default function EmployeeAttendancePage({ defaultTab = "attendance" }) {
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";
  const todayIso = useMemo(() => todayIstIso(), []);

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [companyFilter, setCompanyFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");

  // Daily Attendance specific filters
  const [registerDate, setRegisterDate] = useState(todayIso);
  const [filterByRegisterDate, setFilterByRegisterDate] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [shiftFilter, setShiftFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [attSortBy, setAttSortBy] = useState("attendance_date");
  const [attSortOrder, setAttSortOrder] = useState("desc");
  const [viewMode, setViewMode] = useState("matrix");

  // Matrix calendar state
  const [matrixViewMode, setMatrixViewMode] = useState("monthly");
  const [matrixDate, setMatrixDate] = useState(todayIso);
  const [matrixMonth, setMatrixMonth] = useState(() => Number(todayIso.slice(5, 7)));
  const [matrixYear, setMatrixYear] = useState(() => Number(todayIso.slice(0, 4)));
  const [matrixWeekStart, setMatrixWeekStart] = useState(() => getMondayIso(todayIso));
  const [departmentFilter, setDepartmentFilter] = useState("");

  // Punch Logs specific filters
  const [eventFilter, setEventFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [logSortBy, setLogSortBy] = useState("event_time");
  const [logSortOrder, setLogSortOrder] = useState("desc");

  // Modals
  const [attModal, setAttModal] = useState({
    open: false,
    data: null,
    fixedEmployee: null,
    date: "",
  });
  const [checkInOutModal, setCheckInOutModal] = useState({
    open: false,
    mode: "check_in",
    item: null,
    date: "",
  });
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [punchModalOpen, setPunchModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [detailsTarget, setDetailsTarget] = useState(null);
  const [deleteAttTarget, setDeleteAttTarget] = useState(null);
  const [deleteLogTarget, setDeleteLogTarget] = useState(null);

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

  const { data: branchesResp } = useBranchesLookup(activeCompanyScope, {
    enabled: Boolean(activeCompanyScope),
  });
  const allBranches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);
  const branchOptions = useMemo(
    () => [
      { value: "", label: "All Branches" },
      ...allBranches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branchName || `Branch #${b.id}`,
      })),
    ],
    [allBranches]
  );

  const { data: shiftsResp } = useAllEmployeeShifts(
    activeCompanyScope ? { company_id: activeCompanyScope } : {}
  );
  const allShifts = useMemo(() => extractList(shiftsResp, ["shifts"]), [shiftsResp]);
  const shiftOptions = useMemo(
    () => [
      { value: "", label: "All Shifts" },
      ...allShifts.map((s) => ({
        value: String(s.id),
        label: `${s.shift_name} (${s.shift_code})`,
      })),
    ],
    [allShifts]
  );

  const { data: deptResp } = useAllDepartments(
    activeCompanyScope ? { company_id: activeCompanyScope, status: "active" } : { status: "active" },
    { enabled: activeTab === "attendance" && viewMode === "matrix" }
  );
  const allDepartments = useMemo(() => extractList(deptResp, ["departments"]), [deptResp]);

  const { data: empResp, isLoading: loadingEmployees } = useAllEmployees(
    activeCompanyScope ? { company_id: activeCompanyScope } : {}
  );
  const allEmployees = useMemo(() => extractList(empResp, ["employees"]), [empResp]);
  const employeeOptions = useMemo(
    () => [
      { value: "", label: "All Employees" },
      ...allEmployees.map((e) => ({
        value: String(e.id),
        label: `${e.full_name || e.first_name} (${e.employee_code})`,
      })),
    ],
    [allEmployees]
  );

  const attQueryParams = useMemo(() => {
    const p = {
      page,
      limit,
      search: search.trim() || undefined,
      branch_id: branchFilter ? Number(branchFilter) : undefined,
      employee_id: employeeFilter ? Number(employeeFilter) : undefined,
      shift_id: shiftFilter ? Number(shiftFilter) : undefined,
      attendance_status: statusFilter || undefined,
      attendance_date: filterByRegisterDate ? registerDate : undefined,
      from_date: !filterByRegisterDate && fromDate ? fromDate : undefined,
      to_date: !filterByRegisterDate && toDate ? toDate : undefined,
      sort_by: attSortBy,
      sort_order: attSortOrder,
    };
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [
    page,
    limit,
    search,
    branchFilter,
    employeeFilter,
    shiftFilter,
    statusFilter,
    filterByRegisterDate,
    registerDate,
    fromDate,
    toDate,
    attSortBy,
    attSortOrder,
    canSelectCompany,
    companyFilter,
    userCompanyId,
  ]);

  const logQueryParams = useMemo(() => {
    const p = {
      page,
      limit,
      search: search.trim() || undefined,
      branch_id: branchFilter ? Number(branchFilter) : undefined,
      employee_id: employeeFilter ? Number(employeeFilter) : undefined,
      attendance_event: eventFilter || undefined,
      attendance_source: sourceFilter || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      sort_by: logSortBy,
      sort_order: logSortOrder,
    };
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [
    page,
    limit,
    search,
    branchFilter,
    employeeFilter,
    eventFilter,
    sourceFilter,
    fromDate,
    toDate,
    logSortBy,
    logSortOrder,
    canSelectCompany,
    companyFilter,
    userCompanyId,
  ]);

  const sharedStatsParams = useMemo(() => {
    const p = {
      branch_id: branchFilter ? Number(branchFilter) : undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
    };
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [branchFilter, fromDate, toDate, canSelectCompany, companyFilter, userCompanyId]);

  const dailyParams = useMemo(() => {
    const p = {
      attendance_date: registerDate,
      branch_id: branchFilter ? Number(branchFilter) : undefined,
    };
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [registerDate, branchFilter, canSelectCompany, companyFilter, userCompanyId]);

  const {
    data: attResp,
    isLoading: loadingAtt,
    isFetching: fetchingAtt,
    refetch: refetchAtt,
  } = useEmployeeAttendance(attQueryParams, { enabled: activeTab === "attendance" });
  const { data: attStatsResp } = useEmployeeAttendanceStats(sharedStatsParams, {
    enabled: activeTab === "attendance",
  });
  const {
    data: dailyResp,
    isLoading: loadingDaily,
    refetch: refetchDaily,
  } = useDailyAttendanceSummary(dailyParams, {
    enabled: activeTab === "attendance" && viewMode !== "matrix",
  });

  const matrixRange = useMemo(() => {
    if (matrixViewMode === "daily") {
      return { from_date: matrixDate, to_date: matrixDate };
    }
    if (matrixViewMode === "weekly") {
      return {
        from_date: matrixWeekStart,
        to_date: addDaysIso(matrixWeekStart, 6),
      };
    }
    const lastDay = new Date(matrixYear, matrixMonth, 0).getDate();
    return {
      from_date: `${matrixYear}-${pad2(matrixMonth)}-01`,
      to_date: `${matrixYear}-${pad2(matrixMonth)}-${pad2(lastDay)}`,
    };
  }, [matrixViewMode, matrixDate, matrixWeekStart, matrixMonth, matrixYear]);

  const matrixAttParams = useMemo(() => {
    const p = {
      from_date: matrixRange.from_date,
      to_date: matrixRange.to_date,
      branch_id: branchFilter ? Number(branchFilter) : undefined,
    };
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [matrixRange, branchFilter, canSelectCompany, companyFilter, userCompanyId]);

  const {
    data: matrixAttResp,
    isLoading: loadingMatrixAtt,
    isFetching: fetchingMatrixAtt,
    refetch: refetchMatrixAtt,
  } = useAllEmployeeAttendance(matrixAttParams, {
    enabled: activeTab === "attendance" && viewMode === "matrix",
  });

  const dailyQueuesParams = useMemo(() => {
    const p = {
      attendance_date: matrixDate,
      branch_id: branchFilter ? Number(branchFilter) : undefined,
      department_id: departmentFilter ? Number(departmentFilter) : undefined,
    };
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [matrixDate, branchFilter, departmentFilter, canSelectCompany, companyFilter, userCompanyId]);

  const {
    data: dailyQueuesResp,
    isLoading: loadingDailyQueues,
    isFetching: fetchingDailyQueues,
    refetch: refetchDailyQueues,
  } = useDailyAttendanceQueues(dailyQueuesParams, {
    enabled: activeTab === "attendance" && viewMode === "matrix" && matrixViewMode === "daily",
  });

  const dailyQueuesData = dailyQueuesResp?.data || dailyQueuesResp || null;

  const manualCheckInMut = useManualCheckIn();
  const manualCheckOutMut = useManualCheckOut();

  const handleCheckInOutSubmit = async (payload) => {
    const isOut = checkInOutModal.mode === "check_out";
    try {
      const res = isOut
        ? await manualCheckOutMut.mutateAsync({ ...payload, attendance_source: "manual" })
        : await manualCheckInMut.mutateAsync({ ...payload, attendance_source: "manual" });
      const rec = res?.data || res || {};
      toast.success(
        isOut
          ? `${rec.employee_name || "Employee"} checked out manually${
              rec.check_out_time ? ` at ${formatTimeBoth(rec.check_out_time)}` : ""
            }.`
          : `${rec.employee_name || "Employee"} checked in manually${
              rec.check_in_time ? ` at ${formatTimeBoth(rec.check_in_time)}` : ""
            }.`
      );
      refetchDailyQueues();
      refetchMatrixAtt();
      refetchAtt();
      refetchDaily();
      return true;
    } catch (err) {
      toast.error(
        extractEmployeeError(
          err,
          isOut ? "Failed to record manual check-out." : "Failed to record manual check-in."
        )
      );
      return false;
    }
  };

  const matrixAttRecords = useMemo(
    () => extractList(matrixAttResp, ["attendance", "records"]),
    [matrixAttResp]
  );

  const matrixEmployees = useMemo(() => {
    const recordEmpIds = new Set(matrixAttRecords.map((r) => String(r.employee_id)));
    return allEmployees.filter(
      (e) => e.employment_status === "active" || recordEmpIds.has(String(e.id))
    );
  }, [allEmployees, matrixAttRecords]);

  const handleMatrixPrev = () => {
    if (matrixViewMode === "daily") {
      const next = addDaysIso(matrixDate, -1);
      setMatrixDate(next);
      setMatrixMonth(Number(next.slice(5, 7)));
      setMatrixYear(Number(next.slice(0, 4)));
      return;
    }
    if (matrixViewMode === "weekly") {
      const next = addDaysIso(matrixWeekStart, -7);
      setMatrixWeekStart(next);
      setMatrixMonth(Number(next.slice(5, 7)));
      setMatrixYear(Number(next.slice(0, 4)));
      return;
    }
    if (matrixMonth === 1) {
      setMatrixMonth(12);
      setMatrixYear((y) => y - 1);
    } else {
      setMatrixMonth((m) => m - 1);
    }
  };

  const handleMatrixNext = () => {
    if (matrixViewMode === "daily") {
      const next = addDaysIso(matrixDate, 1);
      setMatrixDate(next);
      setMatrixMonth(Number(next.slice(5, 7)));
      setMatrixYear(Number(next.slice(0, 4)));
      return;
    }
    if (matrixViewMode === "weekly") {
      const next = addDaysIso(matrixWeekStart, 7);
      setMatrixWeekStart(next);
      setMatrixMonth(Number(next.slice(5, 7)));
      setMatrixYear(Number(next.slice(0, 4)));
      return;
    }
    if (matrixMonth === 12) {
      setMatrixMonth(1);
      setMatrixYear((y) => y + 1);
    } else {
      setMatrixMonth((m) => m + 1);
    }
  };

  const handleMatrixToday = () => {
    setMatrixDate(todayIso);
    setMatrixWeekStart(getMondayIso(todayIso));
    setMatrixMonth(Number(todayIso.slice(5, 7)));
    setMatrixYear(Number(todayIso.slice(0, 4)));
  };

  const handleMatrixCellClick = (employee, dateStr, existingRecord) => {
    if (existingRecord) {
      setAttModal({
        open: true,
        data: existingRecord,
        fixedEmployee: null,
        date: dateStr,
      });
    } else {
      setAttModal({
        open: true,
        data: null,
        fixedEmployee: employee,
        date: dateStr,
      });
    }
  };

  const {
    data: logsResp,
    isLoading: loadingLogs,
    isFetching: fetchingLogs,
    refetch: refetchLogs,
  } = useEmployeeAttendanceLogs(logQueryParams, { enabled: activeTab === "logs" });
  const { data: logStatsResp } = useEmployeeAttendanceLogStats(sharedStatsParams, {
    enabled: activeTab === "logs",
  });

  const createAttMut = useCreateAttendance();
  const updateAttMut = useUpdateAttendance();
  const bulkMut = useBulkMarkAttendance();
  const manualMut = useManualLeaveOrHoliday();
  const deleteAttMut = useDeleteAttendance();

  const punchMut = usePunchAttendance();
  const syncMut = useSyncDevicePunchLogs();
  const deleteLogMut = useDeleteAttendanceLog();

  const attendanceRecords = useMemo(
    () => extractList(attResp, ["attendance", "records"]),
    [attResp]
  );
  const attMeta = attResp?.meta || { page: 1, limit, total: attendanceRecords.length, totalPages: 1 };
  const attStats = attStatsResp?.data || attStatsResp || {};
  const dailyData = dailyResp?.data || dailyResp || {};
  const dailySummary = dailyData.summary || {};

  const logs = useMemo(() => extractList(logsResp, ["logs"]), [logsResp]);
  const logMeta = logsResp?.meta || { page: 1, limit, total: logs.length, totalPages: 1 };
  const logStats = logStatsResp?.data || logStatsResp || {};

  const activeFiltersCount = [
    search.trim(),
    branchFilter,
    employeeFilter,
    canSelectCompany ? companyFilter : "",
    fromDate,
    toDate,
    activeTab === "attendance" ? statusFilter : eventFilter,
    activeTab === "attendance" ? shiftFilter : sourceFilter,
    activeTab === "attendance" && filterByRegisterDate ? "regDate" : "",
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setBranchFilter("");
    setEmployeeFilter("");
    setStatusFilter("");
    setShiftFilter("");
    setEventFilter("");
    setSourceFilter("");
    setFromDate("");
    setToDate("");
    setFilterByRegisterDate(false);
    if (canSelectCompany) setCompanyFilter("");
    setPage(1);
  };

  const handleSaveAttendance = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateAttMut.mutateAsync({ id: attModal.data.id, data: payload });
        toast.success("Attendance record updated and recalculated.");
      } else {
        await createAttMut.mutateAsync(payload);
        toast.success("Attendance recorded successfully.");
      }
      refetchAtt();
      refetchDaily();
      refetchMatrixAtt();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save attendance."));
      return false;
    }
  };

  const handleBulkSubmit = async (payload) => {
    try {
      const res = await bulkMut.mutateAsync(payload);
      const saved = extractList(res, ["attendance", "records"]);
      toast.success(`Saved ${saved.length || payload.records.length} attendance record(s).`);
      refetchAtt();
      refetchDaily();
      refetchMatrixAtt();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save bulk attendance."));
      return false;
    }
  };

  const handleManualEntrySubmit = async (payload) => {
    try {
      const res = await manualMut.mutateAsync(payload);
      const saved = extractList(res, ["attendance", "records"]);
      toast.success(`Applied ${payload.attendance_status} to ${saved.length} day record(s).`);
      refetchAtt();
      refetchDaily();
      refetchMatrixAtt();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save leave/holiday entry."));
      return false;
    }
  };

  const handlePunchSubmit = async (payload) => {
    try {
      await punchMut.mutateAsync(payload);
      toast.success("Attendance punch recorded & synced.");
      refetchLogs();
      refetchAtt();
      refetchDaily();
      refetchMatrixAtt();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to record punch event."));
      return false;
    }
  };

  const handleDeviceSyncSubmit = async (payload) => {
    try {
      const res = await syncMut.mutateAsync(payload);
      const d = res?.data || res || {};
      toast.success(
        `Synced ${d.inserted_count ?? payload.logs.length} log(s)${d.skipped_count ? ` (${d.skipped_count} duplicate skipped)` : ""
        }.`
      );
      refetchLogs();
      refetchAtt();
      refetchDaily();
      refetchMatrixAtt();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to sync device punch batch."));
      return false;
    }
  };

  const handleDeleteAttendanceConfirm = async () => {
    if (!deleteAttTarget) return;
    try {
      await deleteAttMut.mutateAsync(deleteAttTarget.id);
      toast.success("Attendance record deleted.");
      setDeleteAttTarget(null);
      refetchAtt();
      refetchDaily();
      refetchMatrixAtt();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete attendance record."));
    }
  };

  const handleDeleteLogConfirm = async () => {
    if (!deleteLogTarget) return;
    try {
      await deleteLogMut.mutateAsync(deleteLogTarget.id);
      toast.success("Punch log removed and daily attendance recalculated.");
      setDeleteLogTarget(null);
      refetchLogs();
      refetchAtt();
      refetchDaily();
      refetchMatrixAtt();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete punch log."));
    }
  };

  const effectiveDefaultCompanyId =
    companyFilter || (canSelectCompany && companies.length === 1 ? String(companies[0].id) : "");

  const isMatrixView = activeTab === "attendance" && viewMode === "matrix";

  const isRefreshing =
    activeTab === "attendance"
      ? viewMode === "matrix"
        ? (fetchingMatrixAtt && !loadingMatrixAtt) ||
        (matrixViewMode === "daily" && fetchingDailyQueues && !loadingDailyQueues)
        : fetchingAtt && !loadingAtt
      : fetchingLogs && !loadingLogs;

  const currentMeta = activeTab === "attendance" ? attMeta : logMeta;
  const currentListLength = activeTab === "attendance" ? attendanceRecords.length : logs.length;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Employees", href: ROUTES.EMPLOYEES },
          { label: "Attendance & Punch Logs" },
        ]}
        title="Staff Attendance & Punch Logs"
        description="Track daily showroom attendance registers, shift late/overtime metrics, bulk marking, leave entries, and biometric punch logs."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={Fingerprint}
              onClick={() => setPunchModalOpen(true)}
            >
              Quick Punch
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Users}
              onClick={() => setBulkModalOpen(true)}
            >
              Bulk Sheet
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={CalendarOff}
              onClick={() => setManualModalOpen(true)}
            >
              Leave / Holiday
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Cpu}
              onClick={() => setSyncModalOpen(true)}
            >
              Sync Device
            </Button>
            <div className="tooltip tooltip-bottom" data-tip="Refresh">
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => {
                  if (activeTab === "attendance") {
                    refetchAtt();
                    refetchDaily();
                    refetchMatrixAtt();
                    if (matrixViewMode === "daily") refetchDailyQueues();
                  } else {
                    refetchLogs();
                  }
                }}
                loading={isRefreshing}
              />
            </div>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() =>
                setAttModal({
                  open: true,
                  data: null,
                  fixedEmployee: null,
                  date: isMatrixView && matrixViewMode === "daily" ? matrixDate : registerDate,
                })
              }
            >
              Mark Attendance
            </Button>
          </div>
        }
      />

      {/* Primary View Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          tabs={[
            { id: "attendance", icon: UserCheck, label: "All Employees Attendance" },
            { id: "logs", icon: Fingerprint, label: "Punch Logs Stream" },
          ]}
          activeTab={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            setPage(1);
          }}
        />

        {activeTab === "attendance" && (
          <div className="flex flex-wrap items-center gap-2.5">
            {viewMode !== "matrix" && (
              <button
                type="button"
                onClick={() => {
                  setFilterByRegisterDate((prev) => !prev);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${filterByRegisterDate
                  ? "bg-primary/12 border-primary/40 text-primary"
                  : "bg-base-100 border-base-300 text-base-content/75 hover:bg-base-200"
                  }`}
              >
                {filterByRegisterDate
                  ? `Filtered to ${formatDate(registerDate)} (Show All Dates)`
                  : `Filter Table to ${formatDate(registerDate)}`}
              </button>
            )}

            <SlidingTabs
              tabs={[
                { id: "matrix", icon: CalendarDays, label: "Matrix" },
                { id: "table", icon: TableIcon, label: "Table" },
                { id: "cards", icon: LayoutGrid, label: "Cards" },
              ]}
              activeTab={viewMode}
              onChange={(mode) => {
                setViewMode(mode);
                setPage(1);
              }}
              variant="segmented"
              size="xs"
            />
          </div>
        )}
      </div>

      {/* Matrix Roster View */}
      {isMatrixView ? (
        <AttendanceMatrix
          employees={matrixEmployees}
          attendanceRecords={matrixAttRecords}
          isLoading={loadingMatrixAtt || loadingEmployees}
          viewMode={matrixViewMode}
          onViewModeChange={setMatrixViewMode}
          selectedDate={matrixDate}
          onDateChange={(d) => {
            setMatrixDate(d);
            setMatrixMonth(Number(d.slice(5, 7)));
            setMatrixYear(Number(d.slice(0, 4)));
          }}
          currentMonth={matrixMonth}
          currentYear={matrixYear}
          onMonthChange={(m, y) => {
            setMatrixMonth(m);
            setMatrixYear(y);
          }}
          weekStartDate={matrixWeekStart}
          onWeekChange={(ws) => {
            setMatrixWeekStart(ws);
            setMatrixMonth(Number(ws.slice(5, 7)));
            setMatrixYear(Number(ws.slice(0, 4)));
          }}
          weekDisplayLabel={formatWeekRangeLabel(matrixWeekStart)}
          onPrev={handleMatrixPrev}
          onNext={handleMatrixNext}
          onToday={handleMatrixToday}
          companies={companies}
          branches={allBranches}
          departments={allDepartments}
          canSelectCompany={canSelectCompany}
          selectedCompanyId={companyFilter}
          onCompanyChange={(val) => {
            setCompanyFilter(val);
            setBranchFilter("");
            setDepartmentFilter("");
          }}
          selectedBranchId={branchFilter}
          onBranchChange={setBranchFilter}
          selectedDepartmentId={departmentFilter}
          onDepartmentChange={setDepartmentFilter}
          onCellClick={handleMatrixCellClick}
          dailyQueues={dailyQueuesData}
          onOpenCheckIn={(item, dateStr) =>
            setCheckInOutModal({ open: true, mode: "check_in", item, date: dateStr })
          }
          onOpenCheckOut={(item, dateStr) =>
            setCheckInOutModal({ open: true, mode: "check_out", item, date: dateStr })
          }
        />
      ) : (
        <>
          {/* Daily Register Strip (Attendance List Views) */}
          {activeTab === "attendance" && (
            <DailyRegisterBanner
              date={registerDate}
              todayIso={todayIso}
              summary={dailySummary}
              isLoading={loadingDaily}
              onDateChange={(d) => {
                setRegisterDate(d);
                if (filterByRegisterDate) setPage(1);
              }}
            />
          )}

          {/* KPI Cards */}
          {activeTab === "attendance" ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <EmployeeStatCard
                label="Present & Late"
                value={Number(attStats.present_count ?? 0) + Number(attStats.late_count ?? 0)}
                sublabel={`Present ${attStats.present_count ?? 0} • Late ${attStats.late_count ?? 0}`}
                icon={CheckCircle2}
                iconClassName="bg-emerald-500/10 border-emerald-500/20 text-emerald-600"
                valueClassName="text-emerald-600 dark:text-emerald-400"
              />
              <EmployeeStatCard
                label="Total Work Hours"
                value={formatDurationMinutes(attStats.total_work_minutes ?? 0)}
                sublabel={`Across ${attStats.total_records ?? 0} daily record(s)`}
                icon={Clock}
                iconClassName="bg-indigo-500/10 border-indigo-500/20 text-indigo-600"
              />
              <EmployeeStatCard
                label="Overtime & Late"
                value={formatDurationMinutes(attStats.total_overtime_minutes ?? 0)}
                sublabel={`Late total: ${formatDurationMinutes(attStats.total_late_minutes ?? 0)}`}
                icon={Timer}
                iconClassName="bg-amber-500/10 border-amber-500/20 text-amber-600"
              />
              <EmployeeStatCard
                label="Absent / Leave / Off"
                value={
                  Number(attStats.absent_count ?? 0) +
                  Number(attStats.leave_count ?? 0) +
                  Number(attStats.holiday_count ?? 0) +
                  Number(attStats.week_off_count ?? 0)
                }
                sublabel={`Absent ${attStats.absent_count ?? 0} • Half-day ${attStats.half_day_count ?? 0}`}
                icon={AlertCircle}
                iconClassName="bg-rose-500/10 border-rose-500/20 text-rose-600"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <EmployeeStatCard
                label="Total Punch Events"
                value={logStats.total_logs ?? logMeta.total ?? logs.length}
                sublabel="Immutable attendance log trail"
                icon={Fingerprint}
                iconClassName="bg-indigo-500/10 border-indigo-500/20 text-indigo-600"
              />
              <EmployeeStatCard
                label="Check-Ins"
                value={logStats.check_in_count ?? 0}
                sublabel={`Break Ends: ${logStats.break_end_count ?? 0}`}
                icon={LogIn}
                iconClassName="bg-emerald-500/10 border-emerald-500/20 text-emerald-600"
                valueClassName="text-emerald-600 dark:text-emerald-400"
              />
              <EmployeeStatCard
                label="Check-Outs"
                value={logStats.check_out_count ?? 0}
                sublabel={`Break Starts: ${logStats.break_start_count ?? 0}`}
                icon={LogOut}
                iconClassName="bg-rose-500/10 border-rose-500/20 text-rose-600"
              />
              <EmployeeStatCard
                label="Biometric / RFID"
                value={Number(logStats.biometric_count ?? 0) + Number(logStats.rfid_count ?? 0)}
                sublabel={`Manual ${logStats.manual_count ?? 0} • Mobile/Web ${Number(logStats.mobile_count ?? 0) + Number(logStats.web_count ?? 0)
                  }`}
                icon={Cpu}
                iconClassName="bg-violet-500/10 border-violet-500/20 text-violet-600"
              />
            </div>
          )}

          {/* Filter Toolbar */}
          <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <EmployeeSearchBar
                value={search}
                onChange={(val) => {
                  setSearch(val);
                  setPage(1);
                }}
                placeholder={
                  activeTab === "attendance"
                    ? "Search attendance by employee, branch, shift, or remarks..."
                    : "Search logs by employee, branch, device ID, or event ref..."
                }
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
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-base-200/80">
              <div className="flex flex-wrap items-center gap-2">
                {activeTab === "attendance" ? (
                  <>
                    <MasterFilterDropdown
                      label="Status"
                      value={statusFilter}
                      options={[
                        { value: "", label: "All Statuses" },
                        ...ATTENDANCE_STATUSES.map((st) => ({
                          value: st,
                          label: ATTENDANCE_STATUS_META[st]?.label || st,
                          dotColor: ATTENDANCE_STATUS_META[st]?.dot,
                        })),
                      ]}
                      onChange={(val) => {
                        setStatusFilter(val);
                        setPage(1);
                      }}
                      minWidth="min-w-[135px]"
                    />
                    <MasterFilterDropdown
                      label="Shift"
                      value={shiftFilter}
                      options={shiftOptions}
                      onChange={(val) => {
                        setShiftFilter(val);
                        setPage(1);
                      }}
                      icon={Clock}
                      minWidth="min-w-[150px]"
                      searchable={true}
                    />
                  </>
                ) : (
                  <>
                    <MasterFilterDropdown
                      label="Event"
                      value={eventFilter}
                      options={[
                        { value: "", label: "All Events" },
                        ...ATTENDANCE_EVENTS.map((ev) => ({
                          value: ev,
                          label: ATTENDANCE_EVENT_META[ev]?.label || ev,
                          dotColor: ATTENDANCE_EVENT_META[ev]?.dot,
                        })),
                      ]}
                      onChange={(val) => {
                        setEventFilter(val);
                        setPage(1);
                      }}
                      minWidth="min-w-[135px]"
                    />
                    <MasterFilterDropdown
                      label="Source"
                      value={sourceFilter}
                      options={[
                        { value: "", label: "All Sources" },
                        ...ATTENDANCE_SOURCES.map((src) => ({
                          value: src,
                          label: ATTENDANCE_SOURCE_META[src]?.label || src,
                        })),
                      ]}
                      onChange={(val) => {
                        setSourceFilter(val);
                        setPage(1);
                      }}
                      icon={Cpu}
                      minWidth="min-w-[135px]"
                    />
                  </>
                )}

                <MasterFilterDropdown
                  label="Branch"
                  value={branchFilter}
                  options={branchOptions}
                  onChange={(val) => {
                    setBranchFilter(val);
                    setPage(1);
                  }}
                  icon={MapPin}
                  minWidth="min-w-[140px]"
                  searchable={true}
                />

                <MasterFilterDropdown
                  label="Employee"
                  value={employeeFilter}
                  options={employeeOptions}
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

                <div className="w-[150px]">
                  <DatePicker
                    value={fromDate}
                    onChange={(v) => {
                      setFromDate(v);
                      setFilterByRegisterDate(false);
                      setPage(1);
                    }}
                    placeholder="From date..."
                    size="sm"
                    showQuickChips={false}
                  />
                </div>

                <div className="w-[150px]">
                  <DatePicker
                    value={toDate}
                    min={fromDate}
                    onChange={(v) => {
                      setToDate(v);
                      setFilterByRegisterDate(false);
                      setPage(1);
                    }}
                    placeholder="To date..."
                    size="sm"
                    showQuickChips={false}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                {activeTab === "attendance" ? (
                  <MasterFilterDropdown
                    label="Sort By"
                    value={attSortBy}
                    options={[
                      { value: "attendance_date", label: "Date" },
                      { value: "attendance_status", label: "Status" },
                      { value: "total_work_minutes", label: "Work Mins" },
                      { value: "late_minutes", label: "Late Mins" },
                      { value: "overtime_minutes", label: "Overtime Mins" },
                      { value: "id", label: "ID" },
                    ]}
                    onChange={(val) => {
                      setAttSortBy(val);
                      setPage(1);
                    }}
                    icon={ArrowUpDown}
                    minWidth="min-w-[135px]"
                  />
                ) : (
                  <MasterFilterDropdown
                    label="Sort By"
                    value={logSortBy}
                    options={[
                      { value: "event_time", label: "Event Time" },
                      { value: "attendance_event", label: "Event" },
                      { value: "attendance_source", label: "Source" },
                      { value: "id", label: "ID" },
                    ]}
                    onChange={(val) => {
                      setLogSortBy(val);
                      setPage(1);
                    }}
                    icon={ArrowUpDown}
                    minWidth="min-w-[135px]"
                  />
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (activeTab === "attendance") {
                      setAttSortOrder((p) => (p === "asc" ? "desc" : "asc"));
                    } else {
                      setLogSortOrder((p) => (p === "asc" ? "desc" : "asc"));
                    }
                    setPage(1);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border border-base-300 bg-base-100 hover:bg-base-200 cursor-pointer"
                >
                  {(activeTab === "attendance" ? attSortOrder : logSortOrder) === "asc"
                    ? "↑ ASC"
                    : "↓ DESC"}
                </button>
              </div>
            </div>
          </div>

          {/* Main Content */}
          {activeTab === "attendance" ? (
            loadingAtt ? (
              <div className="p-12 rounded-3xl border border-base-300 bg-base-100 flex items-center justify-center">
                <span className="loading loading-spinner loading-md text-primary" />
              </div>
            ) : (
              <AnimatedTabContent activeTab={viewMode}>
                {viewMode === "table" ? (
                  <AttendanceTable
                    records={attendanceRecords}
                    onView={(r) => setDetailsTarget(r)}
                    onEdit={(r) =>
                      setAttModal({
                        open: true,
                        data: r,
                        fixedEmployee: null,
                        date: r?.attendance_date || "",
                      })
                    }
                    onDelete={(r) => setDeleteAttTarget(r)}
                    onCreate={() =>
                      setAttModal({ open: true, data: null, fixedEmployee: null, date: registerDate })
                    }
                  />
                ) : (
                  <AttendanceCardsView
                    records={attendanceRecords}
                    onView={(r) => setDetailsTarget(r)}
                    onEdit={(r) =>
                      setAttModal({
                        open: true,
                        data: r,
                        fixedEmployee: null,
                        date: r?.attendance_date || "",
                      })
                    }
                    onDelete={(r) => setDeleteAttTarget(r)}
                    onCreate={() =>
                      setAttModal({ open: true, data: null, fixedEmployee: null, date: registerDate })
                    }
                  />
                )}
              </AnimatedTabContent>
            )
          ) : loadingLogs ? (
            <div className="p-12 rounded-3xl border border-base-300 bg-base-100 flex items-center justify-center">
              <span className="loading loading-spinner loading-md text-primary" />
            </div>
          ) : (
            <AttendanceLogsTable
              logs={logs}
              onDelete={(log) => setDeleteLogTarget(log)}
              onPunch={() => setPunchModalOpen(true)}
            />
          )}

          {((activeTab === "attendance" && !loadingAtt) ||
            (activeTab === "logs" && !loadingLogs)) &&
            currentListLength > 0 && (
              <Pagination
                currentPage={Number(currentMeta.page) || page}
                totalPages={Number(currentMeta.totalPages) || 1}
                totalItems={Number(currentMeta.total) || currentListLength}
                pageSize={limit}
                onPageChange={setPage}
                onPageSizeChange={(sz) => {
                  setLimit(sz);
                  setPage(1);
                }}
              />
            )}
        </>
      )}

      {/* Modals */}
      <AttendanceFormModal
        isOpen={attModal.open}
        initialData={attModal.data}
        fixedEmployee={attModal.fixedEmployee}
        defaultCompanyId={effectiveDefaultCompanyId}
        defaultDate={attModal.date || registerDate}
        saving={createAttMut.isPending || updateAttMut.isPending}
        onClose={() =>
          setAttModal({ open: false, data: null, fixedEmployee: null, date: "" })
        }
        onSubmit={handleSaveAttendance}
      />

      <DailyCheckInOutModal
        isOpen={checkInOutModal.open}
        mode={checkInOutModal.mode}
        item={checkInOutModal.item}
        attendanceDate={checkInOutModal.date || matrixDate}
        saving={manualCheckInMut.isPending || manualCheckOutMut.isPending}
        onClose={() =>
          setCheckInOutModal({ open: false, mode: "check_in", item: null, date: "" })
        }
        onSubmit={handleCheckInOutSubmit}
      />

      <BulkAttendanceModal
        isOpen={bulkModalOpen}
        defaultCompanyId={effectiveDefaultCompanyId}
        defaultBranchId={branchFilter}
        defaultDate={registerDate}
        saving={bulkMut.isPending}
        onClose={() => setBulkModalOpen(false)}
        onSubmit={handleBulkSubmit}
      />

      <ManualLeaveHolidayModal
        isOpen={manualModalOpen}
        defaultCompanyId={effectiveDefaultCompanyId}
        saving={manualMut.isPending}
        onClose={() => setManualModalOpen(false)}
        onSubmit={handleManualEntrySubmit}
      />

      <QuickPunchModal
        isOpen={punchModalOpen}
        defaultCompanyId={effectiveDefaultCompanyId}
        saving={punchMut.isPending}
        onClose={() => setPunchModalOpen(false)}
        onSubmit={handlePunchSubmit}
      />

      <DeviceSyncModal
        isOpen={syncModalOpen}
        defaultCompanyId={effectiveDefaultCompanyId}
        saving={syncMut.isPending}
        onClose={() => setSyncModalOpen(false)}
        onSubmit={handleDeviceSyncSubmit}
      />

      <AttendanceDetailsModal
        isOpen={Boolean(detailsTarget)}
        record={detailsTarget}
        onClose={() => setDetailsTarget(null)}
        onEdit={(r) =>
          setAttModal({
            open: true,
            data: r,
            fixedEmployee: null,
            date: r?.attendance_date || "",
          })
        }
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteAttTarget)}
        entityLabel="Attendance Record"
        itemName={
          deleteAttTarget
            ? `${deleteAttTarget.employee_name || `Employee #${deleteAttTarget.employee_id}`} (${formatDate(
              deleteAttTarget.attendance_date
            )})`
            : ""
        }
        itemCode={
          ATTENDANCE_STATUS_META[deleteAttTarget?.attendance_status]?.label || ""
        }
        isDeleting={deleteAttMut.isPending}
        onClose={() => setDeleteAttTarget(null)}
        onConfirm={handleDeleteAttendanceConfirm}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteLogTarget)}
        entityLabel="Punch Log"
        itemName={
          deleteLogTarget
            ? `${deleteLogTarget.employee_name || `Employee #${deleteLogTarget.employee_id}`} • ${ATTENDANCE_EVENT_META[deleteLogTarget.attendance_event]?.label ||
            deleteLogTarget.attendance_event
            }`
            : ""
        }
        itemCode={
          deleteLogTarget?.event_time_local
            ? formatTimeBoth(deleteLogTarget.event_time_local)
            : ""
        }
        warningMessage="Deleting a punch log automatically recalculates that employee's daily attendance summary for that date."
        isDeleting={deleteLogMut.isPending}
        onClose={() => setDeleteLogTarget(null)}
        onConfirm={handleDeleteLogConfirm}
      />
    </div>
  );
}
