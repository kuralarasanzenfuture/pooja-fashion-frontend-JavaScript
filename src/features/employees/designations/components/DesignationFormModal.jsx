import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, Briefcase, Save, Plus, AlertCircle, ShieldCheck } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import FormSelect from "../../../product-masters/products/components/FormSelect.jsx";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useAllDepartments } from "../../departments/hooks/useDepartments.js";
import { canUserSelectCompany, extractList } from "../../shared/utils/employeeHelper.js";

const EMPTY_FORM = {
  company_id: "",
  department_id: "",
  designation_code: "",
  designation_name: "",
  description: "",
  is_active: true,
};

export default function DesignationFormModal(props) {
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
        <DesignationFormBody
          key={initialData?.id ? `edit-desig-${initialData.id}` : "new-desig"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function DesignationFormBody({
  initialData = null,
  defaultCompanyId = "",
  defaultDepartmentId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          company_id: initialData.company_id ? String(initialData.company_id) : "",
          department_id: initialData.department_id ? String(initialData.department_id) : "",
          designation_code: initialData.designation_code || "",
          designation_name: initialData.designation_name || "",
          description: initialData.description || "",
          is_active: initialData.is_active !== false,
        }
      : {
          ...EMPTY_FORM,
          company_id: String(defaultCompanyId || userCompanyId || ""),
          department_id: defaultDepartmentId ? String(defaultDepartmentId) : "",
        }
  );
  const [errors, setErrors] = useState({});

  const targetCompanyId = form.company_id || userCompanyId || "";
  const deptQueryEnabled = !canSelectCompany || Boolean(targetCompanyId);
  const { data: deptsResp } = useAllDepartments(
    {
      ...(targetCompanyId ? { company_id: Number(targetCompanyId) } : {}),
    },
    { enabled: deptQueryEnabled }
  );
  const departments = useMemo(() => extractList(deptsResp, ["departments"]), [deptsResp]);

  const departmentOptions = useMemo(
    () => [
      { value: "", label: "Unassigned / General", sub: "No specific department link" },
      ...departments.map((d) => ({
        value: String(d.id),
        label: d.department_name,
        badge: d.department_code,
        sub: d.is_active ? undefined : "Inactive department",
      })),
    ],
    [departments]
  );

  const validate = () => {
    const next = {};
    if (!isEdit && canSelectCompany && !form.company_id) {
      next.company_id = "Target company is required.";
    }
    const name = form.designation_name.trim();
    if (!name) {
      next.designation_name = "Designation name is required.";
    } else if (name.length > 100) {
      next.designation_name = "Designation name cannot exceed 100 characters.";
    }

    const code = form.designation_code.trim();
    if (code) {
      if (code.length > 30) {
        next.designation_code = "Designation code cannot exceed 30 characters.";
      } else if (!/^[A-Za-z0-9_-]+$/.test(code)) {
        next.designation_code = "Use letters, numbers, hyphens, or underscores only.";
      }
    }

    if (form.description && form.description.trim().length > 1000) {
      next.description = "Description cannot exceed 1000 characters.";
    }
    return next;
  };

  const handleChange = (field, val) => {
    setForm((prev) => ({
      ...prev,
      [field]: val,
      ...(field === "company_id" ? { department_id: "" } : {}),
    }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const payload = {
      ...(isEdit
        ? {}
        : canSelectCompany && form.company_id
        ? { company_id: Number(form.company_id) }
        : userCompanyId
        ? { company_id: Number(userCompanyId) }
        : {}),
      department_id: form.department_id ? Number(form.department_id) : null,
      designation_name: form.designation_name.trim(),
      ...(form.designation_code.trim()
        ? { designation_code: form.designation_code.trim().toUpperCase() }
        : {}),
      description: form.description.trim() || null,
      is_active: Boolean(form.is_active),
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-base-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-base-content tracking-tight">
              {isEdit ? "Edit Designation" : "New Designation"}
            </h2>
            <p className="text-xs text-base-content/60">
              Define staff role titles and link them to their store department.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto scrollbar-thin">
        {!isEdit && canSelectCompany && (
          <CompanySelect
            value={form.company_id}
            onChange={(val) => handleChange("company_id", val ? String(val) : "")}
            required={true}
            error={errors.company_id}
            label="Target Company"
            placeholder="-- Select Company --"
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Designation Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.designation_name}
              onChange={(e) => handleChange("designation_name", e.target.value)}
              placeholder="e.g. Store Manager"
              maxLength={100}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.designation_name
                  ? "border-rose-500 focus:border-rose-500"
                  : "border-base-300 focus:border-primary"
              }`}
            />
            {errors.designation_name && (
              <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.designation_name}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Designation Code{" "}
              <span className="text-[11px] font-normal text-base-content/50">(optional)</span>
            </label>
            <input
              type="text"
              value={form.designation_code}
              onChange={(e) => handleChange("designation_code", e.target.value.toUpperCase())}
              placeholder="e.g. SALES-EXEC (auto if blank)"
              maxLength={30}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border font-mono text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.designation_code
                  ? "border-rose-500 focus:border-rose-500"
                  : "border-base-300 focus:border-primary"
              }`}
            />
            {errors.designation_code && (
              <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.designation_code}
              </p>
            )}
          </div>
        </div>

        <FormSelect
          label="Department"
          value={form.department_id}
          options={departmentOptions}
          onChange={(val) => handleChange("department_id", val ? String(val) : "")}
          placeholder={
            deptQueryEnabled ? "-- Select Department --" : "Select a company first"
          }
          disabled={!deptQueryEnabled}
          searchable={true}
          searchPlaceholder="Search departments..."
          size="md"
        />

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1.5">
            Role Summary & Responsibilities
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => handleChange("description", e.target.value)}
            maxLength={1000}
            placeholder="Outline billing authority, showroom duties, or approval scope..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-500">{errors.description}</p>
          )}
        </div>

        <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-base-content">Active Designation Status</p>
              <p className="text-[11px] text-base-content/55">
                Selectable when onboarding or updating staff members
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => handleChange("is_active", e.target.checked)}
            className="toggle toggle-success toggle-sm"
          />
        </div>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="clip-six"
            size="sm"
            icon={isEdit ? Save : Plus}
            loading={saving}
          >
            {isEdit ? "Save Changes" : "Create Designation"}
          </Button>
        </div>
      </form>
    </>
  );
}
