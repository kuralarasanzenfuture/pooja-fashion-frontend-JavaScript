import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  X,
  CalendarClock,
  Save,
  Plus,
  AlertCircle,
  Clock,
  History,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../product-masters/products/components/FormSelect.jsx";
import { CompanySelect } from "../../../company/components/index.js";
import { useBranchesLookup } from "../../../customers/hooks/useBranchesLookup.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useAllEmployees } from "../../staff/hooks/useEmployees.js";
import { useAllEmployeeShifts } from "../../shifts/hooks/useEmployeeShifts.js";
import {
  ASSIGNMENT_STATUSES,
  canUserSelectCompany,
  extractList,
  formatTime12h,
} from "../../shared/utils/employeeHelper.js";

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function ShiftAssignmentFormModal(props) {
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
        className={`w-full max-w-xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <ShiftAssignmentFormBody
          key={initialData?.id ? `edit-sa-${initialData.id}` : `new-sa-${props.fixedEmployee?.id || "global"}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function ShiftAssignmentFormBody({
  initialData = null,
  fixedEmployee = null,
  defaultCompanyId = "",
  defaultShiftId = "",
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
          effective_from: initialData.effective_from || todayIso(),
          effective_to: initialData.effective_to || "",
          assignment_status: initialData.assignment_status || "active",
          close_previous: false,
        }
      : {
          company_id: String(initialCompanyId),
          employee_id: fixedEmployee?.id ? String(fixedEmployee.id) : "",
          branch_id: fixedEmployee?.primary_branch_id ? String(fixedEmployee.primary_branch_id) : "",
          shift_id: defaultShiftId ? String(defaultShiftId) : "",
          effective_from: todayIso(),
          effective_to: "",
          assignment_status: "active",
          close_previous: true,
        }
  );
  const [error, setError] = useState("");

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

  const resolvedCompanyId =
    scopedCompanyId ||
    (selectedEmployee?.company_id ? Number(selectedEmployee.company_id) : undefined);

  const { data: branchesResp } = useBranchesLookup(resolvedCompanyId, {
    enabled: Boolean(resolvedCompanyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);

  const { data: shiftsResp } = useAllEmployeeShifts(
    resolvedCompanyId ? { company_id: resolvedCompanyId } : {},
    { enabled: Boolean(resolvedCompanyId) }
  );
  const shifts = useMemo(() => extractList(shiftsResp, ["shifts"]), [shiftsResp]);

  const employeeOptions = useMemo(
    () =>
      employees.map((e) => ({
        value: String(e.id),
        label: e.full_name || `${e.first_name || ""} ${e.last_name || ""}`.trim() || `Employee #${e.id}`,
        sub: [e.employee_code, e.department_name, e.primary_branch_name].filter(Boolean).join(" • "),
      })),
    [employees]
  );

  const branchOptions = useMemo(
    () =>
      branches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branchName || `Branch #${b.id}`,
        sub: b.branch_code || b.branchCode || b.city || "",
      })),
    [branches]
  );

  const shiftOptions = useMemo(() => {
    const visible = shifts.filter((s) => {
      if (form.assignment_status === "active") {
        return Boolean(s.is_active) || (isEdit && String(s.id) === String(initialData?.shift_id));
      }
      return true;
    });
    return visible.map((s) => ({
      value: String(s.id),
      label: `${s.shift_name} (${s.shift_code})`,
      sub: `${formatTime12h(s.start_time)} – ${formatTime12h(s.end_time)}${
        s.is_active ? "" : " • Inactive"
      }`,
    }));
  }, [shifts, form.assignment_status, isEdit, initialData]);

  const handleEmployeePick = (empIdVal) => {
    const nextId = empIdVal ? String(empIdVal) : "";
    const emp = employees.find((e) => String(e.id) === nextId);
    setForm((prev) => ({
      ...prev,
      employee_id: nextId,
      company_id: emp?.company_id ? String(emp.company_id) : prev.company_id,
      branch_id:
        !prev.branch_id && emp?.primary_branch_id
          ? String(emp.primary_branch_id)
          : prev.branch_id,
    }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isEdit && !form.employee_id) {
      setError("Please select an employee.");
      return;
    }
    if (!form.branch_id) {
      setError("Please select a branch.");
      return;
    }
    if (!form.shift_id) {
      setError("Please select a shift.");
      return;
    }
    if (!form.effective_from) {
      setError("Effective from date is required.");
      return;
    }
    if (form.effective_to && form.effective_to < form.effective_from) {
      setError("Effective to date must be on or after effective from date.");
      return;
    }

    const payload = isEdit
      ? {
          branch_id: Number(form.branch_id),
          shift_id: Number(form.shift_id),
          effective_from: form.effective_from,
          effective_to: form.effective_to || null,
          assignment_status: form.assignment_status,
        }
      : {
          ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
          employee_id: Number(form.employee_id),
          branch_id: Number(form.branch_id),
          shift_id: Number(form.shift_id),
          effective_from: form.effective_from,
          effective_to: form.effective_to || null,
          assignment_status: form.assignment_status,
          close_previous:
            form.assignment_status === "active" && Boolean(form.close_previous),
        };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <CalendarClock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Shift Assignment" : "Assign Employee Shift"}
            </h3>
            <p className="text-xs text-base-content/55">
              Schedule staff member shift timing at a branch with effective dates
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
            onChange={(val) =>
              setForm((prev) => ({
                ...prev,
                company_id: val ? String(val) : "",
                employee_id: "",
                branch_id: "",
                shift_id: "",
              }))
            }
            label="Company Scope"
            placeholder="-- Select Company --"
          />
        )}

        {fixedEmployee || isEdit ? (
          <div className="p-3.5 rounded-2xl bg-base-200/55 border border-base-300 flex items-center justify-between gap-2 text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
                Employee
              </span>
              <span className="font-bold text-sm text-base-content">
                {fixedEmployee?.full_name || initialData?.employee_name || `Employee #${form.employee_id}`}
              </span>
            </div>
            {(fixedEmployee?.employee_code || initialData?.employee_code) && (
              <span className="px-2.5 py-0.5 rounded-lg font-mono text-xs font-bold bg-primary/10 text-primary border border-primary/20">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormSelect
            label="Store Branch"
            value={form.branch_id}
            options={branchOptions}
            onChange={(v) => setForm((p) => ({ ...p, branch_id: v ? String(v) : "" }))}
            required={true}
            disabled={!resolvedCompanyId}
            placeholder={resolvedCompanyId ? "-- Select Branch --" : "Select employee/company first"}
            searchable={true}
            size="md"
          />

          <FormSelect
            label="Work Shift"
            value={form.shift_id}
            options={shiftOptions}
            onChange={(v) => setForm((p) => ({ ...p, shift_id: v ? String(v) : "" }))}
            required={true}
            disabled={!resolvedCompanyId}
            placeholder={resolvedCompanyId ? "-- Select Shift --" : "Select employee/company first"}
            searchable={true}
            size="md"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <DatePicker
            label="Effective From"
            value={form.effective_from}
            onChange={(v) => setForm((p) => ({ ...p, effective_from: v }))}
            required={true}
            size="md"
          />
          <DatePicker
            label="Effective To (Optional)"
            value={form.effective_to}
            min={form.effective_from}
            onChange={(v) => setForm((p) => ({ ...p, effective_to: v }))}
            size="md"
            showQuickChips={false}
          />
        </div>

        <FormSelect
          label="Assignment Status"
          value={form.assignment_status}
          options={ASSIGNMENT_STATUSES.map((s) => ({
            value: s,
            label: s === "active" ? "Active Roster" : "Inactive / Historical",
          }))}
          onChange={(v) =>
            setForm((p) => ({
              ...p,
              assignment_status: v || "active",
            }))
          }
          searchable={false}
          size="md"
        />

        {!isEdit && form.assignment_status === "active" && (
          <label className="p-3.5 rounded-2xl bg-primary/6 border border-primary/20 flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.close_previous)}
              onChange={(e) => setForm((p) => ({ ...p, close_previous: e.target.checked }))}
              className="checkbox checkbox-primary checkbox-xs mt-0.5"
            />
            <div className="text-xs">
              <span className="font-bold text-base-content inline-flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-primary" />
                Close previous active shift assignments automatically
              </span>
              <span className="block text-[11px] text-base-content/55 mt-0.5">
                Marks earlier active assignments inactive and sets their end date to the day before effective start.
              </span>
            </div>
          </label>
        )}

        {shiftOptions.length === 0 && resolvedCompanyId && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
            <Clock className="w-4 h-4 shrink-0" />
            <span>No active work shifts found for this company. Seed or create a shift first.</span>
          </div>
        )}

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={isEdit ? Save : Plus} loading={saving}>
            {isEdit ? "Update Assignment" : "Assign Shift"}
          </Button>
        </div>
      </form>
    </>
  );
}
