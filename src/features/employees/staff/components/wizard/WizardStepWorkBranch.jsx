import { useMemo } from "react";
import { Plus, Trash2, MapPin, Star } from "lucide-react";
import { DatePicker } from "../../../../../common/components/ui/date/index.js";
import FormSelect from "../../../../product-masters/products/components/FormSelect.jsx";
import { useAllDepartments } from "../../../departments/hooks/useDepartments.js";
import { useAllDesignations } from "../../../designations/hooks/useDesignations.js";
import { useBranchesLookup } from "../../../../customers/hooks/useBranchesLookup.js";
import { useAllEmployees } from "../../hooks/useEmployees.js";
import {
  ASSIGNMENT_STATUSES,
  EMPLOYMENT_TYPES,
  EMPLOYMENT_TYPE_META,
  EMPLOYMENT_STATUSES,
  EMPLOYMENT_STATUS_META,
  extractList,
} from "../../../shared/utils/employeeHelper.js";
import { WizardField } from "./WizardShared.jsx";
import { wizardInputClass } from "./wizardConstants.js";

export default function WizardStepWorkBranch({
  data,
  errors,
  isEdit,
  employeeId = null,
  onFieldChange,
  onBatchChange,
  onAddBranchRow,
  onUpdateBranchRow,
  onRemoveBranchRow,
}) {
  const companyId = data.company_id || "";

  const { data: deptsResp } = useAllDepartments(
    { ...(companyId ? { company_id: Number(companyId) } : {}) },
    { enabled: Boolean(companyId) }
  );
  const departments = useMemo(() => extractList(deptsResp, ["departments"]), [deptsResp]);

  const { data: desigsResp } = useAllDesignations(
    {
      ...(companyId ? { company_id: Number(companyId) } : {}),
      ...(data.department_id ? { department_id: Number(data.department_id) } : {}),
    },
    { enabled: Boolean(companyId) }
  );
  const designations = useMemo(() => extractList(desigsResp, ["designations"]), [desigsResp]);

  const { data: branchesResp } = useBranchesLookup(companyId, {
    enabled: Boolean(companyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);

  const { data: managersResp } = useAllEmployees(
    { ...(companyId ? { company_id: Number(companyId) } : {}) },
    { enabled: Boolean(companyId) }
  );
  const managers = useMemo(
    () =>
      extractList(managersResp, ["employees"]).filter(
        (emp) => !isEdit || String(emp.id) !== String(employeeId)
      ),
    [managersResp, isEdit, employeeId]
  );

  const departmentOptions = useMemo(
    () => [
      { value: "", label: "Unassigned / General", sub: "Optional division" },
      ...departments.map((d) => ({
        value: String(d.id),
        label: d.department_name,
        sub: d.department_code,
      })),
    ],
    [departments]
  );

  const designationOptions = useMemo(
    () => [
      { value: "", label: "No Specific Role", sub: "Optional designation" },
      ...designations.map((d) => ({
        value: String(d.id),
        label: d.designation_name,
        sub: [d.designation_code, d.department_name].filter(Boolean).join(" • "),
      })),
    ],
    [designations]
  );

  const managerOptions = useMemo(
    () => [
      { value: "", label: "No Reporting Manager", sub: "Reports to leadership directly" },
      ...managers.map((m) => ({
        value: String(m.id),
        label: m.full_name || `${m.first_name || ""} ${m.last_name || ""}`.trim(),
        sub: [m.employee_code, m.designation_name || m.department_name].filter(Boolean).join(" • "),
      })),
    ],
    [managers]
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

  const employmentTypeOptions = EMPLOYMENT_TYPES.map((t) => ({
    value: t,
    label: EMPLOYMENT_TYPE_META[t]?.label || t,
  }));

  const employmentStatusOptions = EMPLOYMENT_STATUSES.map((s) => ({
    value: s,
    label: EMPLOYMENT_STATUS_META[s]?.label || s,
  }));

  const handleDepartmentSelect = (nextDeptId) => {
    const val = nextDeptId ? String(nextDeptId) : "";
    const currentDesig = designations.find((d) => String(d.id) === String(data.designation_id));
    const compatible =
      !val || !currentDesig?.department_id || String(currentDesig.department_id) === val;
    onBatchChange({
      department_id: val,
      ...(compatible ? {} : { designation_id: "" }),
    });
  };

  const handleDesignationSelect = (nextDesigId) => {
    const val = nextDesigId ? String(nextDesigId) : "";
    const picked = designations.find((d) => String(d.id) === val);
    onBatchChange({
      designation_id: val,
      ...(picked?.department_id ? { department_id: String(picked.department_id) } : {}),
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-3.5">
        <WizardField label="Department" error={errors.department_id}>
          <FormSelect
            value={data.department_id}
            options={departmentOptions}
            onChange={handleDepartmentSelect}
            placeholder={companyId ? "-- Select Department --" : "Select company in Step 1"}
            disabled={!companyId}
            searchable={true}
            searchPlaceholder="Search departments..."
            size="md"
          />
        </WizardField>

        <WizardField label="Designation" error={errors.designation_id}>
          <FormSelect
            value={data.designation_id}
            options={designationOptions}
            onChange={handleDesignationSelect}
            placeholder={companyId ? "-- Select Designation --" : "Select company in Step 1"}
            disabled={!companyId}
            searchable={true}
            searchPlaceholder="Search designations..."
            size="md"
          />
        </WizardField>

        <WizardField label="Employment Type" required error={errors.employment_type}>
          <FormSelect
            value={data.employment_type}
            options={employmentTypeOptions}
            onChange={(val) => onFieldChange("employment_type", val || "")}
            placeholder="-- Select Employment Type --"
            searchable={false}
            required={true}
            size="md"
          />
        </WizardField>

        <WizardField label="Employment Status" required error={errors.employment_status}>
          <FormSelect
            value={data.employment_status}
            options={employmentStatusOptions}
            onChange={(val) => onFieldChange("employment_status", val || "active")}
            searchable={false}
            required={true}
            size="md"
          />
        </WizardField>

        <WizardField label="Joining Date" required error={errors.joining_date}>
          <DatePicker
            value={data.joining_date}
            onChange={(val) => onFieldChange("joining_date", val)}
            required={true}
            placeholder="Select joining date"
            size="md"
          />
        </WizardField>

        <WizardField label="Confirmation Date" error={errors.confirmation_date}>
          <DatePicker
            value={data.confirmation_date}
            onChange={(val) => onFieldChange("confirmation_date", val)}
            placeholder="Optional probation end"
            size="md"
            showQuickChips={false}
          />
        </WizardField>

        <WizardField label="Reporting Manager" error={errors.reporting_manager_id}>
          <FormSelect
            value={data.reporting_manager_id}
            options={managerOptions}
            onChange={(val) => onFieldChange("reporting_manager_id", val ? String(val) : "")}
            placeholder={companyId ? "-- Select Manager --" : "Select company first"}
            disabled={!companyId}
            searchable={true}
            searchPlaceholder="Search employees..."
            size="md"
          />
        </WizardField>

        <WizardField label="Leaving Date" error={errors.leaving_date}>
          <DatePicker
            value={data.leaving_date}
            onChange={(val) => onFieldChange("leaving_date", val)}
            min={data.joining_date || ""}
            placeholder="Optional exit date"
            size="md"
            showQuickChips={false}
          />
        </WizardField>
      </div>

      {/* Store / Branch Assignments */}
      <div className="pt-4 border-t border-base-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Store Branch Assignments
            </p>
            <p className="text-[11px] text-base-content/55 mt-0.5">
              Assign primary showroom or godown branch with effective start date.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddBranchRow}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Branch
          </button>
        </div>

        {data.branch_assignments.length === 0 ? (
          <div className="p-4 rounded-2xl border border-dashed border-base-300 bg-base-200/35 text-center text-xs text-base-content/55">
            No branch assignments added yet. Click <strong>+ Add Branch</strong> to assign one now or manage later.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {data.branch_assignments.map((row, idx) => {
              const rowErr = errors[`branch_${row.key}`];
              return (
                <div
                  key={row.key}
                  className="p-3.5 rounded-2xl border border-base-300 bg-base-200/35 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-base-content">
                        Branch Assignment #{idx + 1}
                      </span>
                      {row.is_primary && row.assignment_status === "active" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300/70">
                          <Star className="w-2.5 h-2.5 fill-current" /> Primary
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveBranchRow(row.key)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/50 hover:text-rose-600 transition-colors cursor-pointer"
                      aria-label="Remove branch assignment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <WizardField label="Branch" required>
                      <FormSelect
                        value={row.branch_id}
                        options={branchOptions}
                        onChange={(val) =>
                          onUpdateBranchRow(row.key, "branch_id", val ? String(val) : "")
                        }
                        placeholder={companyId ? "-- Select Branch --" : "Select company first"}
                        disabled={!companyId}
                        searchable={true}
                        size="sm"
                      />
                    </WizardField>

                    <WizardField label="Status">
                      <FormSelect
                        value={row.assignment_status}
                        options={ASSIGNMENT_STATUSES.map((st) => ({
                          value: st,
                          label: st === "active" ? "Active" : "Inactive",
                        }))}
                        onChange={(val) =>
                          onUpdateBranchRow(row.key, "assignment_status", val || "active")
                        }
                        searchable={false}
                        size="sm"
                      />
                    </WizardField>

                    <WizardField label="Effective From" required>
                      <DatePicker
                        value={row.effective_from}
                        onChange={(val) => onUpdateBranchRow(row.key, "effective_from", val)}
                        required={true}
                        size="sm"
                        showQuickChips={false}
                      />
                    </WizardField>

                    <WizardField label="Effective To">
                      <DatePicker
                        value={row.effective_to}
                        onChange={(val) => onUpdateBranchRow(row.key, "effective_to", val)}
                        min={row.effective_from || ""}
                        size="sm"
                        showQuickChips={false}
                      />
                    </WizardField>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-base-content/75 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(row.is_primary)}
                      disabled={row.assignment_status !== "active"}
                      onChange={(e) => onUpdateBranchRow(row.key, "is_primary", e.target.checked)}
                      className="checkbox checkbox-primary checkbox-xs"
                    />
                    <span>Set as Primary Working Branch</span>
                  </label>

                  {rowErr && <p className="text-[11px] font-medium text-rose-500">{rowErr}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* HR Notes */}
      <WizardField label="HR / Onboarding Notes" error={errors.notes}>
        <textarea
          rows={2}
          maxLength={2000}
          className={wizardInputClass(errors.notes)}
          placeholder="Optional probation terms, shift notes, commission agreement..."
          value={data.notes}
          onChange={(e) => onFieldChange("notes", e.target.value)}
        />
      </WizardField>
    </div>
  );
}
