import { useMemo, useState, useId } from "react";
import {
  Users,
  Search,
  Download,
  Clock,
  CheckCircle2,
  XCircle,
  Filter,
  Building2,
  MapPin,
  Briefcase,
  ArrowDownAZ,
  ArrowUpZA,
  Edit3,
  X,
  CalendarClock,
  UserCheck,
  TrendingUp,
  LogIn,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import AttendanceDatePicker from "./AttendanceDatePicker.jsx";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import {
  ATTENDANCE_MATRIX_STATUS_CONFIG,
  ATTENDANCE_MATRIX_LEGEND,
  mapAttendanceStatusToCode,
  formatTime12h,
  formatTime24h,
  formatTimeRangeBoth,
  formatDurationMinutes,
  getEmployeeInitials,
  resolveEmployeeAssetUrl,
} from "../../shared/utils/employeeHelper.js";

const DAY_NAMES_SHORT = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const AVATAR_TONES = [
  "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
];

function EmployeeAvatar({ employee, size = "md" }) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = imgFailed ? null : resolveEmployeeAssetUrl(employee?.profile_image_url);
  const initials = getEmployeeInitials(employee);
  const toneIndex = Number(employee?.id || 0) % AVATAR_TONES.length;
  const sizeClass =
    size === "lg"
      ? "w-11 h-11 text-sm"
      : size === "sm"
        ? "w-7 h-7 text-[10px]"
        : "w-9 h-9 text-xs";

  if (src) {
    return (
      <img
        src={src}
        alt={employee?.full_name || "Employee"}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-base-300 shrink-0 shadow-2xs`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${AVATAR_TONES[toneIndex]} rounded-full font-extrabold flex items-center justify-center shrink-0 select-none border border-base-300/60`}
    >
      {initials}
    </div>
  );
}

function WaveSparkline({ data = [0, 0, 0, 0], color = "#10b981", height = 42 }) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, "");
  const gradId = `spark-grad-${safeId}`;
  const width = 128;

  const { linePath, areaPath, lastPt } = useMemo(() => {
    const pts = data.length >= 2 ? data : [0, 0];
    const maxVal = Math.max(...pts, 1);
    const minVal = Math.min(...pts, 0);
    const range = maxVal - minVal || 1;
    const padY = 6;
    const coords = pts.map((val, idx) => ({
      x: (idx / Math.max(pts.length - 1, 1)) * (width - 8) + 4,
      y: height - padY - ((val - minVal) / range) * (height - padY * 2),
    }));

    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i];
      const p1 = coords[i + 1];
      const midX = (p0.x + p1.x) / 2;
      d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const last = coords[coords.length - 1];
    const area = `${d} L ${last.x} ${height} L ${coords[0].x} ${height} Z`;
    return { linePath: d, areaPath: area, lastPt: last };
  }, [data, height]);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible shrink-0">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lastPt.x} cy={lastPt.y} r="3.2" fill={color} className="stroke-base-100" strokeWidth="1.5" />
    </svg>
  );
}

