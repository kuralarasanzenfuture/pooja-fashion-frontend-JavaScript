import { useMemo, useState } from "react";
import { X, MapPin, Save, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../../product-masters/products/components/FormSelect.jsx";
import { useBranchesLookup } from "../../../../customers/hooks/useBranchesLookup.js";
import { ASSIGNMENT_STATUSES, extractList } from "../../../shared/utils/employeeHelper.js";

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function EmployeeBranchModal(props) {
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
        className={`w-full max-w-lg bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <BranchModalBody
          key={initialData?.id ? `edit-br-${initialData.id}` : "new-br"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function BranchModalBody({
  companyId,
  employeeId,
  initialData = null,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const { data: branchesResp } = useBranchesLookup(companyId, {
    enabled: Boolean(companyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);
  const branchOptions = useMemo(
    () =>
      branches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branchName || `Branch #${b.id}`,
        sub: b.branch_code || b.branchCode || b.city || "",
      })),
    [branches]
  );

  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          branch_id: initialData.branch_id ? String(initialData.branch_id) : "",
          is_primary: Boolean(initialData.is_primary),
          effective_from: initialData.effective_from || todayIso(),
          effective_to: initialData.effective_to || "",
          assignment_status: initialData.assignment_status || "active",
        }
      : {
          branch_id: "",
          is_primary: false,
          effective_from: todayIso(),
          effective_to: "",
          assignment_status: "active",
        }
  );
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.branch_id) {
      setError("Please select a branch.");
      return;
    }
    if (!form.effective_from) {
      setError("Effective from date is required.");
      return;
    }
    if (form.effective_to && form.effective_to < form.effective_from) {
      setError("Effective to date cannot be earlier than effective from date.");
      return;
    }

    const payload = {
      ...(isEdit
        ? {}
        : {
            company_id: Number(companyId),
            employee_id: Number(employeeId),
          }),
      branch_id: Number(form.branch_id),
      is_primary: form.assignment_status === "active" && Boolean(form.is_primary),
      effective_from: form.effective_from,
      effective_to: form.effective_to || null,
      assignment_status: form.assignment_status,
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Branch Assignment" : "Assign Store Branch"}
            </h3>
            <p className="text-xs text-base-content/55">
              Set working store branch, dates, and primary designation
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <FormSelect
          label="Store Branch"
          value={form.branch_id}
          options={branchOptions}
          onChange={(v) => setForm((p) => ({ ...p, branch_id: v ? String(v) : "" }))}
          required={true}
          placeholder="-- Select Branch --"
          searchable={true}
          size="md"
        />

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
            label: s === "active" ? "Active" : "Inactive",
          }))}
          onChange={(v) =>
            setForm((p) => ({
              ...p,
              assignment_status: v || "active",
              ...(v !== "active" ? { is_primary: false } : {}),
            }))
          }
          searchable={false}
          size="md"
        />

        <label className="p-3 rounded-2xl bg-base-200/50 border border-base-300 flex items-center gap-2.5 text-xs font-bold text-base-content cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.is_primary)}
            disabled={form.assignment_status !== "active"}
            onChange={(e) => setForm((p) => ({ ...p, is_primary: e.target.checked }))}
            className="checkbox checkbox-primary checkbox-xs"
          />
          <span>Mark as Primary Branch Assignment</span>
        </label>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={isEdit ? Save : Plus} loading={saving}>
            {isEdit ? "Update Assignment" : "Assign Branch"}
          </Button>
        </div>
      </form>
    </>
  );
}
