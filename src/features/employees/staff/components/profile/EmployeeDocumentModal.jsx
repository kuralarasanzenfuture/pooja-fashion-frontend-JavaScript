import { useMemo, useState } from "react";
import { X, UploadCloud, Save, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../../common/components/ui/date/index.js";
import DocumentFileThumb from "../../../../../common/components/DocumentFileThumb.jsx";
import { useModalAnimation } from "../../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../../product-masters/products/components/FormSelect.jsx";
import { useAllEmployees } from "../../hooks/useEmployees.js";
import {
  EMPLOYEE_DOCUMENT_TYPES,
  EMPLOYEE_DOCUMENT_TYPE_LABELS,
  extractList,
  formatFileSize,
} from "../../../shared/utils/employeeHelper.js";

const ACCEPTED_DOC_TYPES =
  ".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.xls,.xlsx,.csv,.txt";

export default function EmployeeDocumentModal(props) {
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
        className={`w-full max-w-lg bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <DocumentModalBody
          key={initialData?.id ? `edit-doc-${initialData.id}` : "new-doc"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function DocumentModalBody({
  companyId = "",
  employeeId = "",
  allowEmployeeSelect = false,
  initialData = null,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const { data: empsResp } = useAllEmployees(
    { ...(companyId ? { company_id: Number(companyId) } : {}) },
    { enabled: Boolean(allowEmployeeSelect && !employeeId && !isEdit) }
  );
  const employees = useMemo(() => extractList(empsResp, ["employees"]), [empsResp]);
  const employeeOptions = useMemo(
    () =>
      employees.map((emp) => ({
        value: String(emp.id),
        label: emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim(),
        sub: [emp.employee_code, emp.department_name].filter(Boolean).join(" • "),
      })),
    [employees]
  );

  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          employee_id: initialData.employee_id ? String(initialData.employee_id) : "",
          document_type: initialData.document_type || "aadhaar",
          document_number: initialData.document_number || "",
          issue_date: initialData.issue_date || "",
          expiry_date: initialData.expiry_date || "",
          remarks: initialData.remarks || "",
          file: null,
        }
      : {
          employee_id: employeeId ? String(employeeId) : "",
          document_type: "aadhaar",
          document_number: "",
          issue_date: "",
          expiry_date: "",
          remarks: "",
          file: null,
        }
  );
  const [error, setError] = useState("");

  const typeOptions = EMPLOYEE_DOCUMENT_TYPES.map((t) => ({
    value: t,
    label: EMPLOYEE_DOCUMENT_TYPE_LABELS[t] || t,
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const targetEmpId = employeeId || form.employee_id;
    if (!isEdit && !targetEmpId) {
      setError("Please select an employee.");
      return;
    }
    if (!isEdit && !form.file) {
      setError("Please attach a file to upload.");
      return;
    }
    if (form.issue_date && form.expiry_date && form.expiry_date < form.issue_date) {
      setError("Expiry date cannot be earlier than issue date.");
      return;
    }

    if (isEdit) {
      const data = {
        ...(companyId ? { company_id: Number(companyId) } : {}),
        employee_id: Number(initialData.employee_id || targetEmpId),
        document_type: form.document_type,
        document_number: form.document_number.trim() || null,
        issue_date: form.issue_date || null,
        expiry_date: form.expiry_date || null,
        remarks: form.remarks.trim() || null,
      };
      const ok = await onSubmit?.({ payload: { id: initialData.id, data, file: form.file }, isEdit: true });
      if (ok !== false) handleClose();
      return;
    }

    const ok = await onSubmit?.({
      payload: {
        ...(companyId ? { company_id: Number(companyId) } : {}),
        employee_id: Number(targetEmpId),
        document_type: form.document_type,
        document_number: form.document_number.trim(),
        issue_date: form.issue_date,
        expiry_date: form.expiry_date,
        remarks: form.remarks.trim(),
        file: form.file,
      },
      isEdit: false,
    });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <UploadCloud className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Employee Document" : "Upload Employee Document"}
            </h3>
            <p className="text-xs text-base-content/55">
              KYC IDs, certificates, or signed appointment letters (max 10 MB)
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

      <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto scrollbar-thin">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {allowEmployeeSelect && !employeeId && !isEdit && (
          <FormSelect
            label="Employee"
            value={form.employee_id}
            options={employeeOptions}
            onChange={(v) => setForm((p) => ({ ...p, employee_id: v ? String(v) : "" }))}
            required={true}
            placeholder="-- Select Employee --"
            searchable={true}
            size="md"
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormSelect
            label="Document Type"
            value={form.document_type}
            options={typeOptions}
            onChange={(v) => setForm((p) => ({ ...p, document_type: v || "aadhaar" }))}
            required={true}
            searchable={false}
            size="md"
          />
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Document / ID Number
            </label>
            <input
              type="text"
              maxLength={100}
              placeholder="Optional ID / PAN / Aadhaar no."
              value={form.document_number}
              onChange={(e) => setForm((p) => ({ ...p, document_number: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <DatePicker
            label="Issue Date (Optional)"
            value={form.issue_date}
            onChange={(v) => setForm((p) => ({ ...p, issue_date: v }))}
            size="md"
            showQuickChips={false}
          />
          <DatePicker
            label="Expiry Date (Optional)"
            value={form.expiry_date}
            min={form.issue_date}
            onChange={(v) => setForm((p) => ({ ...p, expiry_date: v }))}
            size="md"
            showQuickChips={false}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-base-content/75">
            {isEdit ? "Replace File (Optional)" : "Attach File"}{" "}
            {!isEdit && <span className="text-rose-500">*</span>}
          </label>
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-dashed border-base-300 bg-base-200/40 hover:border-primary/50 cursor-pointer transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <DocumentFileThumb file={form.file} name={initialData?.file_name || ""} size="sm" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-base-content truncate">
                  {form.file
                    ? form.file.name
                    : isEdit
                    ? `Current: ${initialData?.file_name || "Saved document"}`
                    : "Choose PDF, image, or office file"}
                </p>
                <p className="text-[11px] text-base-content/50">
                  {form.file ? formatFileSize(form.file.size) : "Up to 10 MB"}
                </p>
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/12 text-primary border border-primary/20 shrink-0">
              Browse
            </span>
            <input
              type="file"
              accept={ACCEPTED_DOC_TYPES}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setForm((p) => ({ ...p, file }));
                e.target.value = "";
              }}
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">Remarks</label>
          <textarea
            rows={2}
            maxLength={2000}
            placeholder="Verification notes or submission context..."
            value={form.remarks}
            onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={isEdit ? Save : Plus} loading={saving}>
            {isEdit ? "Save Document" : "Upload Document"}
          </Button>
        </div>
      </form>
    </>
  );
}
