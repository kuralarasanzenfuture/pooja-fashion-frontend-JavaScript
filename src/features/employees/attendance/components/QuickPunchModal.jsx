import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  X,
  Fingerprint,
  LogIn,
  LogOut,
  Coffee,
  Play,
  AlertCircle,
  Cpu,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../product-masters/products/components/FormSelect.jsx";
import { CompanySelect } from "../../../company/components/index.js";
import { useBranchesLookup } from "../../../customers/hooks/useBranchesLookup.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useAllEmployees, useEmployeeSummary } from "../../staff/hooks/useEmployees.js";
import {
  ATTENDANCE_EVENTS,
  ATTENDANCE_EVENT_META,
  ATTENDANCE_SOURCES,
  ATTENDANCE_SOURCE_META,
  canUserSelectCompany,
  extractEntity,
  extractList,
  formatTimeBoth,
  resolveEmployeeAutoBranch,
} from "../../shared/utils/employeeHelper.js";

const nowIstParts = () => {
  const d = new Date();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  return { date, time };
};

const EVENT_ICONS = {
  check_in: LogIn,
  check_out: LogOut,
  break_start: Coffee,
  break_end: Play,
};

export default function QuickPunchModal(props) {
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
        <QuickPunchBody
          key={isOpen ? `punch-${props.fixedEmployee?.id || "global"}` : "closed"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function QuickPunchBody({
  fixedEmployee = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";
  const initialNow = nowIstParts();

  const [form, setForm] = useState({
    company_id: String(fixedEmployee?.company_id || defaultCompanyId || userCompanyId || ""),
    employee_id: fixedEmployee?.id ? String(fixedEmployee.id) : "",
    branch_id: fixedEmployee?.primary_branch_id ? String(fixedEmployee.primary_branch_id) : "",
    attendance_event: "check_in",
    attendance_source: "manual",
    use_current_time: true,
    event_date: initialNow.date,
    event_time_hm: initialNow.time,
    device_name: "",
    device_identifier: "",
    external_event_id: "",
    remarks: "",
    deduct_break: true,
    sync_daily_attendance: true,
  });
  const [error, setError] = useState("");
  const [branchTouched, setBranchTouched] = useState(false);

  const scopedCompanyId = fixedEmployee?.company_id
    ? Number(fixedEmployee.company_id)
    : form.company_id
    ? Number(form.company_id)
    : undefined;

  const { data: empResp } = useAllEmployees(
    scopedCompanyId ? { company_id: scopedCompanyId, employment_status: "active" } : { employment_status: "active" },
    { enabled: !fixedEmployee }
  );
  const employees = useMemo(() => extractList(empResp, ["employees"]), [empResp]);

  const selectedEmployee = useMemo(() => {
    if (fixedEmployee) return fixedEmployee;
    return employees.find((e) => String(e.id) === String(form.employee_id)) || null;
  }, [fixedEmployee, employees, form.employee_id]);

  const activeEmpId = form.employee_id || fixedEmployee?.id || "";

  const { data: empSummaryResp } = useEmployeeSummary(
    activeEmpId,
    {},
    { enabled: Boolean(activeEmpId) }
  );
  const summaryEmployee = useMemo(() => extractEntity(empSummaryResp), [empSummaryResp]);

  const resolvedCompanyId =
    scopedCompanyId ||
    (selectedEmployee?.company_id ? Number(selectedEmployee.company_id) : undefined) ||
    (summaryEmployee?.company_id ? Number(summaryEmployee.company_id) : undefined);

  const { data: branchesResp } = useBranchesLookup(resolvedCompanyId, {
    enabled: Boolean(resolvedCompanyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);

  const autoBranch = useMemo(
    () =>
      resolveEmployeeAutoBranch({
        employee: selectedEmployee,
        summaryEmployee,
        branches,
      }),
    [selectedEmployee, summaryEmployee, branches]
  );

  const effectiveBranchId = branchTouched
    ? form.branch_id
    : autoBranch.branchId || form.branch_id;

  const branchOptions = useMemo(() => {
    const mapped = branches.map((b) => ({
      value: String(b.id),
      label: b.branch_name || b.branchName || `Branch #${b.id}`,
      sub: b.branch_code || "",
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
    return [{ value: "", label: "Auto (Employee Primary Branch)" }, ...mapped];
  }, [branches, effectiveBranchId, autoBranch, selectedEmployee]);

  const showDeviceFields =
    form.attendance_source === "biometric" || form.attendance_source === "rfid";

  const handleEmployeePick = (empIdVal) => {
    const id = empIdVal ? String(empIdVal) : "";
    const emp = employees.find((e) => String(e.id) === id);
    setBranchTouched(false);
    setForm((prev) => ({
      ...prev,
      employee_id: id,
      company_id: emp?.company_id ? String(emp.company_id) : prev.company_id,
      branch_id: emp?.primary_branch_id ? String(emp.primary_branch_id) : "",
    }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.employee_id) {
      setError("Please select an employee.");
      return;
    }
    if (!form.use_current_time && (!form.event_date || !form.event_time_hm)) {
      setError("Please provide both punch date and time.");
      return;
    }

    const payload = {
      ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
      employee_id: Number(form.employee_id),
      ...(effectiveBranchId ? { branch_id: Number(effectiveBranchId) } : {}),
      attendance_event: form.attendance_event,
      attendance_source: form.attendance_source,
      ...(!form.use_current_time
        ? { event_time: `${form.event_date} ${form.event_time_hm}` }
        : {}),
      ...(form.device_name.trim() ? { device_name: form.device_name.trim() } : {}),
      ...(form.device_identifier.trim()
        ? { device_identifier: form.device_identifier.trim() }
        : {}),
      ...(form.external_event_id.trim()
        ? { external_event_id: form.external_event_id.trim() }
        : {}),
      remarks: form.remarks.trim() || null,
      deduct_break: Boolean(form.deduct_break),
      sync_daily_attendance: Boolean(form.sync_daily_attendance),
    };

    const ok = await onSubmit?.(payload);
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <Fingerprint className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">Record Attendance Punch</h3>
            <p className="text-xs text-base-content/55">
              Logs punch event and updates daily attendance & work duration automatically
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
            value={form.company_id}
            onChange={(val) => {
              setBranchTouched(false);
              setForm((prev) => ({
                ...prev,
                company_id: val ? String(val) : "",
                employee_id: "",
                branch_id: "",
              }));
            }}
            label="Company Scope"
            placeholder="-- Select Company --"
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
          {fixedEmployee ? (
            <div className="p-3 rounded-2xl bg-base-200/55 border border-base-300 flex items-center justify-between text-xs">
              <span className="font-bold text-sm text-base-content truncate">
                {fixedEmployee.full_name}
              </span>
              <span className="font-mono font-bold text-primary shrink-0">
                {fixedEmployee.employee_code}
              </span>
            </div>
          ) : (
            <FormSelect
              label="Employee"
              value={form.employee_id}
              options={employees.map((e) => ({
                value: String(e.id),
                label: e.full_name || `${e.first_name || ""} ${e.last_name || ""}`,
                sub: [e.employee_code, e.primary_branch_name].filter(Boolean).join(" • "),
              }))}
              onChange={handleEmployeePick}
              required={true}
              placeholder="-- Select Employee --"
              searchable={true}
              size="md"
            />
          )}

          <FormSelect
            label="Branch"
            value={effectiveBranchId}
            options={branchOptions}
            onChange={(val) => {
              setBranchTouched(true);
              setForm((p) => ({ ...p, branch_id: val ? String(val) : "" }));
            }}
            badge={!branchTouched && effectiveBranchId ? "Auto" : null}
            placeholder="Auto (Employee Primary Branch)"
            disabled={!resolvedCompanyId}
            searchable={true}
            size="md"
          />
        </div>

        {/* Visual 4-Tile Event Selector */}
        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-2">
            Punch Event <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ATTENDANCE_EVENTS.map((ev) => {
              const Icon = EVENT_ICONS[ev] || Fingerprint;
              const meta = ATTENDANCE_EVENT_META[ev];
              const active = form.attendance_event === ev;
              return (
                <button
                  key={ev}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, attendance_event: ev }))}
                  className={`p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                    active
                      ? `${meta.badge} ring-2 ring-primary/25 shadow-xs`
                      : "bg-base-100 border-base-300 text-base-content/70 hover:bg-base-200/50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
          <FormSelect
            label="Punch Source"
            value={form.attendance_source}
            options={ATTENDANCE_SOURCES.map((src) => ({
              value: src,
              label: ATTENDANCE_SOURCE_META[src]?.label || src,
            }))}
            onChange={(val) =>
              setForm((p) => ({ ...p, attendance_source: val || "manual" }))
            }
            searchable={false}
            size="md"
          />

          <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-2">
            <div className="text-xs">
              <span className="font-bold text-base-content block">Current IST Time</span>
              <span className="text-[11px] text-base-content/55">
                {form.use_current_time ? "Punch with server clock now" : "Custom date & time"}
              </span>
            </div>
            <input
              type="checkbox"
              checked={form.use_current_time}
              onChange={(e) => setForm((p) => ({ ...p, use_current_time: e.target.checked }))}
              className="toggle toggle-primary toggle-sm"
            />
          </div>
        </div>

        {!form.use_current_time && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <DatePicker
              label="Punch Date"
              value={form.event_date}
              onChange={(v) => setForm((p) => ({ ...p, event_date: v }))}
              required={true}
              size="md"
            />
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-bold text-base-content/75">
                  Punch Time (IST) <span className="text-rose-500">*</span>
                </label>
                {form.event_time_hm && (
                  <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[10px] font-bold">
                    {formatTimeBoth(form.event_time_hm)}
                  </span>
                )}
              </div>
              <input
                type="time"
                value={form.event_time_hm}
                onChange={(e) => setForm((p) => ({ ...p, event_time_hm: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 font-mono text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        )}

        {showDeviceFields && (
          <div className="p-3.5 rounded-2xl bg-base-200/45 border border-base-300 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-base-content/75">
              <Cpu className="w-3.5 h-3.5 text-primary" />
              <span>Hardware / Device Metadata (Optional)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={form.device_name}
                onChange={(e) => setForm((p) => ({ ...p, device_name: e.target.value }))}
                placeholder="Device Name"
                className="px-3 py-2 rounded-xl bg-base-100 border border-base-300 text-xs"
              />
              <input
                type="text"
                value={form.device_identifier}
                onChange={(e) => setForm((p) => ({ ...p, device_identifier: e.target.value }))}
                placeholder="Device ID (BIO-01)"
                className="px-3 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
              />
              <input
                type="text"
                value={form.external_event_id}
                onChange={(e) => setForm((p) => ({ ...p, external_event_id: e.target.value }))}
                placeholder="External Event ID"
                className="px-3 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1.5">Remarks</label>
          <input
            type="text"
            value={form.remarks}
            onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))}
            maxLength={1000}
            placeholder="Optional punch note..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold text-base-content cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.sync_daily_attendance)}
              onChange={(e) => setForm((p) => ({ ...p, sync_daily_attendance: e.target.checked }))}
              className="checkbox checkbox-primary checkbox-xs"
            />
            <span>Sync Daily Attendance Automatically</span>
          </label>
          <label className="inline-flex items-center gap-2 font-semibold text-base-content cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.deduct_break)}
              onChange={(e) => setForm((p) => ({ ...p, deduct_break: e.target.checked }))}
              className="checkbox checkbox-primary checkbox-xs"
            />
            <span>Deduct Break Minutes</span>
          </label>
        </div>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={Fingerprint} loading={saving}>
            Record {ATTENDANCE_EVENT_META[form.attendance_event]?.label}
          </Button>
        </div>
      </form>
    </>
  );
}