function AttendanceHoverCard({ hoverData }) {
  if (!hoverData || !hoverData.record) return null;
  const { employee, dayMeta, record, rect } = hoverData;
  const code = mapAttendanceStatusToCode(record.attendance_status);
  const cfg = ATTENDANCE_MATRIX_STATUS_CONFIG[code] || ATTENDANCE_MATRIX_STATUS_CONFIG["-"];

  const top = Math.max(12, rect.top - 12);
  const left = Math.min(window.innerWidth - 295, Math.max(12, rect.left + rect.width / 2 - 140));

  return (
    <div
      className="fixed z-50 w-[280px] pointer-events-none bg-base-100 border border-base-300 rounded-2xl shadow-xl p-3.5 text-left"
      style={{ top: `${top}px`, left: `${left}px`, transform: "translateY(-100%)" }}
    >
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-base-200">
        <div className="min-w-0">
          <p className="font-bold text-xs text-base-content truncate">
            {employee?.full_name || "Employee"}
          </p>
          <p className="text-[11px] text-base-content/55 truncate">
            {dayMeta?.fullLabel}
          </p>
        </div>
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${cfg.badgeBg}`}>
          {cfg.label}
        </span>
      </div>

      <div className="mt-2.5 space-y-1.5 text-[11px]">
        <div className="flex items-start justify-between text-base-content/75">
          <span>Check In / Out</span>
          <div className="text-right font-mono font-semibold text-base-content leading-tight">
            <div>
              {formatTime12h(record.check_in_time)} – {formatTime12h(record.check_out_time)}
            </div>
            {(record.check_in_time || record.check_out_time) && (
              <div className="text-[10px] font-normal text-base-content/55 mt-0.5">
                24h: {formatTime24h(record.check_in_time)} – {formatTime24h(record.check_out_time)}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-base-content/75">
          <span>Work Duration</span>
          <span className="font-semibold text-base-content">
            {formatDurationMinutes(record.total_work_minutes)}
            {Number(record.overtime_minutes) > 0
              ? ` (+${formatDurationMinutes(record.overtime_minutes)} OT)`
              : ""}
          </span>
        </div>

        {record.shift_name && (
          <div className="flex items-center justify-between text-base-content/75">
            <span>Shift</span>
            <span className="font-medium text-base-content truncate max-w-[155px]">
              {record.shift_name}
            </span>
          </div>
        )}

        {Number(record.late_minutes) > 0 && (
          <div className="flex items-center justify-between text-amber-600 font-semibold">
            <span>Late Arrival</span>
            <span>+{record.late_minutes} min</span>
          </div>
        )}

        {record.remarks && (
          <p className="pt-1 border-t border-base-200 text-[10.5px] text-base-content/60 italic line-clamp-2">
            “{record.remarks}”
          </p>
        )}
      </div>

      <div className="mt-2.5 pt-2 border-t border-base-200 flex items-center justify-between text-[10px] font-semibold text-primary">
        <span>Click cell to edit record</span>
        <Edit3 size={11} />
      </div>
    </div>
  );
}

function EmployeeHoverCard({ hoverEmp }) {
  if (!hoverEmp || !hoverEmp.employee) return null;
  const { employee, summary, rect } = hoverEmp;
  const top = Math.min(window.innerHeight - 210, Math.max(12, rect.bottom + 8));
  const left = Math.min(window.innerWidth - 300, Math.max(12, rect.left));

  return (
    <div
      className="fixed z-50 w-[285px] pointer-events-none bg-base-100 border border-base-300 rounded-2xl shadow-xl p-4"
      style={{ top: `${top}px`, left: `${left}px` }}
    >
      <div className="flex items-center gap-3 pb-3 border-b border-base-200">
        <EmployeeAvatar employee={employee} size="lg" />
        <div className="min-w-0">
          <p className="font-bold text-sm text-base-content truncate">
            {employee.full_name}
          </p>
          <p className="text-[11px] font-mono text-primary font-semibold">
            {employee.employee_code}
          </p>
          <p className="text-[11px] text-base-content/60 truncate">
            {[employee.designation_name, employee.department_name].filter(Boolean).join(" • ") || "Staff"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5 mt-3 text-center">
        <div className="rounded-lg bg-emerald-500/10 py-1.5">
          <p className="text-xs font-extrabold text-emerald-600">{summary.present}</p>
          <p className="text-[9.5px] font-semibold text-base-content/60">Present</p>
        </div>
        <div className="rounded-lg bg-amber-500/10 py-1.5">
          <p className="text-xs font-extrabold text-amber-600">{summary.late}</p>
          <p className="text-[9.5px] font-semibold text-base-content/60">Late</p>
        </div>
        <div className="rounded-lg bg-rose-500/10 py-1.5">
          <p className="text-xs font-extrabold text-rose-600">{summary.absent}</p>
          <p className="text-[9.5px] font-semibold text-base-content/60">Absent</p>
        </div>
        <div className="rounded-lg bg-primary/10 py-1.5">
          <p className="text-xs font-extrabold text-primary">{summary.rate}%</p>
          <p className="text-[9.5px] font-semibold text-base-content/60">Rate</p>
        </div>
      </div>

      {summary.workMinutes > 0 && (
        <p className="mt-2.5 text-[11px] text-base-content/65 flex items-center justify-between">
          <span>Logged Work Time</span>
          <span className="font-bold text-base-content">
            {formatDurationMinutes(summary.workMinutes)}
          </span>
        </p>
      )}
    </div>
  );
}

const pad2 = (n) => String(n).padStart(2, "0");

const buildDayMeta = (dateStr, todayStr) => {
  const d = new Date(`${dateStr}T00:00:00`);
  const dow = d.getDay();
  return {
    dateStr,
    day: pad2(d.getDate()),
    dayName: DAY_NAMES_SHORT[dow],
    fullLabel: d.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    isSaturday: dow === 6,
    isSunday: dow === 0,
    isToday: dateStr === todayStr,
  };
};

export default function AttendanceMatrix({
  employees = [],
  attendanceRecords = [],
  isLoading = false,
  viewMode = "monthly",
  onViewModeChange,
  selectedDate,
  onDateChange,
  currentMonth,
  currentYear,
  onMonthChange,
  weekStartDate,
  onWeekChange,
  weekDisplayLabel,
  onPrev,
  onNext,
  onToday,
  companies = [],
  branches = [],
  departments = [],
  canSelectCompany = false,
  selectedCompanyId = "",
  onCompanyChange,
  selectedBranchId = "",
  onBranchChange,
  selectedDepartmentId = "",
  onDepartmentChange,
  onCellClick,
  onExportCsv,
  dailyQueues = null,
  onOpenCheckIn,
  onOpenCheckOut,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");
  const [statusFilterCode, setStatusFilterCode] = useState("");
  const [dailyQueueFilter, setDailyQueueFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [hoverCell, setHoverCell] = useState(null);
  const [hoverEmp, setHoverEmp] = useState(null);

  const todayStr = useMemo(
    () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()),
    []
  );

  // Build ordered date columns based on Daily / Weekly / Monthly mode
  const daysMeta = useMemo(() => {
    if (viewMode === "daily") {
      const target = selectedDate || todayStr;
      return [buildDayMeta(target, todayStr)];
    }

    if (viewMode === "weekly") {
      const start = weekStartDate || todayStr;
      const base = new Date(`${start}T00:00:00`);
      const list = [];
      for (let i = 0; i < 7; i++) {
        const dt = new Date(base);
        dt.setDate(base.getDate() + i);
        const dateStr = `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
        list.push(buildDayMeta(dateStr, todayStr));
      }
      return list;
    }

    const totalDays = new Date(currentYear, currentMonth, 0).getDate();
    const list = [];
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${currentYear}-${pad2(currentMonth)}-${pad2(d)}`;
      list.push(buildDayMeta(dateStr, todayStr));
    }
    return list;
  }, [viewMode, selectedDate, weekStartDate, currentMonth, currentYear, todayStr]);

  // Index attendance records by employee_id -> dateStr -> record
  const recordLookup = useMemo(() => {
    const map = new Map();
    attendanceRecords.forEach((rec) => {
      const empKey = String(rec.employee_id || "");
      const dateKey = String(rec.attendance_date || "").slice(0, 10);
      if (!empKey || !dateKey) return;
      if (!map.has(empKey)) map.set(empKey, new Map());
      map.get(empKey).set(dateKey, rec);
    });
    return map;
  }, [attendanceRecords]);

  // Filter employees + compute row summaries
  const matrixRows = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    const filtered = employees.filter((emp) => {
      if (selectedDepartmentId && String(emp.department_id) !== String(selectedDepartmentId)) {
        return false;
      }
      if (selectedBranchId && String(emp.primary_branch_id) !== String(selectedBranchId)) {
        return false;
      }
      if (term) {
        const haystack = [
          emp.full_name,
          emp.first_name,
          emp.last_name,
          emp.employee_code,
          emp.department_name,
          emp.designation_name,
          emp.primary_branch_name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });

    const built = filtered.map((emp) => {
      const empRecords = recordLookup.get(String(emp.id)) || new Map();
      let present = 0;
      let absent = 0;
      let late = 0;
      let halfDay = 0;
      let leave = 0;
      let holiday = 0;
      let weekOff = 0;
      let workMinutes = 0;
      let overtimeMinutes = 0;
      const cells = {};

      daysMeta.forEach((day) => {
        const rec = empRecords.get(day.dateStr) || null;
        const code = rec ? mapAttendanceStatusToCode(rec.attendance_status) : "-";
        cells[day.dateStr] = { code, record: rec };

        if (code === "P") present += 1;
        else if (code === "A") absent += 1;
        else if (code === "L") late += 1;
        else if (code === "HD") halfDay += 1;
        else if (code === "LV") leave += 1;
        else if (code === "H") holiday += 1;
        else if (code === "WO") weekOff += 1;

        if (rec) {
          workMinutes += Number(rec.total_work_minutes || 0);
          overtimeMinutes += Number(rec.overtime_minutes || 0);
        }
      });

      const workingMarked = present + late + halfDay * 0.5;
      const workingDenom = present + late + halfDay + absent + leave;
      const rate = workingDenom > 0 ? Math.round((workingMarked / workingDenom) * 100) : 0;

      return {
        employee: emp,
        cells,
        summary: {
          present,
          absent,
          late,
          halfDay,
          leave,
          holiday,
          weekOff,
          workMinutes,
          overtimeMinutes,
          workingDenom,
          rate,
        },
      };
    });

    const statusFiltered = statusFilterCode
      ? built.filter((row) =>
        daysMeta.some((d) => row.cells[d.dateStr]?.code === statusFilterCode)
      )
      : built;

    statusFiltered.sort((a, b) => {
      const nameA = (a.employee.full_name || "").toLowerCase();
      const nameB = (b.employee.full_name || "").toLowerCase();
      return sortOrder === "asc"
        ? nameA.localeCompare(nameB)
        : nameB.localeCompare(nameA);
    });

    return statusFiltered;
  }, [
    employees,
    recordLookup,
    daysMeta,
    selectedDepartmentId,
    selectedBranchId,
    searchTerm,
    statusFilterCode,
    sortOrder,
  ]);

  // Executive KPI metrics & SVG sparkline series across visible days
  const executiveMetrics = useMemo(() => {
    let totalPresent = 0;
    let totalLate = 0;
    let totalHalfDay = 0;
    let totalAbsent = 0;
    let totalLeave = 0;
    let totalMarkedWorking = 0;
    let totalWorkMins = 0;

    const rateSeries = [];
    const punctualitySeries = [];
    const absenceSeries = [];

    daysMeta.forEach((d) => {
      let dayP = 0;
      let dayL = 0;
      let dayHD = 0;
      let dayA = 0;
      let dayLV = 0;

      matrixRows.forEach((row) => {
        const c = row.cells[d.dateStr]?.code;
        if (c === "P") dayP += 1;
        else if (c === "L") dayL += 1;
        else if (c === "HD") dayHD += 1;
        else if (c === "A") dayA += 1;
        else if (c === "LV") dayLV += 1;
      });

      const dayDenom = dayP + dayL + dayHD + dayA + dayLV;
      if (dayDenom > 0) {
        rateSeries.push(Math.round(((dayP + dayL + dayHD * 0.5) / dayDenom) * 100));
        const attended = dayP + dayL + dayHD;
        punctualitySeries.push(attended > 0 ? Math.round((dayP / attended) * 100) : 0);
        absenceSeries.push(dayA + dayLV);
      }
    });

    matrixRows.forEach((row) => {
      totalPresent += row.summary.present;
      totalLate += row.summary.late;
      totalHalfDay += row.summary.halfDay;
      totalAbsent += row.summary.absent;
      totalLeave += row.summary.leave;
      totalMarkedWorking += row.summary.workingDenom;
      totalWorkMins += row.summary.workMinutes;
    });

    const overallRate =
      totalMarkedWorking > 0
        ? Math.round(
          ((totalPresent + totalLate + totalHalfDay * 0.5) / totalMarkedWorking) * 100
        )
        : 0;

    const attendedTotal = totalPresent + totalLate + totalHalfDay;
    const onTimeRate =
      attendedTotal > 0 ? Math.round((totalPresent / attendedTotal) * 100) : 0;

    const avgRate =
      matrixRows.length > 0
        ? Math.round(
          matrixRows.reduce((acc, r) => acc + r.summary.rate, 0) / matrixRows.length
        )
        : 0;

    return {
      totalPresent,
      totalLate,
      totalHalfDay,
      totalAbsent,
      totalLeave,
      totalMarkedWorking,
      totalWorkMins,
      overallRate,
      onTimeRate,
      avgRate,
      rateSeries: rateSeries.length >= 2 ? rateSeries : [overallRate, overallRate],
      punctualitySeries:
        punctualitySeries.length >= 2 ? punctualitySeries : [onTimeRate, onTimeRate],
      absenceSeries:
        absenceSeries.length >= 2
          ? absenceSeries
          : [totalAbsent + totalLeave, totalAbsent + totalLeave],
    };
  }, [matrixRows, daysMeta]);

  const NON_WORKING_DAILY = useMemo(
    () => new Set(["absent", "leave", "holiday", "week_off"]),
    []
  );

  const dailyQueueByEmpId = useMemo(() => {
    const map = new Map();
    const list = Array.isArray(dailyQueues?.all) ? dailyQueues.all : [];
    list.forEach((item) => {
      if (item?.employee_id) {
        map.set(String(item.employee_id), item);
      }
    });
    return map;
  }, [dailyQueues]);

  const dailyEnrichedRows = useMemo(() => {
    if (viewMode !== "daily") return matrixRows;
    const targetDate = daysMeta[0]?.dateStr || todayStr;
    return matrixRows.map((row) => {
      const cell = row.cells[targetDate] || { code: "-", record: null };
      const rec = cell.record;
      const q = dailyQueueByEmpId.get(String(row.employee.id)) || null;
      const status = rec?.attendance_status ?? q?.attendance_status ?? null;
      const checkInTime = rec?.check_in_time ?? q?.check_in_time ?? null;
      const checkOutTime = rec?.check_out_time ?? q?.check_out_time ?? null;
      const isNonWorking = NON_WORKING_DAILY.has(status || "");

      let queueState = "not_checked_in";
      if (isNonWorking) queueState = "completed";
      else if (checkInTime && checkOutTime) queueState = "completed";
      else if (checkInTime) queueState = "not_checked_out";

      return {
        ...row,
        queueItem: q,
        dailyState: queueState,
        isNonWorking,
        dailyCheckInTime: checkInTime,
        dailyCheckOutTime: checkOutTime,
        dailyShiftName: rec?.shift_name || q?.shift_name || null,
        dailyShiftStart: rec?.shift_start_time || q?.shift_start_time || null,
        dailyShiftEnd: rec?.shift_end_time || q?.shift_end_time || null,
        dailyBranchId: rec?.branch_id || q?.branch_id || row.employee.primary_branch_id || null,
        dailyBranchName: rec?.branch_name || q?.branch_name || row.employee.primary_branch_name || null,
        dailyShiftId: rec?.shift_id || q?.shift_id || null,
        dailyStatus: status,
        dailyCode: status ? mapAttendanceStatusToCode(status) : cell.code,
        dailyRecord: rec,
      };
    });
  }, [viewMode, matrixRows, daysMeta, todayStr, dailyQueueByEmpId, NON_WORKING_DAILY]);

  const dailyQueueCounts = useMemo(() => {
    let notCheckedIn = 0;
    let notCheckedOut = 0;
    let completed = 0;
    dailyEnrichedRows.forEach((r) => {
      if (r.dailyState === "not_checked_in") notCheckedIn += 1;
      else if (r.dailyState === "not_checked_out") notCheckedOut += 1;
      else completed += 1;
    });
    return {
      all: dailyEnrichedRows.length,
      not_checked_in: notCheckedIn,
      not_checked_out: notCheckedOut,
      completed,
    };
  }, [dailyEnrichedRows]);

  const activeRows = useMemo(() => {
    if (viewMode !== "daily") return matrixRows;
    if (dailyQueueFilter === "all") return dailyEnrichedRows;
    return dailyEnrichedRows.filter((r) => r.dailyState === dailyQueueFilter);
  }, [viewMode, matrixRows, dailyEnrichedRows, dailyQueueFilter]);

  const totalItems = activeRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return activeRows.slice(start, start + pageSize);
  }, [activeRows, safePage, pageSize]);

  const companyOptions = useMemo(
    () => [
      { label: "All Companies", value: "" },
      ...companies.map((c) => ({
        label: c.company_name || c.name || `Company #${c.id}`,
        value: String(c.id),
      })),
    ],
    [companies]
  );

  const branchOptions = useMemo(
    () => [
      { label: "All Branches", value: "" },
      ...branches.map((b) => ({
        label: b.branch_name || b.name || `Branch #${b.id}`,
        value: String(b.id),
      })),
    ],
    [branches]
  );

  const departmentOptions = useMemo(
    () => [
      { label: "All Departments", value: "" },
      ...departments.map((d) => ({
        label: d.department_name || d.name || `Department #${d.id}`,
        value: String(d.id),
      })),
    ],
    [departments]
  );

  const handleInternalCsvExport = () => {
    if (onExportCsv) {
      onExportCsv({ rows: matrixRows, daysMeta });
      return;
    }

    const headers = [
      "Employee Code",
      "Employee Name",
      "Department",
      "Branch",
      ...daysMeta.map((d) => d.dateStr),
      "Present",
      "Absent",
      "Late",
      "Half Day",
      "Leave",
      "Attendance %",
    ];

    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const csvLines = [headers.map(escapeCsv).join(",")];
    matrixRows.forEach((row) => {
      const { employee, cells, summary } = row;
      const line = [
        employee.employee_code || "",
        employee.full_name || "",
        employee.department_name || "",
        employee.primary_branch_name || "",
        ...daysMeta.map((d) => cells[d.dateStr]?.code || "-"),
        summary.present,
        summary.absent,
        summary.late,
        summary.halfDay,
        summary.leave,
        `${summary.rate}%`,
      ];
      csvLines.push(line.map(escapeCsv).join(","));
    });

    const blob = new Blob([`\uFEFF${csvLines.join("\n")}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `employee-attendance-${viewMode}-${daysMeta[0]?.dateStr || "matrix"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Executive 3-Card Metric Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="rounded-2xl bg-base-100 border border-base-300 shadow-xs px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              <UserCheck size={13} className="text-emerald-500" />
              <span>Attendance Rate</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black text-base-content tracking-tight">
                {executiveMetrics.overallRate}%
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/12 text-emerald-600">
                {executiveMetrics.totalPresent + executiveMetrics.totalLate} present
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-base-content/55 truncate">
              {matrixRows.length} staff • {executiveMetrics.totalMarkedWorking} working entries
            </p>
          </div>
          <WaveSparkline data={executiveMetrics.rateSeries} color="#10b981" />
        </div>

        <div className="rounded-2xl bg-base-100 border border-base-300 shadow-xs px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              <TrendingUp size={13} className="text-primary" />
              <span>On-Time Punctuality</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black text-base-content tracking-tight">
                {executiveMetrics.onTimeRate}%
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/12 text-amber-600">
                {executiveMetrics.totalLate} late
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-base-content/55 truncate">
              Total logged work: {formatDurationMinutes(executiveMetrics.totalWorkMins, "0h")}
            </p>
          </div>
          <WaveSparkline data={executiveMetrics.punctualitySeries} color="#6366f1" />
        </div>

        <div className="rounded-2xl bg-base-100 border border-base-300 shadow-xs px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              <CalendarClock size={13} className="text-rose-500" />
              <span>Absences & Leaves</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black text-base-content tracking-tight">
                {executiveMetrics.totalAbsent + executiveMetrics.totalLeave}
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-rose-500/12 text-rose-600">
                {executiveMetrics.totalAbsent} absent
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-500/12 text-indigo-600">
                {executiveMetrics.totalLeave} leave
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-base-content/55 truncate">
              {executiveMetrics.totalHalfDay} half-day records in period
            </p>
          </div>
          <WaveSparkline data={executiveMetrics.absenceSeries} color="#f43f5e" />
        </div>
      </div>

      {/* Main Matrix Card */}
      <div className="rounded-2xl bg-base-100 border border-base-300 shadow-xs overflow-hidden">
        {/* Top Bar: Date Picker Left + View Switcher Right */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-base-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <AttendanceDatePicker
              viewMode={viewMode}
              onViewModeChange={onViewModeChange}
              selectedDate={selectedDate}
              onDateChange={onDateChange}
              currentMonth={currentMonth}
              currentYear={currentYear}
              onMonthChange={onMonthChange}
              weekStartDate={weekStartDate}
              onWeekChange={onWeekChange}
              weekDisplayLabel={weekDisplayLabel}
              onPrev={onPrev}
              onNext={onNext}
              onToday={onToday}
            />
            <span className="text-[11.5px] font-semibold text-base-content/55 hidden md:inline">
              {matrixRows.length} staff • {daysMeta.length}{" "}
              {daysMeta.length === 1 ? "day" : "days"}
            </span>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-base-200/80 border border-base-300/70">
            {[
              { id: "daily", label: "Daily" },
              { id: "weekly", label: "Weekly" },
              { id: "monthly", label: "Monthly" },
            ].map((mode) => {
              const active = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onViewModeChange?.(mode.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${active
                    ? "bg-primary text-primary-content shadow-xs"
                    : "text-base-content/70 hover:text-base-content"
                    }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Row: Filter Dropdowns Left + Search Right */}
        <div className="px-4 sm:px-5 py-3 border-b border-base-200 bg-base-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/50 mr-1">
              <Filter size={12} /> Filter:
            </span>

            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                value={selectedCompanyId}
                options={companyOptions}
                onChange={(val) => {
                  setCurrentPage(1);
                  onCompanyChange?.(val);
                }}
                icon={Building2}
                minWidth="min-w-[155px]"
              />
            )}

            <MasterFilterDropdown
              label="Branch"
              value={selectedBranchId}
              options={branchOptions}
              onChange={(val) => {
                setCurrentPage(1);
                onBranchChange?.(val);
              }}
              icon={MapPin}
              minWidth="min-w-[150px]"
            />

            <MasterFilterDropdown
              label="Department"
              value={selectedDepartmentId}
              options={departmentOptions}
              onChange={(val) => {
                setCurrentPage(1);
                onDepartmentChange?.(val);
              }}
              icon={Briefcase}
              minWidth="min-w-[165px]"
            />
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/45 pointer-events-none"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search staff, role..."
              className="w-full h-9 pl-9 pr-8 rounded-xl bg-base-100 border border-base-300 text-xs text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/45 hover:text-base-content cursor-pointer"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Status Code Mapping Legend */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-base-200 bg-base-200/35 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-base-content/50 mr-1">
              Status Code Mapping:
            </span>
            {ATTENDANCE_MATRIX_LEGEND.map((codeKey) => {
              const cfg = ATTENDANCE_MATRIX_STATUS_CONFIG[codeKey];
              const isSelected = statusFilterCode === codeKey;
              return (
                <button
                  key={codeKey}
                  type="button"
                  onClick={() => {
                    setStatusFilterCode((prev) => (prev === codeKey ? "" : codeKey));
                    setCurrentPage(1);
                  }}
                  title={
                    isSelected
                      ? "Click to clear status filter"
                      : `Filter staff with ${cfg.label}`
                  }
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-semibold transition cursor-pointer ${cfg.legendPill
                    } ${isSelected
                      ? "ring-2 ring-primary ring-offset-1 ring-offset-base-100 scale-[1.02]"
                      : "hover:opacity-90"
                    }`}
                >
                  <span
                    className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-md text-[10px] font-extrabold ${cfg.legendBg}`}
                  >
                    {cfg.code}
                  </span>
                  <span>{cfg.label}</span>
                </button>
              );
            })}
          </div>

          {statusFilterCode && (
            <button
              type="button"
              onClick={() => {
                setStatusFilterCode("");
                setCurrentPage(1);
              }}
              className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
            >
              Clear status filter
            </button>
          )}
        </div>

        {/* Daily Queue Filter Strip */}
        {viewMode === "daily" && (
          <div className="px-4 sm:px-5 py-2.5 border-b border-base-200 bg-base-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: "All Staff", count: dailyQueueCounts.all },
                {
                  id: "not_checked_in",
                  label: "Not Checked In",
                  count: dailyQueueCounts.not_checked_in,
                  icon: LogIn,
                },
                {
                  id: "not_checked_out",
                  label: "Pending Check-Out",
                  count: dailyQueueCounts.not_checked_out,
                  icon: LogOut,
                },
                {
                  id: "completed",
                  label: "Completed / Off",
                  count: dailyQueueCounts.completed,
                  icon: CheckCircle2,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = dailyQueueFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setDailyQueueFilter(tab.id);
                      setCurrentPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      active
                        ? "bg-primary/12 border-primary/40 text-primary shadow-2xs"
                        : "bg-base-100 border-base-300 text-base-content/70 hover:bg-base-200/70"
                    }`}
                  >
                    {Icon && <Icon size={12} />}
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-md text-[10.5px] font-extrabold ${
                        active ? "bg-primary text-primary-content" : "bg-base-200 text-base-content/75"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-base-200/70 border border-base-300 text-[11px] font-semibold text-base-content/70">
              <ShieldCheck size={12} className="text-primary" />
              Source: <strong className="text-base-content">Manual Only</strong>
            </span>
          </div>
        )}

        {/* Matrix Roster Table */}
        <div className="relative overflow-x-auto">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-base-content/55">
              <span className="loading loading-spinner loading-md text-primary" />
              <p className="text-xs font-medium">Loading attendance roster...</p>
            </div>
          ) : pagedRows.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <Users size={34} className="mx-auto text-base-content/25 mb-2" />
              <p className="font-bold text-sm text-base-content">No matching staff found</p>
              <p className="text-xs text-base-content/55 mt-1">
                Try clearing search or adjusting branch / department filters.
              </p>
            </div>
          ) : viewMode === "daily" ? (
            /* Daily Mode Focused Sheet */
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-base-200 bg-base-200/45 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                  <th className="sticky left-0 z-20 bg-base-100 px-4 py-3 min-w-[240px] border-r border-base-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-primary">
                        <Users size={13} /> Employee Name
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-base-300 bg-base-100 text-[10px] font-bold text-primary hover:bg-base-200 transition cursor-pointer"
                      >
                        {sortOrder === "asc" ? (
                          <ArrowDownAZ size={12} />
                        ) : (
                          <ArrowUpZA size={12} />
                        )}
                        {sortOrder === "asc" ? "A-Z" : "Z-A"}
                      </button>
                    </div>
                  </th>
                  <th className="px-3 py-3 text-center w-24">Status</th>
                  <th className="px-3 py-3">Shift</th>
                  <th className="px-3 py-3">Check In</th>
                  <th className="px-3 py-3">Check Out</th>
                  <th className="px-3 py-3">Work Hrs</th>
                  <th className="px-3 py-3">Late / OT</th>
                  <th className="px-3 py-3">Remarks</th>
                  <th className="px-3 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200 text-xs">
                {pagedRows.map((row) => {
                  const {
                    employee,
                    queueItem,
                    isNonWorking,
                    dailyCheckInTime,
                    dailyCheckOutTime,
                    dailyShiftName,
                    dailyShiftStart,
                    dailyShiftEnd,
                    dailyBranchId,
                    dailyBranchName,
                    dailyShiftId,
                    dailyCode,
                    dailyRecord: rec,
                  } = row;
                  const targetDay = daysMeta[0];
                  const cfg =
                    ATTENDANCE_MATRIX_STATUS_CONFIG[dailyCode] ||
                    ATTENDANCE_MATRIX_STATUS_CONFIG["-"];

                  const modalPayloadItem = {
                    ...(queueItem || {}),
                    employee_id: employee.id,
                    company_id: employee.company_id || queueItem?.company_id,
                    employee_name: employee.full_name,
                    employee_code: employee.employee_code,
                    department_name: employee.department_name,
                    profile_image_url: employee.profile_image_url,
                    branch_id: dailyBranchId,
                    branch_name: dailyBranchName,
                    shift_id: dailyShiftId,
                    shift_name: dailyShiftName,
                    shift_start_time: dailyShiftStart,
                    shift_end_time: dailyShiftEnd,
                    check_in_time: dailyCheckInTime,
                    check_out_time: dailyCheckOutTime,
                    late_minutes: rec?.late_minutes ?? queueItem?.late_minutes ?? 0,
                    remarks: rec?.remarks ?? queueItem?.remarks ?? "",
                  };

                  return (
                    <tr
                      key={employee.id}
                      className="hover:bg-base-200/40 transition-colors"
                    >
                      <td className="sticky left-0 z-10 bg-base-100 px-4 py-2.5 border-r border-base-200">
                        <div className="flex items-center gap-3 min-w-0">
                          <EmployeeAvatar employee={employee} />
                          <div className="min-w-0">
                            <p className="font-bold text-xs text-base-content truncate">
                              {employee.full_name}
                            </p>
                            <p className="text-[11px] text-base-content/55 truncate">
                              {employee.employee_code}
                              {employee.department_name
                                ? ` • ${employee.department_name}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => onCellClick?.(employee, targetDay.dateStr, rec)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${cfg.cellBg}`}
                        >
                          <span>{cfg.code}</span>
                          {cfg.code !== "-" && <span>{cfg.label}</span>}
                        </button>
                      </td>

                      <td className="px-3 py-2.5 text-base-content/80">
                        {dailyShiftName ? (
                          <div className="inline-flex flex-col">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-base-200 text-[11px] font-medium w-fit">
                              <Clock size={11} className="text-primary" />
                              {dailyShiftName}
                            </span>
                            {dailyShiftStart && (
                              <span className="text-[10px] font-mono text-base-content/55 mt-0.5 pl-0.5 whitespace-nowrap">
                                {formatTimeRangeBoth(dailyShiftStart, dailyShiftEnd)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-base-content/40">—</span>
                        )}
                      </td>

                      {/* CHECK IN COLUMN: Button when Check-In not happened -> opens modal; Time chip when checked in */}
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {isNonWorking ? (
                          <span className="text-base-content/40">—</span>
                        ) : dailyCheckInTime ? (
                          <button
                            type="button"
                            onClick={() => onCellClick?.(employee, targetDay.dateStr, rec)}
                            title="Click to review or modify Check-In details"
                            className="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 font-mono text-[11.5px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition cursor-pointer"
                          >
                            <span>{formatTime12h(dailyCheckInTime)}</span>
                            <span className="text-[10px] font-semibold opacity-75">
                              ({formatTime24h(dailyCheckInTime)})
                            </span>
                            <Edit3 size={10} className="opacity-50 group-hover:opacity-100" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenCheckIn?.(modalPayloadItem, targetDay.dateStr)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs transition cursor-pointer"
                          >
                            <LogIn size={12} />
                            <span>Check In</span>
                          </button>
                        )}
                      </td>

                      {/* CHECK OUT COLUMN: Disabled button until Check-In happens; Active button after Check-In; Time chip once checked out */}
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {isNonWorking ? (
                          <span className="text-base-content/40">—</span>
                        ) : dailyCheckOutTime ? (
                          <button
                            type="button"
                            onClick={() => onCellClick?.(employee, targetDay.dateStr, rec)}
                            title="Click to review or modify Check-Out details"
                            className="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/25 font-mono text-[11.5px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/15 transition cursor-pointer"
                          >
                            <span>{formatTime12h(dailyCheckOutTime)}</span>
                            <span className="text-[10px] font-semibold opacity-75">
                              ({formatTime24h(dailyCheckOutTime)})
                            </span>
                            <Edit3 size={10} className="opacity-50 group-hover:opacity-100" />
                          </button>
                        ) : dailyCheckInTime ? (
                          <button
                            type="button"
                            onClick={() => onOpenCheckOut?.(modalPayloadItem, targetDay.dateStr)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shadow-2xs transition cursor-pointer"
                          >
                            <LogOut size={12} />
                            <span>Check Out</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={true}
                            title="Check-In required before Check-Out"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-base-200 border border-base-300 text-base-content/45 text-[11px] font-bold opacity-60 cursor-not-allowed"
                          >
                            <LogOut size={12} />
                            <span>Check Out</span>
                          </button>
                        )}
                      </td>

                      <td className="px-3 py-2.5 font-semibold text-base-content">
                        {rec ? formatDurationMinutes(rec.total_work_minutes) : "—"}
                      </td>

                      <td className="px-3 py-2.5">
                        {rec ? (
                          <div className="flex flex-wrap gap-1">
                            {Number(rec.late_minutes) > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                                +{rec.late_minutes}m late
                              </span>
                            )}
                            {Number(rec.overtime_minutes) > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                +{formatDurationMinutes(rec.overtime_minutes)} OT
                              </span>
                            )}
                            {Number(rec.late_minutes || 0) === 0 &&
                              Number(rec.overtime_minutes || 0) === 0 && (
                                <span className="text-base-content/40">On time</span>
                              )}
                          </div>
                        ) : (
                          <span className="text-base-content/40">—</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-base-content/65 max-w-[200px] truncate">
                        {rec?.remarks || "—"}
                      </td>

                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onCellClick?.(employee, targetDay.dateStr, rec)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-base-300 hover:border-primary hover:text-primary text-[11px] font-bold transition cursor-pointer"
                        >
                          <Edit3 size={12} />
                          {rec ? "Edit" : "Mark"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            /* Monthly & Weekly Calendar Matrix Table */
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-base-200 bg-base-200/40">
                  <th className="sticky left-0 z-20 bg-base-100 px-4 py-2.5 min-w-[235px] sm:min-w-[255px] border-r border-base-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                        <Users size={13} /> Employee Name
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                        }
                        title={
                          sortOrder === "asc" ? "Sorted A-Z (click for Z-A)" : "Sorted Z-A"
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-base-300 bg-base-100 text-[10px] font-bold text-primary hover:bg-base-200 transition cursor-pointer"
                      >
                        {sortOrder === "asc" ? (
                          <ArrowDownAZ size={12} />
                        ) : (
                          <ArrowUpZA size={12} />
                        )}
                        {sortOrder === "asc" ? "A-Z" : "Z-A"}
                      </button>
                    </div>
                  </th>

                  {daysMeta.map((day) => (
                    <th
                      key={day.dateStr}
                      className={`px-1 py-2 text-center select-none border-r border-base-200/60 ${viewMode === "weekly" ? "min-w-[78px]" : "min-w-[36px]"
                        } ${day.isToday
                          ? "bg-primary/12 text-primary"
                          : day.isSunday
                            ? "bg-rose-500/8 text-rose-600 dark:text-rose-400"
                            : day.isSaturday
                              ? "bg-sky-500/8 text-sky-600 dark:text-sky-400"
                              : "text-base-content/70"
                        }`}
                    >
                      <div className="text-[9.5px] font-bold uppercase leading-tight opacity-75">
                        {day.dayName}
                      </div>
                      <div className="text-xs font-extrabold leading-tight mt-0.5">
                        {day.day}
                      </div>
                    </th>
                  ))}

                  {/* Summary Columns */}
                  <th
                    title="Present days"
                    className="px-2 py-2 text-center text-[11px] font-extrabold text-emerald-600 min-w-[34px] bg-base-200/50"
                  >
                    P
                  </th>
                  <th
                    title="Absent days"
                    className="px-2 py-2 text-center text-[11px] font-extrabold text-rose-600 min-w-[34px] bg-base-200/50"
                  >
                    A
                  </th>
                  <th
                    title="Late days"
                    className="px-2 py-2 text-center text-[11px] font-extrabold text-amber-600 min-w-[34px] bg-base-200/50"
                  >
                    L
                  </th>
                  <th
                    title="Leave days"
                    className="px-2 py-2 text-center text-[11px] font-extrabold text-indigo-600 min-w-[34px] bg-base-200/50"
                  >
                    LV
                  </th>
                  {viewMode === "weekly" && (
                    <th className="px-2.5 py-2 text-center text-[10.5px] font-extrabold text-base-content/75 min-w-[68px] bg-base-200/50">
                      HRS
                    </th>
                  )}
                  <th className="px-2.5 py-2 text-center text-[11px] font-extrabold text-base-content/80 min-w-[52px] bg-base-200/50">
                    %
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-base-200">
                {pagedRows.map((row) => {
                  const { employee, cells, summary } = row;
                  const rateTone =
                    summary.workingDenom === 0
                      ? "bg-base-200 text-base-content/50"
                      : summary.rate >= 85
                        ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                        : summary.rate >= 65
                          ? "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                          : "bg-rose-500/12 text-rose-700 dark:text-rose-300";

                  return (
                    <tr
                      key={employee.id}
                      className="hover:bg-base-200/35 transition-colors group"
                    >
                      <td
                        className="sticky left-0 z-10 bg-base-100 group-hover:bg-base-200/35 px-4 py-2 border-r border-base-200 transition-colors"
                        onMouseEnter={(e) =>
                          setHoverEmp({
                            employee,
                            summary,
                            rect: e.currentTarget.getBoundingClientRect(),
                          })
                        }
                        onMouseLeave={() => setHoverEmp(null)}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <EmployeeAvatar employee={employee} />
                          <div className="min-w-0">
                            <p className="font-bold text-[12.5px] text-base-content truncate leading-snug">
                              {employee.full_name}
                            </p>
                            <p className="text-[11px] text-base-content/55 truncate leading-snug">
                              {employee.employee_code}
                              {employee.department_name
                                ? ` • ${employee.department_name}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      {daysMeta.map((day) => {
                        const cell = cells[day.dateStr] || { code: "-", record: null };
                        const cfg =
                          ATTENDANCE_MATRIX_STATUS_CONFIG[cell.code] ||
                          ATTENDANCE_MATRIX_STATUS_CONFIG["-"];

                        const unrecordedWeekendClass =
                          cell.code === "-"
                            ? day.isSunday
                              ? "bg-rose-500/10 text-rose-500/70 border-transparent hover:border-rose-400/50"
                              : day.isSaturday
                                ? "bg-sky-500/10 text-sky-600/70 border-transparent hover:border-sky-400/50"
                                : cfg.cellBg
                            : cfg.cellBg;

                        return (
                          <td
                            key={day.dateStr}
                            className={`px-1 py-1.5 text-center border-r border-base-200/50 ${day.isToday
                              ? "bg-primary/5"
                              : day.isSunday
                                ? "bg-rose-500/[0.03]"
                                : day.isSaturday
                                  ? "bg-sky-500/[0.03]"
                                  : ""
                              }`}
                          >
                            <button
                              type="button"
                              onClick={() => onCellClick?.(employee, day.dateStr, cell.record)}
                              onMouseEnter={(e) => {
                                if (cell.record) {
                                  setHoverCell({
                                    employee,
                                    dayMeta: day,
                                    record: cell.record,
                                    rect: e.currentTarget.getBoundingClientRect(),
                                  });
                                }
                              }}
                              onMouseLeave={() => setHoverCell(null)}
                              title={
                                cell.record
                                  ? `${employee.full_name} • ${day.fullLabel}: ${cfg.label} (click to edit)`
                                  : `Mark attendance for ${employee.full_name} on ${day.fullLabel}`
                              }
                              className={`mx-auto inline-flex flex-col items-center justify-center rounded-lg border font-extrabold transition-all duration-150 cursor-pointer hover:scale-105 ${viewMode === "weekly"
                                ? "w-16 h-12 px-1 text-[11px]"
                                : "w-7 h-7 text-[11px]"
                                } ${unrecordedWeekendClass}`}
                            >
                              <span>{cfg.code}</span>
                              {viewMode === "weekly" && cell.record?.check_in_time && (
                                <span className="text-[8.5px] font-mono font-semibold opacity-85 leading-tight mt-0.5 whitespace-nowrap text-center">
                                  {formatTime12h(cell.record.check_in_time)}
                                  <span className="block text-[8px] opacity-75">
                                    ({formatTime24h(cell.record.check_in_time)})
                                  </span>
                                </span>
                              )}
                            </button>
                          </td>
                        );
                      })}

                      <td className="px-2 py-2 text-center text-xs font-extrabold text-emerald-600 bg-base-200/20">
                        {summary.present}
                      </td>
                      <td className="px-2 py-2 text-center text-xs font-extrabold text-rose-600 bg-base-200/20">
                        {summary.absent}
                      </td>
                      <td className="px-2 py-2 text-center text-xs font-extrabold text-amber-600 bg-base-200/20">
                        {summary.late}
                      </td>
                      <td className="px-2 py-2 text-center text-xs font-extrabold text-indigo-600 bg-base-200/20">
                        {summary.leave}
                      </td>
                      {viewMode === "weekly" && (
                        <td className="px-2.5 py-2 text-center text-[11px] font-bold text-base-content/80 bg-base-200/20 whitespace-nowrap">
                          {formatDurationMinutes(summary.workMinutes, "0h")}
                        </td>
                      )}
                      <td className="px-2 py-2 text-center bg-base-200/20">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-extrabold ${rateTone}`}
                        >
                          {summary.workingDenom > 0 ? `${summary.rate}%` : "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Strip: Summary + Export + Pagination */}
        <div className="px-4 sm:px-5 py-3 border-t border-base-200 bg-base-200/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-base-content/75">
              <CheckCircle2 size={14} className="text-emerald-500" />
              Avg Attendance:{" "}
              <strong className="text-base-content">{executiveMetrics.avgRate}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-base-content/60">
              <XCircle size={13} className="text-rose-500" />
              Absent: <strong className="text-base-content">{executiveMetrics.totalAbsent}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={handleInternalCsvExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 hover:border-primary hover:text-primary text-xs font-bold text-base-content transition cursor-pointer shadow-2xs"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>

        {totalItems > 0 && (
          <div className="px-4 sm:px-5 py-3 border-t border-base-200">
            <Pagination
              currentPage={safePage}
              totalItems={totalItems}
              pageSize={pageSize}
              pageSizeOptions={[10, 20, 50, 100]}
              onPageChange={(page) => setCurrentPage(page)}
              onPageSizeChange={(size) => {
                setPageSize(size === "All" ? Math.max(totalItems, 1) : Number(size) || 20);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* Floating Hover Tooltips */}
      <AttendanceHoverCard hoverData={hoverCell} />
      <EmployeeHoverCard hoverEmp={hoverEmp} />
    </div>
  );
}
