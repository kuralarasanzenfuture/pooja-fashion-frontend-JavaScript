import { useState } from "react";
import { X, RefreshCw, Check } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../product-masters/products/components/FormSelect.jsx";
import {
  EMPLOYMENT_STATUSES,
  EMPLOYMENT_STATUS_META,
} from "../../shared/utils/employeeHelper.js";

export default function EmployeeStatusModal({
  isOpen = false,
  employee = null,
  saving = false,
  onClose,
  onSubmit,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(employee),
    onClose
  );

  if (!isRendered || !employee) return null;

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
        className={`w-full max-w-md bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <StatusFormBody
          key={`emp-status-${employee.id}-${employee.employment_status}`}
          employee={employee}
          saving={saving}
          handleClose={handleClose}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

function StatusFormBody({ employee, saving, handleClose, onSubmit }) {
  const [status, setStatus] = useState(employee.employment_status || "active");
  const [confirmationDate, setConfirmationDate] = useState(employee.confirmation_date || "");
  const [leavingDate, setLeavingDate] = useState(employee.leaving_date || "");

  const statusOptions = EMPLOYMENT_STATUSES.map((s) => ({
    value: s,
    label: EMPLOYMENT_STATUS_META[s]?.label || s,
  }));

  const isSeparated = ["resigned", "terminated", "retired"].includes(status);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSubmit?.({
      id: employee.id,
      data: {
        employment_status: status,
        ...(confirmationDate ? { confirmation_date: confirmationDate } : {}),
        ...(leavingDate ? { leaving_date: leavingDate } : {}),
      },
    });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-black text-base-content truncate">
              Update Employment Status
            </h3>
            <p className="text-xs text-base-content/55 truncate">
              {employee.full_name} ({employee.employee_code})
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
        <FormSelect
          label="Employment Status"
          value={status}
          options={statusOptions}
          onChange={(v) => setStatus(v || "active")}
          required={true}
          searchable={false}
          size="md"
        />

        <DatePicker
          label="Confirmation Date (Optional)"
          value={confirmationDate}
          onChange={setConfirmationDate}
          placeholder="Select confirmation date"
          size="md"
          showQuickChips={false}
        />

        <DatePicker
          label={isSeparated ? "Exit / Leaving Date" : "Leaving Date (Optional)"}
          value={leavingDate}
          onChange={setLeavingDate}
          min={employee.joining_date || ""}
          placeholder="Select exit date"
          size="md"
          showQuickChips={false}
        />

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={Check} loading={saving}>
            Save Status
          </Button>
        </div>
      </form>
    </>
  );
}
