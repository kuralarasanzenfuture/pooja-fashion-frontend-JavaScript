import { useState } from "react";
import { useSelector } from "react-redux";
import { X, Clock, Save, Plus, AlertCircle, ShieldCheck, Coffee, Timer } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import {
  canUserSelectCompany,
  sanitizeDigits,
  formatTimeBoth,
  formatTimeRangeBoth,
  calculateShiftNetMinutes,
  formatDurationMinutes,
} from "../../shared/utils/employeeHelper.js";

const EMPTY_FORM = {
  company_id: "",
  shift_code: "",
  shift_name: "",
  start_time: "09:00",
  end_time: "17:00",
  break_minutes: "30",
  grace_minutes: "10",
  description: "",
  is_active: true,
};

export default function ShiftFormModal(props) {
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
        <ShiftFormBody
          key={initialData?.id ? `edit-shift-${initialData.id}` : "new-shift"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function ShiftFormBody({
  initialData = null,
  defaultCompanyId = "",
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
          shift_code: initialData.shift_code || "",
          shift_name: initialData.shift_name || "",
          start_time: initialData.start_time ? String(initialData.start_time).slice(0, 5) : "09:00",
          end_time: initialData.end_time ? String(initialData.end_time).slice(0, 5) : "17:00",
          break_minutes: String(initialData.break_minutes ?? 0),
          grace_minutes: String(initialData.grace_minutes ?? 0),
          description: initialData.description || "",
          is_active: initialData.is_active !== false,
        }
      : {
          ...EMPTY_FORM,
          company_id: String(defaultCompanyId || userCompanyId || ""),
        }
  );
  const [errors, setErrors] = useState({});

  const netMinutes = calculateShiftNetMinutes(
    form.start_time,
    form.end_time,
    Number(form.break_minutes || 0)
  );
  const isOvernight =
    Boolean(form.start_time && form.end_time) && form.end_time <= form.start_time;

  const validate = () => {
    const next = {};
    if (!isEdit && canSelectCompany && !form.company_id) {
      next.company_id = "Target company is required.";
    }
    const name = form.shift_name.trim();
    if (!name) {
      next.shift_name = "Shift name is required.";
    } else if (name.length > 100) {
      next.shift_name = "Shift name cannot exceed 100 characters.";
    }

    const code = form.shift_code.trim();
    if (code) {
      if (code.length > 30) {
        next.shift_code = "Shift code cannot exceed 30 characters.";
      } else if (!/^[A-Za-z0-9_-]+$/.test(code)) {
        next.shift_code = "Use letters, numbers, hyphens, or underscores only.";
      }
    }

    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(form.start_time || "")) {
      next.start_time = "Valid start time (HH:MM) is required.";
    }
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(form.end_time || "")) {
      next.end_time = "Valid end time (HH:MM) is required.";
    }

    if (form.break_minutes !== "" && Number(form.break_minutes) < 0) {
      next.break_minutes = "Break minutes cannot be negative.";
    }
    if (form.grace_minutes !== "" && Number(form.grace_minutes) < 0) {
      next.grace_minutes = "Grace minutes cannot be negative.";
    }
    if (form.description && form.description.trim().length > 1000) {
      next.description = "Description cannot exceed 1000 characters.";
    }
    return next;
  };

  const handleChange = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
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
      shift_name: form.shift_name.trim(),
      ...(form.shift_code.trim()
        ? { shift_code: form.shift_code.trim().toUpperCase() }
        : {}),
      start_time: form.start_time,
      end_time: form.end_time,
      break_minutes: Number(form.break_minutes || 0),
      grace_minutes: Number(form.grace_minutes || 0),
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
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-base-content tracking-tight">
              {isEdit ? "Edit Work Shift" : "New Work Shift"}
            </h2>
            <p className="text-xs text-base-content/60">
              Configure store shift timings, break allowances, and attendance grace periods.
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
              Shift Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.shift_name}
              onChange={(e) => handleChange("shift_name", e.target.value)}
              placeholder="e.g. Morning Shift"
              maxLength={100}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.shift_name
                  ? "border-rose-500 focus:border-rose-500"
                  : "border-base-300 focus:border-primary"
              }`}
            />
            {errors.shift_name && (
              <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.shift_name}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Shift Code{" "}
              <span className="text-[11px] font-normal text-base-content/50">(optional)</span>
            </label>
            <input
              type="text"
              value={form.shift_code}
              onChange={(e) => handleChange("shift_code", e.target.value.toUpperCase())}
              placeholder="e.g. MORNING (auto if blank)"
              maxLength={30}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border font-mono text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.shift_code
                  ? "border-rose-500 focus:border-rose-500"
                  : "border-base-300 focus:border-primary"
              }`}
            />
            {errors.shift_code && (
              <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.shift_code}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-bold text-base-content/75">
                Start Time <span className="text-rose-500">*</span>
              </label>
              {form.start_time && (
                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[10px] font-bold">
                  {formatTimeBoth(form.start_time)}
                </span>
              )}
            </div>
            <input
              type="time"
              value={form.start_time}
              onChange={(e) => handleChange("start_time", e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border font-mono text-sm text-base-content focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.start_time
                  ? "border-rose-500 focus:border-rose-500"
                  : "border-base-300 focus:border-primary"
              }`}
            />
            {errors.start_time && (
              <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.start_time}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-bold text-base-content/75">
                End Time <span className="text-rose-500">*</span>
              </label>
              {form.end_time && (
                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[10px] font-bold">
                  {formatTimeBoth(form.end_time)}
                </span>
              )}
            </div>
            <input
              type="time"
              value={form.end_time}
              onChange={(e) => handleChange("end_time", e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border font-mono text-sm text-base-content focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.end_time
                  ? "border-rose-500 focus:border-rose-500"
                  : "border-base-300 focus:border-primary"
              }`}
            />
            {errors.end_time && (
              <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.end_time}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Break Duration (minutes)
            </label>
            <div className="relative">
              <Coffee className="w-4 h-4 text-base-content/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                value={form.break_minutes}
                onChange={(e) =>
                  handleChange("break_minutes", sanitizeDigits(e.target.value, 4))
                }
                placeholder="30"
                className={`w-full pl-10 pr-12 py-2.5 rounded-xl bg-base-200/50 border font-mono text-sm text-base-content focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.break_minutes
                    ? "border-rose-500 focus:border-rose-500"
                    : "border-base-300 focus:border-primary"
                }`}
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-base-content/45">
                min
              </span>
            </div>
            {errors.break_minutes && (
              <p className="mt-1 text-xs text-rose-500">{errors.break_minutes}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Late Grace Period (minutes)
            </label>
            <div className="relative">
              <Timer className="w-4 h-4 text-base-content/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                value={form.grace_minutes}
                onChange={(e) =>
                  handleChange("grace_minutes", sanitizeDigits(e.target.value, 4))
                }
                placeholder="10"
                className={`w-full pl-10 pr-12 py-2.5 rounded-xl bg-base-200/50 border font-mono text-sm text-base-content focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.grace_minutes
                    ? "border-rose-500 focus:border-rose-500"
                    : "border-base-300 focus:border-primary"
                }`}
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-base-content/45">
                min
              </span>
            </div>
            {errors.grace_minutes && (
              <p className="mt-1 text-xs text-rose-500">{errors.grace_minutes}</p>
            )}
          </div>
        </div>

        {/* Live Timing Preview */}
        <div className="px-4 py-3 rounded-2xl bg-primary/6 border border-primary/20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-base-content">
            <Clock className="w-4 h-4 text-primary" />
            <span>
              {formatTimeRangeBoth(form.start_time, form.end_time)}
            </span>
            {isOvernight && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                Next Day
              </span>
            )}
          </div>
          <span className="font-mono font-bold text-primary">
            Net Work: {formatDurationMinutes(netMinutes)}
          </span>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1.5">
            Description & Shift Notes
          </label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => handleChange("description", e.target.value)}
            maxLength={1000}
            placeholder="Describe showroom floor coverage, handover window, or billing counter notes..."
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
              <p className="text-xs font-bold text-base-content">Active Shift Status</p>
              <p className="text-[11px] text-base-content/55">
                Allow assigning store staff to this shift
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(form.is_active)}
            onChange={(e) => handleChange("is_active", e.target.checked)}
            className="toggle toggle-success toggle-sm"
          />
        </div>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={isEdit ? Save : Plus} loading={saving}>
            {isEdit ? "Update Shift" : "Create Shift"}
          </Button>
        </div>
      </form>
    </>
  );
}
