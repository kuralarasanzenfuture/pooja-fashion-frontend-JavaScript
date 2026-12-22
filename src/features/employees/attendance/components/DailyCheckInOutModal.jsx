import { useMemo, useState } from "react";
import {
  X,
  LogIn,
  LogOut,
  Clock,
  ShieldCheck,
  AlertCircle,
  Calendar,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../product-masters/products/components/FormSelect.jsx";
import { useBranchesLookup } from "../../../customers/hooks/useBranchesLookup.js";
import { useEmployeeSummary } from "../../staff/hooks/useEmployees.js";
import { useAllEmployeeShifts } from "../../shifts/hooks/useEmployeeShifts.js";
import { useShiftAssignmentsByEmployee } from "../../shift-assignments/hooks/useShiftAssignments.js";
import EmployeeAvatar from "../../staff/components/EmployeeAvatar.jsx";
import {
  extractEntity,
  extractList,
  formatDate,
  formatDurationMinutes,
  formatTimeBoth,
  formatTimeRangeBoth,
  resolveEmployeeAutoBranch,
  resolveEmployeeAutoShift,
} from "../../shared/utils/employeeHelper.js";

const nowIstHm = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());

const todayIstIso = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const parseHmToMins = (hm) => {
  const m = String(hm || "").trim().match(/^([01]\d|2[0-3]):([0-5]\d)/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
};

export default function DailyCheckInOutModal(props) {
  const { isOpen = false, mode = "check_in", item = null, attendanceDate = "", onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered || !item) return null;

  return (
    <div
      className={backdropClasses}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <DailyCheckInOutModalBody
          key={`${mode}-${item.employee_id}-${attendanceDate}-${isOpen ? "open" : "closed"}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function DailyCheckInOutModalBody({
  mode = "check_in",
  item,
  attendanceDate,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isCheckOut = mode === "check_out";
  const employeeId = item.employee_id || item.id;
  const companyId = item.company_id ? Number(item.company_id) : undefined;
  const todayStr = useMemo(() => todayIstIso(), []);

  const [branchId, setBranchId] = useState(
    item.branch_id ? String(item.branch_id) : ""
  );
  const [branchTouched, setBranchTouched] = useState(false);

  const [shiftId, setShiftId] = useState(
    item.shift_id ? String(item.shift_id) : ""
  );
  const [shiftTouched, setShiftTouched] = useState(false);

  const [timeHm, setTimeHm] = useState(() => {
    if (attendanceDate === todayStr) return nowIstHm();
    if (isCheckOut) {
      return item.shift_end_time ? String(item.shift_end_time).slice(0, 5) : "18:30";
    }
    return item.shift_start_time ? String(item.shift_start_time).slice(0, 5) : "09:30";
  });
  const [timeTouched, setTimeTouched] = useState(false);

  const [remarks, setRemarks] = useState(item.remarks || "");
  const [error, setError] = useState("");

  const { data: empSummaryResp } = useEmployeeSummary(employeeId, {}, { enabled: Boolean(employeeId) });
  const summaryEmployee = useMemo(() => extractEntity(empSummaryResp), [empSummaryResp]);

  const { data: empShiftAssignResp } = useShiftAssignmentsByEmployee(employeeId, {
    enabled: Boolean(employeeId),
  });
  const empShiftAssignments = useMemo(
    () => extractList(empShiftAssignResp, ["shift_assignments", "assignments"]),
    [empShiftAssignResp]
  );

  const resolvedCompanyId =
    companyId || (summaryEmployee?.company_id ? Number(summaryEmployee.company_id) : undefined);

  const { data: branchesResp } = useBranchesLookup(resolvedCompanyId, {
    enabled: Boolean(resolvedCompanyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);

  const { data: shiftsResp } = useAllEmployeeShifts(
    resolvedCompanyId ? { company_id: resolvedCompanyId } : {},
    { enabled: Boolean(resolvedCompanyId) }
  );
  const shifts = useMemo(() => extractList(shiftsResp, ["shifts"]), [shiftsResp]);

  const autoBranch = useMemo(
    () =>
      resolveEmployeeAutoBranch({
        employee: item,
        summaryEmployee,
        shiftAssignments: empShiftAssignments,
        branches,
      }),
    [item, summaryEmployee, empShiftAssignments, branches]
  );

  const effectiveBranchId = branchTouched
    ? branchId
    : branchId || autoBranch.branchId || "";

  const autoShift = useMemo(
    () =>
      resolveEmployeeAutoShift({
        summaryEmployee,
        shiftAssignments: empShiftAssignments,
        shifts,
        attendanceDate,
        branchId: effectiveBranchId,
      }),
    [summaryEmployee, empShiftAssignments, shifts, attendanceDate, effectiveBranchId]
  );

  const effectiveShiftId = shiftTouched
    ? shiftId
    : shiftId || autoShift.shiftId || "";

  const effectiveShiftObj = useMemo(() => {
    if (!effectiveShiftId) return null;
    const found = shifts.find((s) => String(s.id) === String(effectiveShiftId));
    if (found) return found;
    if (autoShift.shift && String(autoShift.shiftId) === String(effectiveShiftId)) {
      return autoShift.shift;
    }
    if (item.shift_id && String(item.shift_id) === String(effectiveShiftId)) {
      return {
        id: item.shift_id,
        shift_name: item.shift_name,
        shift_code: item.shift_code,
        start_time: item.shift_start_time,
        end_time: item.shift_end_time,
      };
    }
    return null;
  }, [effectiveShiftId, shifts, autoShift, item]);

  const effectiveTimeHm = useMemo(() => {
    if (timeTouched || attendanceDate === todayStr) return timeHm;
    if (isCheckOut && effectiveShiftObj?.end_time) {
      return String(effectiveShiftObj.end_time).slice(0, 5);
    }
    if (!isCheckOut && effectiveShiftObj?.start_time) {
      return String(effectiveShiftObj.start_time).slice(0, 5);
    }
    return timeHm;
  }, [timeTouched, attendanceDate, todayStr, isCheckOut, effectiveShiftObj, timeHm]);

  const branchOptions = useMemo(() => {
    const mapped = branches.map((b) => ({
      value: String(b.id),
      label: b.branch_name || b.branchName || `Branch #${b.id}`,
      sub: b.branch_code || b.branchCode || b.city || "",
    }));
    if (effectiveBranchId && !mapped.some((b) => String(b.value) === String(effectiveBranchId))) {
      mapped.unshift({
        value: String(effectiveBranchId),
        label: autoBranch.branchName || item.branch_name || `Branch #${effectiveBranchId}`,
        sub: autoBranch.branchCode || item.branch_code || "",
      });
    }
    return mapped;
  }, [branches, effectiveBranchId, autoBranch, item]);

  const shiftOptions = useMemo(() => {
    const mapped = shifts.map((s) => ({
      value: String(s.id),
      label: `${s.shift_name} (${s.shift_code})`,
      sub: formatTimeRangeBoth(s.start_time, s.end_time),
    }));
    if (
      effectiveShiftId &&
      !mapped.some((s) => String(s.value) === String(effectiveShiftId)) &&
      effectiveShiftObj
    ) {
      mapped.unshift({
        value: String(effectiveShiftId),
        label: `${effectiveShiftObj.shift_name} (${effectiveShiftObj.shift_code || "SHIFT"})`,
        sub: formatTimeRangeBoth(
          effectiveShiftObj.start_time,
          effectiveShiftObj.end_time
        ),
      });
    }
    return [{ value: "", label: "Auto / No Specific Shift" }, ...mapped];
  }, [shifts, effectiveShiftId, effectiveShiftObj]);

  const livePreview = useMemo(() => {
    const selectedMin = parseHmToMins(effectiveTimeHm);
    if (selectedMin === null) return null;

    if (!isCheckOut) {
      const startMin = parseHmToMins(effectiveShiftObj?.start_time);
      const grace = Number(effectiveShiftObj?.grace_minutes ?? item.resolved_shift_grace_minutes ?? 0);
      if (startMin === null) {
        return { label: "Status Preview", value: "Present", tone: "text-emerald-600" };
      }
      const late = Math.max(0, selectedMin - (startMin + grace));
      if (late > 0) {
        return {
          label: "Estimated Status",
          value: `Late (+${late} min)`,
          tone: "text-amber-600",
        };
      }
      return {
        label: "Estimated Status",
        value: "Present (On Time)",
        tone: "text-emerald-600",
      };
    }

    const inMin = parseHmToMins(item.check_in_time);
    if (inMin === null) return null;
    let span = selectedMin - inMin;
    if (span < 0) {
      const startMin = parseHmToMins(effectiveShiftObj?.start_time);
      const endMin = parseHmToMins(effectiveShiftObj?.end_time);
      const isOvernight = startMin !== null && endMin !== null && endMin <= startMin;
      if (isOvernight) span += 1440;
    }
    if (span < 0) {
      return {
        label: "Validation Warning",
        value: "Check-out cannot be earlier than check-in",
        tone: "text-rose-600",
      };
    }
    return {
      label: "Gross Duration",
      value: formatDurationMinutes(span),
      tone: "text-indigo-600",
    };
  }, [effectiveTimeHm, isCheckOut, effectiveShiftObj, item]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!effectiveTimeHm) {
      setError(`Please enter ${isCheckOut ? "check-out" : "check-in"} time.`);
      return;
    }
    if (isCheckOut) {
      const inMin = parseHmToMins(item.check_in_time);
      const outMin = parseHmToMins(effectiveTimeHm);
      const startMin = parseHmToMins(effectiveShiftObj?.start_time);
      const endMin = parseHmToMins(effectiveShiftObj?.end_time);
      const isOvernight = startMin !== null && endMin !== null && endMin <= startMin;
      if (inMin !== null && outMin !== null && outMin < inMin && !isOvernight) {
        setError("Check-Out time cannot be earlier than Check-In time.");
        return;
      }
    }

    const payload = {
      employee_id: Number(employeeId),
      attendance_date: attendanceDate,
      ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
      ...(effectiveBranchId ? { branch_id: Number(effectiveBranchId) } : {}),
      ...(effectiveShiftId ? { shift_id: Number(effectiveShiftId) } : {}),
      ...(isCheckOut
        ? { check_out_time: effectiveTimeHm }
        : { check_in_time: effectiveTimeHm }),
      remarks: remarks.trim() || null,
      attendance_source: "manual",
    };

    const ok = await onSubmit?.(payload);
    if (ok !== false) handleClose();
  };

  const empDisplay = {
    id: employeeId,
    full_name: item.employee_name || item.full_name || "Employee",
    employee_code: item.employee_code,
    department_name: item.department_name,
    profile_image_url: item.profile_image_url,
  };

  return (
    <>
      {/* Modal Header */}
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              isCheckOut
                ? "bg-amber-500/12 text-amber-600"
                : "bg-emerald-500/12 text-emerald-600"
            }`}
          >
            {isCheckOut ? <LogOut className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isCheckOut ? "Confirm Manual Check-Out" : "Confirm Manual Check-In"}
            </h3>
            <p className="text-xs text-base-content/55">
              Review details below and modify if needed before submitting
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Modal Form Body */}
      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto scrollbar-thin">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Employee + Date + Manual Source Summary Card */}
        <div className="p-3.5 rounded-2xl bg-base-200/55 border border-base-300 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <EmployeeAvatar employee={empDisplay} size="md" />
            <div className="min-w-0">
              <p className="font-bold text-sm text-base-content truncate">
                {empDisplay.full_name}
              </p>
              <p className="text-[11px] text-base-content/60 truncate">
                {empDisplay.employee_code}
                {empDisplay.department_name ? ` • ${empDisplay.department_name}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-base-100 border border-base-300 text-xs font-bold text-base-content">
              <Calendar size={12} className="text-primary" />
              {formatDate(attendanceDate)}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/25 text-xs font-bold text-primary">
              <ShieldCheck size={12} />
              Manual
            </span>
          </div>
        </div>

        {/* If Check-Out mode, show existing Check-In Time clearly */}
        {isCheckOut && (
          <div className="p-3 rounded-2xl bg-emerald-500/[0.08] border border-emerald-500/25 flex items-center justify-between text-xs">
            <span className="font-semibold text-base-content/75 inline-flex items-center gap-1.5">
              <LogIn size={14} className="text-emerald-600" />
              Checked In At:
            </span>
            <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-300">
              {formatTimeBoth(item.check_in_time)}
              {Number(item.late_minutes) > 0 ? ` (+${item.late_minutes}m late)` : ""}
            </span>
          </div>
        )}

        {/* Branch & Shift Selection (Auto-resolved, editable if needed) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormSelect
            label="Branch"
            value={effectiveBranchId}
            options={branchOptions}
            onChange={(val) => {
              setBranchTouched(true);
              setBranchId(val ? String(val) : "");
            }}
            badge={!branchTouched && effectiveBranchId ? "Auto" : null}
            placeholder="Auto (Primary Branch)"
            searchable={true}
            size="md"
          />

          <FormSelect
            label="Work Shift"
            value={effectiveShiftId}
            options={shiftOptions}
            onChange={(val) => {
              setShiftTouched(true);
              setShiftId(val ? String(val) : "");
            }}
            badge={!shiftTouched && effectiveShiftId ? "Auto" : null}
            placeholder="Auto (Assigned Shift)"
            searchable={true}
            size="md"
          />
        </div>

        {/* Check-In / Check-Out Time Input + Live Calculation Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-bold text-base-content/75">
                {isCheckOut ? "Check-Out Time (IST)" : "Check-In Time (IST)"}{" "}
                <span className="text-rose-500">*</span>
              </label>
              {effectiveTimeHm && (
                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[10.5px] font-bold">
                  {formatTimeBoth(effectiveTimeHm)}
                </span>
              )}
            </div>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="time"
                value={effectiveTimeHm}
                onChange={(e) => {
                  setTimeTouched(true);
                  setTimeHm(e.target.value);
                  if (error) setError("");
                }}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-base-200/50 border border-base-300 font-mono text-sm font-bold text-base-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {livePreview && (
            <div className="p-3 rounded-xl bg-base-200/55 border border-base-300 flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50">
                {livePreview.label}
              </span>
              <span className={`text-xs font-extrabold mt-0.5 ${livePreview.tone}`}>
                {livePreview.value}
              </span>
            </div>
          )}
        </div>

        {/* Remarks */}
        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1.5">
            Remarks / Note
          </label>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            maxLength={500}
            placeholder={
              isCheckOut
                ? "Optional check-out note or overtime reason..."
                : "Optional arrival note..."
            }
            className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Submit Actions */}
        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="clip-six"
            size="sm"
            icon={isCheckOut ? LogOut : LogIn}
            loading={saving}
          >
            {isCheckOut ? "Submit Check-Out" : "Submit Check-In"}
          </Button>
        </div>
      </form>
    </>
  );
}
