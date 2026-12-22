import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  X,
  UserCheck,
  Save,
  Plus,
  AlertCircle,
  Clock,
  Sliders,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../product-masters/products/components/FormSelect.jsx";
import { CompanySelect } from "../../../company/components/index.js";
import { useBranchesLookup } from "../../../customers/hooks/useBranchesLookup.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useAllEmployees, useEmployeeSummary } from "../../staff/hooks/useEmployees.js";
import { useAllEmployeeShifts } from "../../shifts/hooks/useEmployeeShifts.js";
import { useShiftAssignmentsByEmployee } from "../../shift-assignments/hooks/useShiftAssignments.js";
import {
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_META,
  canUserSelectCompany,
  extractEntity,
  extractList,
  formatTimeBoth,
  formatTimeRangeBoth,
  resolveEmployeeAutoBranch,
  resolveEmployeeAutoShift,
  sanitizeDigits,
} from "../../shared/utils/employeeHelper.js";

const todayIstIso = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const NON_WORKING_SET = new Set(["absent", "leave", "holiday", "week_off"]);

export default function AttendanceFormModal(props) {
  const { isOpen = false, initialData = null, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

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
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <AttendanceFormBody
          key={
            initialData?.id
              ? `edit-att-${initialData.id}-${props.isOpen ? "open" : "closed"}`
              : `new-att-${props.fixedEmployee?.id || "global"}-${props.defaultDate || "today"}-${
                  props.isOpen ? "open" : "closed"
                }`
          }
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function AttendanceFormBody({
  initialData = null,
  fixedEmployee = null,
  defaultCompanyId = "",
  defaultDate = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const initialCompanyId =
    initialData?.company_id ||
    fixedEmployee?.company_id ||
    defaultCompanyId ||
    userCompanyId ||
    "";

  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          company_id: initialData.company_id ? String(initialData.company_id) : String(initialCompanyId),
          employee_id: initialData.employee_id ? String(initialData.employee_id) : "",
          branch_id: initialData.branch_id ? String(initialData.branch_id) : "",
          shift_id: initialData.shift_id ? String(initialData.shift_id) : "",
          attendance_date: initialData.attendance_date || todayIstIso(),
          attendance_status: initialData.attendance_status || "",
          check_in_time: initialData.check_in_time || "",
          check_out_time: initialData.check_out_time || "",
          deduct_break: true,
          recalculate: true,
          manual_metrics: false,
          total_work_minutes: String(initialData.total_work_minutes ?? 0),
          overtime_minutes: String(initialData.overtime_minutes ?? 0),
          late_minutes: String(initialData.late_minutes ?? 0),
          early_departure_minutes: String(initialData.early_departure_minutes ?? 0),
          remarks: initialData.remarks || "",
          upsert: true,
        }
      : {
          company_id: String(initialCompanyId),
          employee_id: fixedEmployee?.id ? String(fixedEmployee.id) : "",
          branch_id: fixedEmployee?.primary_branch_id ? String(fixedEmployee.primary_branch_id) : "",
          shift_id: "",
          attendance_date: defaultDate || todayIstIso(),
          attendance_status: "",
          check_in_time: "09:30",
          check_out_time: "18:30",
          deduct_break: true,
          recalculate: true,
          manual_metrics: false,
          total_work_minutes: "",
          overtime_minutes: "",
          late_minutes: "",
          early_departure_minutes: "",
          remarks: "",
          upsert: true,
        }
  );
  const [error, setError] = useState("");
  const [branchTouched, setBranchTouched] = useState(false);
  const [shiftTouched, setShiftTouched] = useState(false);
  const [timesTouched, setTimesTouched] = useState(false);

  const scopedCompanyId = fixedEmployee?.company_id
    ? Number(fixedEmployee.company_id)
    : form.company_id
    ? Number(form.company_id)
    : undefined;

  const { data: employeesResp } = useAllEmployees(
    scopedCompanyId ? { company_id: scopedCompanyId } : {},
    { enabled: !fixedEmployee && !isEdit }
  );
  const employees = useMemo(() => extractList(employeesResp, ["employees"]), [employeesResp]);

  const selectedEmployee = useMemo(() => {
    if (fixedEmployee) return fixedEmployee;
    return employees.find((e) => String(e.id) === String(form.employee_id)) || null;
  }, [fixedEmployee, employees, form.employee_id]);

  const activeEmpId = form.employee_id || fixedEmployee?.id || initialData?.employee_id || "";

  const { data: empSummaryResp } = useEmployeeSummary(
    activeEmpId,
    {},
    { enabled: Boolean(activeEmpId) && !isEdit }
  );
  const summaryEmployee = useMemo(() => extractEntity(empSummaryResp), [empSummaryResp]);

  const { data: empShiftAssignResp } = useShiftAssignmentsByEmployee(activeEmpId, {
    enabled: Boolean(activeEmpId) && !isEdit,
  });
  const empShiftAssignments = useMemo(
    () => extractList(empShiftAssignResp, ["shift_assignments", "assignments"]),
    [empShiftAssignResp]
  );

  const resolvedCompanyId =
    scopedCompanyId ||
    (selectedEmployee?.company_id ? Number(selectedEmployee.company_id) : undefined) ||
    (summaryEmployee?.company_id ? Number(summaryEmployee.company_id) : undefined);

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
        employee: selectedEmployee,
        summaryEmployee,
        shiftAssignments: empShiftAssignments,
        branches,
      }),
    [selectedEmployee, summaryEmployee, empShiftAssignments, branches]
  );

  const effectiveBranchId = isEdit || branchTouched
    ? form.branch_id
    : autoBranch.branchId || form.branch_id;

  const autoShift = useMemo(
    () =>
      resolveEmployeeAutoShift({
        summaryEmployee,
        shiftAssignments: empShiftAssignments,
        shifts,
        attendanceDate: form.attendance_date,
        branchId: effectiveBranchId,
      }),
    [summaryEmployee, empShiftAssignments, shifts, form.attendance_date, effectiveBranchId]
  );

  const effectiveShiftId = isEdit || shiftTouched
    ? form.shift_id
    : autoShift.shiftId || form.shift_id;

  const effectiveShiftObj = useMemo(() => {
    if (!effectiveShiftId) return null;
    const matched = shifts.find((s) => String(s.id) === String(effectiveShiftId));
    if (matched) return matched;
    if (autoShift.shift && String(autoShift.shiftId) === String(effectiveShiftId)) {
      return autoShift.shift;
    }
    return null;
  }, [effectiveShiftId, shifts, autoShift]);

  const isNonWorking = NON_WORKING_SET.has(form.attendance_status);

  const effectiveCheckInTime =
    !isEdit && !timesTouched && !isNonWorking && effectiveShiftObj?.start_time
      ? String(effectiveShiftObj.start_time).slice(0, 5)
      : form.check_in_time;

  const effectiveCheckOutTime =
    !isEdit && !timesTouched && !isNonWorking && effectiveShiftObj?.end_time
      ? String(effectiveShiftObj.end_time).slice(0, 5)
      : form.check_out_time;

  const employeeOptions = useMemo(
    () =>
      employees.map((e) => ({
        value: String(e.id),
        label: e.full_name || `${e.first_name || ""} ${e.last_name || ""}`.trim() || `Employee #${e.id}`,
        sub: [e.employee_code, e.department_name, e.primary_branch_name].filter(Boolean).join(" • "),
      })),
    [employees]
  );

  const branchOptions = useMemo(() => {
    const mapped = branches.map((b) => ({
      value: String(b.id),
      label: b.branch_name || b.branchName || `Branch #${b.id}`,
      sub: b.branch_code || b.branchCode || b.city || "",
    }));
    if (
      effectiveBranchId &&
      !mapped.some((b) => String(b.value) === String(effectiveBranchId))
    ) {
      mapped.unshift({
        value: String(effectiveBranchId),
        label:
          autoBranch.branchName ||
          selectedEmployee?.primary_branch_name ||
          `Branch #${effectiveBranchId}`,
        sub: autoBranch.branchCode || selectedEmployee?.primary_branch_code || "",
      });
    }
    return [
      ...(isEdit ? [] : [{ value: "", label: "Auto (Primary / Active Branch)" }]),
      ...mapped,
    ];
  }, [branches, effectiveBranchId, autoBranch, selectedEmployee, isEdit]);

  const shiftOptions = useMemo(() => {
    const mapped = shifts.map((s) => ({
      value: String(s.id),
      label: `${s.shift_name} (${s.shift_code})`,
      sub: formatTimeRangeBoth(s.start_time, s.end_time),
    }));
    if (
      effectiveShiftId &&
      !mapped.some((s) => String(s.value) === String(effectiveShiftId)) &&
      autoShift.shift
    ) {
      mapped.unshift({
        value: String(effectiveShiftId),
        label: `${autoShift.shift.shift_name} (${autoShift.shift.shift_code || "SHIFT"})`,
        sub: formatTimeRangeBoth(
          autoShift.shift.start_time,
          autoShift.shift.end_time
        ),
      });
    }
    return [
      { value: "", label: "Auto (Assigned Shift on Date)" },
      ...mapped,
    ];
  }, [shifts, effectiveShiftId, autoShift]);

  const statusOptions = useMemo(
    () => [
      { value: "", label: "Auto Compute from Check-In / Shift" },
      ...ATTENDANCE_STATUSES.map((st) => ({
        value: st,
        label: ATTENDANCE_STATUS_META[st]?.label || st,
      })),
    ],
    []
  );

  const handleEmployeePick = (empIdVal) => {
    const nextId = empIdVal ? String(empIdVal) : "";
    const emp = employees.find((e) => String(e.id) === nextId);
    setBranchTouched(false);
    setShiftTouched(false);
    setTimesTouched(false);
    setForm((prev) => ({
      ...prev,
      employee_id: nextId,
      company_id: emp?.company_id ? String(emp.company_id) : prev.company_id,
      branch_id: emp?.primary_branch_id ? String(emp.primary_branch_id) : "",
      shift_id: "",
    }));
    if (error) setError("");
  };

  const handleStatusChange = (val) => {
    const next = val || "";
    setForm((prev) => ({
      ...prev,
      attendance_status: next,
      ...(NON_WORKING_SET.has(next)
        ? { check_in_time: "", check_out_time: "" }
        : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isEdit && !form.employee_id) {
      setError("Please select an employee.");
      return;
    }
    if (!isEdit && !form.attendance_date) {
      setError("Attendance date is required.");
      return;
    }

    const basePayload = {
      ...(effectiveBranchId ? { branch_id: Number(effectiveBranchId) } : {}),
      shift_id: effectiveShiftId ? Number(effectiveShiftId) : null,
      ...(form.attendance_status ? { attendance_status: form.attendance_status } : {}),
      check_in_time: effectiveCheckInTime || null,
      check_out_time: effectiveCheckOutTime || null,
      deduct_break: Boolean(form.deduct_break),
      ...(form.manual_metrics
        ? {
            ...(form.total_work_minutes !== ""
              ? { total_work_minutes: Number(form.total_work_minutes) }
              : {}),
            ...(form.overtime_minutes !== ""
              ? { overtime_minutes: Number(form.overtime_minutes) }
              : {}),
            ...(form.late_minutes !== "" ? { late_minutes: Number(form.late_minutes) } : {}),
            ...(form.early_departure_minutes !== ""
              ? { early_departure_minutes: Number(form.early_departure_minutes) }
              : {}),
          }
        : {}),
      remarks: form.remarks.trim() || null,
    };

    const payload = isEdit
      ? {
          ...basePayload,
          recalculate: form.manual_metrics ? false : Boolean(form.recalculate),
        }
      : {
          ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
          employee_id: Number(form.employee_id),
          attendance_date: form.attendance_date,
          ...basePayload,
          upsert: Boolean(form.upsert),
        };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Update Attendance Record" : "Mark Employee Attendance"}
            </h3>
            <p className="text-xs text-base-content/55">
              {isEdit
                ? `Recalculates work, overtime, and late minutes for ${initialData.attendance_date}`
                : "Auto-calculates late, overtime & work minutes from the employee's assigned shift"}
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

      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto scrollbar-thin">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!isEdit && !fixedEmployee && canSelectCompany && (
          <CompanySelect
            value={form.company_id}
            onChange={(val) => {
              setBranchTouched(false);
              setShiftTouched(false);
              setTimesTouched(false);
              setForm((prev) => ({
                ...prev,
                company_id: val ? String(val) : "",
                employee_id: "",
                branch_id: "",
                shift_id: "",
              }));
            }}
            label="Company Scope"
            placeholder="-- Select Company --"
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
          {fixedEmployee || isEdit ? (
            <div className="p-3 rounded-2xl bg-base-200/55 border border-base-300 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
                  Employee
                </span>
                <span className="font-bold text-sm text-base-content truncate block">
                  {fixedEmployee?.full_name ||
                    initialData?.employee_name ||
                    `Employee #${form.employee_id}`}
                </span>
              </div>
              {(fixedEmployee?.employee_code || initialData?.employee_code) && (
                <span className="px-2 py-0.5 rounded-lg font-mono text-[11px] font-bold bg-primary/10 text-primary border border-primary/20 shrink-0">
                  {fixedEmployee?.employee_code || initialData?.employee_code}
                </span>
              )}
            </div>
          ) : (
            <FormSelect
              label="Employee"
              value={form.employee_id}
              options={employeeOptions}
              onChange={handleEmployeePick}
              required={true}
              placeholder="-- Select Employee --"
              searchPlaceholder="Search employee by name or code..."
              searchable={true}
              size="md"
            />
          )}

          {isEdit ? (
            <div className="p-3 rounded-2xl bg-base-200/55 border border-base-300 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
                Attendance Date
              </span>
              <span className="font-mono font-bold text-sm text-base-content mt-0.5 block">
                {form.attendance_date}
              </span>
            </div>
          ) : (
            <DatePicker
              label="Attendance Date"
              value={form.attendance_date}
              onChange={(v) => setForm((p) => ({ ...p, attendance_date: v }))}
              required={true}
              size="md"
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormSelect
            label="Branch"
            value={effectiveBranchId}
            options={branchOptions}
            onChange={(v) => {
              setBranchTouched(true);
              setForm((p) => ({ ...p, branch_id: v ? String(v) : "" }));
            }}
            disabled={!resolvedCompanyId}
            badge={!isEdit && !branchTouched && effectiveBranchId ? "Auto" : null}
            placeholder="Auto (Primary / Active Branch)"
            searchable={true}
            size="md"
          />

          <FormSelect
            label="Work Shift"
            value={effectiveShiftId}
            options={shiftOptions}
            onChange={(v) => {
              setShiftTouched(true);
              setForm((p) => ({ ...p, shift_id: v ? String(v) : "" }));
            }}
            disabled={!resolvedCompanyId}
            badge={
              !isEdit && !shiftTouched && effectiveShiftId
                ? autoShift.source === "assigned"
                  ? "Assigned Shift"
                  : "Auto"
                : null
            }
            placeholder="Auto (Assigned Shift)"
            searchable={true}
            size="md"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FormSelect
            label="Attendance Status"
            value={form.attendance_status}
            options={statusOptions}
            onChange={handleStatusChange}
            searchable={false}
            size="md"
          />

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-bold text-base-content/75">
                Check-In Time (IST)
              </label>
              {effectiveCheckInTime && (
                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[10px] font-bold">
                  {formatTimeBoth(effectiveCheckInTime)}
                </span>
              )}
            </div>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="time"
                value={effectiveCheckInTime}
                onChange={(e) => {
                  setTimesTouched(true);
                  const nextIn = e.target.value;
                  setForm((p) => ({
                    ...p,
                    check_in_time: nextIn,
                    check_out_time: timesTouched ? p.check_out_time : effectiveCheckOutTime,
                  }));
                }}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-base-200/50 border border-base-300 font-mono text-sm text-base-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-bold text-base-content/75">
                Check-Out Time (IST)
              </label>
              {effectiveCheckOutTime && (
                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[10px] font-bold">
                  {formatTimeBoth(effectiveCheckOutTime)}
                </span>
              )}
            </div>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="time"
                value={effectiveCheckOutTime}
                onChange={(e) => {
                  setTimesTouched(true);
                  const nextOut = e.target.value;
                  setForm((p) => ({
                    ...p,
                    check_in_time: timesTouched ? p.check_in_time : effectiveCheckInTime,
                    check_out_time: nextOut,
                  }));
                }}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-base-200/50 border border-base-300 font-mono text-sm text-base-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {/* Calculation & Override Options */}
        <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <label className="inline-flex items-center gap-2 font-semibold text-base-content cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.deduct_break)}
                onChange={(e) => setForm((p) => ({ ...p, deduct_break: e.target.checked }))}
                className="checkbox checkbox-primary checkbox-xs"
              />
              <span>Deduct shift break minutes</span>
            </label>

            {!isEdit && (
              <label className="inline-flex items-center gap-2 font-semibold text-base-content cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.upsert)}
                  onChange={(e) => setForm((p) => ({ ...p, upsert: e.target.checked }))}
                  className="checkbox checkbox-primary checkbox-xs"
                />
                <span>Update if record exists for date</span>
              </label>
            )}

            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, manual_metrics: !p.manual_metrics }))}
              className="inline-flex items-center gap-1 font-bold text-primary hover:underline cursor-pointer ml-auto"
            >
              <Sliders className="w-3.5 h-3.5" />
              {form.manual_metrics ? "Use Auto Calculation" : "Manual Minute Overrides"}
            </button>
          </div>

          {form.manual_metrics && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-base-300/70">
              <div>
                <label className="block text-[10px] font-bold uppercase text-base-content/60 mb-1">
                  Work Mins
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.total_work_minutes}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, total_work_minutes: sanitizeDigits(e.target.value, 4) }))
                  }
                  placeholder="480"
                  className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs text-base-content focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-base-content/60 mb-1">
                  Overtime Mins
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.overtime_minutes}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, overtime_minutes: sanitizeDigits(e.target.value, 4) }))
                  }
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs text-base-content focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-base-content/60 mb-1">
                  Late Mins
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.late_minutes}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, late_minutes: sanitizeDigits(e.target.value, 4) }))
                  }
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs text-base-content focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-base-content/60 mb-1">
                  Early Out Mins
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.early_departure_minutes}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      early_departure_minutes: sanitizeDigits(e.target.value, 4),
                    }))
                  }
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs text-base-content focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1.5">
            Remarks / HR Notes
          </label>
          <textarea
            rows={2}
            value={form.remarks}
            onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))}
            maxLength={500}
            placeholder="Optional note about shift arrival, permission, or late justification..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={isEdit ? Save : Plus} loading={saving}>
            {isEdit ? "Update Attendance" : "Save Attendance"}
          </Button>
        </div>
      </form>
    </>
  );
}
