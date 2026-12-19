import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  X,
  IndianRupee,
  Save,
  Plus,
  AlertCircle,
  History,
  Calculator,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../product-masters/products/components/FormSelect.jsx";
import { CompanySelect } from "../../../company/components/index.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useAllEmployees } from "../../staff/hooks/useEmployees.js";
import {
  SALARY_TYPES,
  SALARY_TYPE_META,
  canUserSelectCompany,
  extractList,
  sanitizeDecimal,
  formatCurrencyINR,
} from "../../shared/utils/employeeHelper.js";

const todayIso = () => new Date().toISOString().slice(0, 10);

const roundMoney = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

const QUICK_REASONS = [
  "Joining Salary Structure",
  "Annual Appraisal",
  "Promotion / Role Upgrade",
  "Allowance Adjustment",
];

export default function SalaryFormModal(props) {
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
        <SalaryFormBody
          key={
            initialData?.id
              ? `edit-sal-${initialData.id}`
              : `new-sal-${props.fixedEmployee?.id || "global"}`
          }
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SalaryFormBody({
  initialData = null,
  fixedEmployee = null,
  defaultCompanyId = "",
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

  const hasCustomOverrideOnEdit = Boolean(
    isEdit &&
      initialData &&
      (roundMoney(initialData.gross_salary) !==
        roundMoney(Number(initialData.basic_salary || 0) + Number(initialData.allowances || 0)) ||
        roundMoney(initialData.net_salary) !==
          roundMoney(Number(initialData.gross_salary || 0) - Number(initialData.deductions || 0)))
  );

  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          company_id: initialData.company_id ? String(initialData.company_id) : String(initialCompanyId),
          employee_id: initialData.employee_id ? String(initialData.employee_id) : "",
          salary_type: initialData.salary_type || "monthly",
          basic_salary: String(initialData.basic_salary ?? "0"),
          allowances: String(initialData.allowances ?? "0"),
          deductions: String(initialData.deductions ?? "0"),
          override_totals: hasCustomOverrideOnEdit,
          gross_salary: String(initialData.gross_salary ?? "0"),
          net_salary: String(initialData.net_salary ?? "0"),
          effective_from: initialData.effective_from || todayIso(),
          effective_to: initialData.effective_to || "",
          revision_reason: initialData.revision_reason || "",
          close_previous: false,
        }
      : {
          company_id: String(initialCompanyId),
          employee_id: fixedEmployee?.id ? String(fixedEmployee.id) : "",
          salary_type: "monthly",
          basic_salary: "",
          allowances: "0",
          deductions: "0",
          override_totals: false,
          gross_salary: "",
          net_salary: "",
          effective_from: todayIso(),
          effective_to: "",
          revision_reason: "",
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

  const employeeOptions = useMemo(
    () =>
      employees.map((e) => ({
        value: String(e.id),
        label: e.full_name || `${e.first_name || ""} ${e.last_name || ""}`.trim() || `Employee #${e.id}`,
        sub: [e.employee_code, e.designation_name, e.department_name].filter(Boolean).join(" • "),
      })),
    [employees]
  );

  const salaryTypeOptions = useMemo(
    () =>
      SALARY_TYPES.map((t) => ({
        value: t,
        label: SALARY_TYPE_META[t]?.label || t,
        sub: `Calculated ${SALARY_TYPE_META[t]?.unit || ""}`,
      })),
    []
  );

  const basicNum = roundMoney(form.basic_salary);
  const allowNum = roundMoney(form.allowances);
  const dedNum = roundMoney(form.deductions);
  const autoGross = roundMoney(basicNum + allowNum);
  const autoNet = roundMoney(autoGross - dedNum);

  const previewGross = form.override_totals && form.gross_salary !== ""
    ? roundMoney(form.gross_salary)
    : autoGross;
  const previewNet = form.override_totals && form.net_salary !== ""
    ? roundMoney(form.net_salary)
    : roundMoney(previewGross - dedNum);

  const handleEmployeePick = (empIdVal) => {
    const nextId = empIdVal ? String(empIdVal) : "";
    const emp = employees.find((e) => String(e.id) === nextId);
    setForm((prev) => ({
      ...prev,
      employee_id: nextId,
      company_id: emp?.company_id ? String(emp.company_id) : prev.company_id,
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
    if (form.basic_salary === "" || Number(form.basic_salary) < 0) {
      setError("Basic salary must be 0 or greater.");
      return;
    }
    if (allowNum < 0 || dedNum < 0) {
      setError("Allowances and deductions cannot be negative.");
      return;
    }
    if (previewGross < 0 || previewNet < 0) {
      setError("Net salary cannot be negative (deductions exceed gross salary).");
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

    const basePayload = {
      salary_type: form.salary_type,
      basic_salary: basicNum,
      allowances: allowNum,
      deductions: dedNum,
      ...(form.override_totals
        ? {
            gross_salary: previewGross,
            net_salary: previewNet,
          }
        : {}),
      effective_from: form.effective_from,
      effective_to: form.effective_to || null,
      revision_reason: form.revision_reason.trim() || null,
    };

    const payload = isEdit
      ? basePayload
      : {
          ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
          employee_id: Number(form.employee_id),
          ...basePayload,
          close_previous: Boolean(form.close_previous),
        };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  const typeMeta = SALARY_TYPE_META[form.salary_type] || SALARY_TYPE_META.monthly;

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Salary Record" : "Record Salary Structure / Revision"}
            </h3>
            <p className="text-xs text-base-content/55">
              Set compensation breakdown, effective dates, and revision notes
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
              }))
            }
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

          <FormSelect
            label="Pay Frequency / Type"
            value={form.salary_type}
            options={salaryTypeOptions}
            onChange={(v) => setForm((p) => ({ ...p, salary_type: v || "monthly" }))}
            required={true}
            searchable={false}
            size="md"
          />
        </div>

        {/* Earnings & Deductions Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Basic Salary (₹) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={form.basic_salary}
              onChange={(e) =>
                setForm((p) => ({ ...p, basic_salary: sanitizeDecimal(e.target.value) }))
              }
              placeholder="15000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 font-mono text-sm text-base-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Allowances (₹)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={form.allowances}
              onChange={(e) =>
                setForm((p) => ({ ...p, allowances: sanitizeDecimal(e.target.value) }))
              }
              placeholder="3000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 font-mono text-sm text-emerald-700 dark:text-emerald-300 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Deductions (₹)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={form.deductions}
              onChange={(e) =>
                setForm((p) => ({ ...p, deductions: sanitizeDecimal(e.target.value) }))
              }
              placeholder="500"
              className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 font-mono text-sm text-rose-600 dark:text-rose-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums"
            />
          </div>
        </div>

        {/* Live Calculation Summary */}
        <div className="p-4 rounded-2xl bg-base-200/55 border border-base-300 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-base-content/75">
              <Calculator className="w-4 h-4 text-primary" />
              <span>Compensation Summary</span>
            </div>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-base-content/65 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.override_totals)}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    override_totals: e.target.checked,
                    gross_salary: e.target.checked ? String(autoGross) : "",
                    net_salary: e.target.checked ? String(autoNet) : "",
                  }))
                }
                className="checkbox checkbox-primary checkbox-xs"
              />
              Manual Gross/Net Override
            </label>
          </div>

          {form.override_totals && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-base-content/65 mb-1">
                  Custom Gross Salary (₹)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={form.gross_salary}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, gross_salary: sanitizeDecimal(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs text-base-content focus:outline-none focus:border-primary tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-base-content/65 mb-1">
                  Custom Net Salary (₹)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={form.net_salary}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, net_salary: sanitizeDecimal(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs text-base-content focus:outline-none focus:border-primary tabular-nums"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-base-100 border border-base-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
                Gross Salary
              </span>
              <span className="text-base font-black text-base-content tabular-nums mt-0.5 block">
                {formatCurrencyINR(previewGross)}
                <span className="text-[11px] font-semibold text-base-content/45 ml-1">
                  {typeMeta.unit}
                </span>
              </span>
            </div>

            <div className="p-3 rounded-xl bg-emerald-500/8 border border-emerald-500/25">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                Net Take-Home
              </span>
              <span
                className={`text-base font-black tabular-nums mt-0.5 block ${
                  previewNet < 0
                    ? "text-rose-600"
                    : "text-emerald-700 dark:text-emerald-300"
                }`}
              >
                {formatCurrencyINR(previewNet)}
                <span className="text-[11px] font-semibold opacity-70 ml-1">
                  {typeMeta.unit}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Effective Period */}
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

        {/* Revision Reason */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
            <label className="block text-xs font-bold text-base-content/75">
              Revision Reason / Payroll Notes
            </label>
            <div className="flex flex-wrap gap-1">
              {QUICK_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, revision_reason: reason }))}
                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-base-200 hover:bg-primary/15 hover:text-primary text-base-content/70 transition-colors cursor-pointer"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
          <textarea
            rows={2}
            value={form.revision_reason}
            onChange={(e) => setForm((p) => ({ ...p, revision_reason: e.target.value }))}
            maxLength={1000}
            placeholder="e.g. Annual increment, probation completion, or joining CTC..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {!isEdit && (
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
                Close open previous salary structure automatically
              </span>
              <span className="block text-[11px] text-base-content/55 mt-0.5">
                Sets the prior salary record&apos;s end date to the day before this revision takes effect.
              </span>
            </div>
          </label>
        )}

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={isEdit ? Save : Plus} loading={saving}>
            {isEdit ? "Update Salary Record" : "Save Salary Revision"}
          </Button>
        </div>
      </form>
    </>
  );
}
