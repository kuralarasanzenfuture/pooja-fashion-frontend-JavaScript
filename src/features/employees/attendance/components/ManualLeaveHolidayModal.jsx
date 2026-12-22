import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { X, CalendarOff, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../product-masters/products/components/FormSelect.jsx";
import { CompanySelect } from "../../../company/components/index.js";
import { useBranchesLookup } from "../../../customers/hooks/useBranchesLookup.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useAllEmployees } from "../../staff/hooks/useEmployees.js";
import {
  ATTENDANCE_MANUAL_ENTRY_STATUSES,
  ATTENDANCE_STATUS_META,
  canUserSelectCompany,
  extractList,
} from "../../shared/utils/employeeHelper.js";

const todayIstIso = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const QUICK_LEAVE_REMARKS = [
  "Public / Store Holiday",
  "Weekly Scheduled Off",
  "Approved Casual Leave",
  "Medical / Sick Leave",
];

export default function ManualLeaveHolidayModal(props) {
  const { isOpen = false, onClose } = props;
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
        className={`w-full max-w-xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <ManualLeaveHolidayBody
          key={isOpen ? `manual-lh-${props.fixedEmployee?.id || "global"}` : "closed"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function ManualLeaveHolidayBody({
  fixedEmployee = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const [companyId, setCompanyId] = useState(
    () => String(fixedEmployee?.company_id || defaultCompanyId || userCompanyId || "")
  );
  const [targetScope, setTargetScope] = useState("employee"); // "employee" | "branch"
  const [employeeId, setEmployeeId] = useState(() =>
    fixedEmployee?.id ? String(fixedEmployee.id) : ""
  );
  const [branchId, setBranchId] = useState(() =>
    fixedEmployee?.primary_branch_id ? String(fixedEmployee.primary_branch_id) : ""
  );
  const [dateMode, setDateMode] = useState("single"); // "single" | "range"
  const [attendanceDate, setAttendanceDate] = useState(() => todayIstIso());
  const [fromDate, setFromDate] = useState(() => todayIstIso());
  const [toDate, setToDate] = useState(() => todayIstIso());
  const [status, setStatus] = useState("leave");
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState("");

  const resolvedCompanyId = companyId ? Number(companyId) : undefined;

  const { data: branchesResp } = useBranchesLookup(resolvedCompanyId, {
    enabled: Boolean(resolvedCompanyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);

  const { data: empResp } = useAllEmployees(
    resolvedCompanyId ? { company_id: resolvedCompanyId, employment_status: "active" } : {},
    { enabled: !fixedEmployee }
  );
  const employees = useMemo(() => extractList(empResp, ["employees"]), [empResp]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!fixedEmployee && targetScope === "employee" && !employeeId) {
      setError("Please select an employee.");
      return;
    }
    if (!fixedEmployee && targetScope === "branch" && !branchId) {
      setError("Please select a store branch.");
      return;
    }
    if (dateMode === "single" && !attendanceDate) {
      setError("Please select a date.");
      return;
    }
    if (dateMode === "range") {
      if (!fromDate || !toDate) {
        setError("Select both start and end dates.");
        return;
      }
      if (toDate < fromDate) {
        setError("End date must be on or after start date.");
        return;
      }
      const diffDays =
        Math.round(
          (new Date(`${toDate}T00:00:00Z`) - new Date(`${fromDate}T00:00:00Z`)) /
            (24 * 60 * 60 * 1000)
        ) + 1;
      if (diffDays > 31) {
        setError("Date range cannot exceed 31 days per entry.");
        return;
      }
    }

    const payload = {
      ...(resolvedCompanyId ? { company_id: resolvedCompanyId } : {}),
      ...(targetScope === "employee" || fixedEmployee
        ? {
            employee_id: Number(fixedEmployee?.id || employeeId),
            ...(branchId ? { branch_id: Number(branchId) } : {}),
          }
        : {
            branch_id: Number(branchId),
          }),
      ...(dateMode === "single"
        ? { attendance_date: attendanceDate }
        : { from_date: fromDate, to_date: toDate }),
      attendance_status: status,
      remarks: remarks.trim() || null,
    };

    const ok = await onSubmit?.(payload);
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center">
            <CalendarOff className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              Mark Leave, Holiday or Week Off
            </h3>
            <p className="text-xs text-base-content/55">
              Apply non-working status for an employee or entire active branch across 1–31 days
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

        {!fixedEmployee && canSelectCompany && (
          <CompanySelect
            value={companyId}
            onChange={(val) => {
              setCompanyId(val ? String(val) : "");
              setEmployeeId("");
              setBranchId("");
            }}
            label="Company Scope"
            placeholder="-- Select Company --"
          />
        )}

        {!fixedEmployee && (
          <div className="flex items-center gap-2 p-1 rounded-2xl bg-base-200/70 border border-base-300 w-fit">
            {[
              { id: "employee", label: "Single Employee" },
              { id: "branch", label: "Entire Branch Roster" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTargetScope(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  targetScope === opt.id
                    ? "bg-base-100 text-primary shadow-2xs"
                    : "text-base-content/65 hover:text-base-content"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {fixedEmployee ? (
          <div className="p-3.5 rounded-2xl bg-base-200/55 border border-base-300 flex items-center justify-between text-xs">
            <span className="font-bold text-sm text-base-content">{fixedEmployee.full_name}</span>
            <span className="font-mono font-bold text-primary">{fixedEmployee.employee_code}</span>
          </div>
        ) : targetScope === "employee" ? (
          <FormSelect
            label="Employee"
            value={employeeId}
            options={employees.map((e) => ({
              value: String(e.id),
              label: e.full_name || `${e.first_name || ""} ${e.last_name || ""}`,
              sub: [e.employee_code, e.primary_branch_name].filter(Boolean).join(" • "),
            }))}
            onChange={(val) => {
              const id = val ? String(val) : "";
              setEmployeeId(id);
              const emp = employees.find((e) => String(e.id) === id);
              if (emp?.company_id && !companyId) setCompanyId(String(emp.company_id));
            }}
            required={true}
            placeholder="-- Select Employee --"
            searchable={true}
            size="md"
          />
        ) : (
          <FormSelect
            label="Branch (marks all active assigned staff)"
            value={branchId}
            options={branches.map((b) => ({
              value: String(b.id),
              label: b.branch_name || b.branchName || `Branch #${b.id}`,
              sub: b.branch_code || b.city || "",
            }))}
            onChange={(val) => setBranchId(val ? String(val) : "")}
            required={true}
            disabled={!resolvedCompanyId}
            placeholder="-- Select Store Branch --"
            searchable={true}
            size="md"
          />
        )}

        {/* Entry Status Pills */}
        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-2">
            Attendance Type <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ATTENDANCE_MANUAL_ENTRY_STATUSES.map((st) => {
              const meta = ATTENDANCE_STATUS_META[st];
              const active = status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    active
                      ? `${meta.badge} ring-2 ring-primary/25`
                      : "bg-base-100 border-base-300 text-base-content/70 hover:bg-base-200/50"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date Mode */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-base-content/75">Date Selection</label>
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setDateMode("single")}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  dateMode === "single"
                    ? "bg-primary/12 text-primary"
                    : "text-base-content/55 hover:bg-base-200"
                }`}
              >
                Single Day
              </button>
              <button
                type="button"
                onClick={() => setDateMode("range")}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  dateMode === "range"
                    ? "bg-primary/12 text-primary"
                    : "text-base-content/55 hover:bg-base-200"
                }`}
              >
                Date Range (max 31 days)
              </button>
            </div>
          </div>

          {dateMode === "single" ? (
            <DatePicker
              value={attendanceDate}
              onChange={(v) => setAttendanceDate(v)}
              required={true}
              size="md"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <DatePicker
                label="From Date"
                value={fromDate}
                onChange={(v) => setFromDate(v)}
                required={true}
                size="md"
              />
              <DatePicker
                label="To Date"
                value={toDate}
                min={fromDate}
                onChange={(v) => setToDate(v)}
                required={true}
                size="md"
                showQuickChips={false}
              />
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
            <label className="block text-xs font-bold text-base-content/75">Remarks</label>
            <div className="flex flex-wrap gap-1">
              {QUICK_LEAVE_REMARKS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRemarks(r)}
                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-base-200 hover:bg-primary/15 hover:text-primary text-base-content/70 transition-colors cursor-pointer"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            maxLength={500}
            placeholder="Reason for leave, festival holiday name, or off-day note..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
          />
        </div>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={CheckCircle2} loading={saving}>
            Apply {ATTENDANCE_STATUS_META[status]?.label || status}
          </Button>
        </div>
      </form>
    </>
  );
}
