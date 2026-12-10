import { useState } from "react";
import { X, UploadCloud, FileText, Save, Plus, AlertCircle, Link as LinkIcon } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import DocumentFileThumb from "../../../common/components/DocumentFileThumb.jsx";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import {
  CUSTOMER_DOCUMENT_TYPES,
  DOCUMENT_TYPE_LABELS,
  formatFileSize,
} from "../utils/customerHelper.js";

const EMPTY_FORM = {
  mode: "file", // "file" | "metadata"
  document_type: CUSTOMER_DOCUMENT_TYPES.GST_CERTIFICATE,
  document_number: "",
  file: null,
  file_name: "",
  file_key: "",
  file_url: "",
  remarks: "",
};

export default function CustomerDocumentModal(props) {
  const { isOpen = false, initialData = null, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
      >
        <CustomerDocumentBody
          key={initialData?.id ? `edit-${initialData.id}` : "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function CustomerDocumentBody({
  customerId,
  companyId,
  initialData = null,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          mode: "metadata",
          document_type: initialData.document_type || CUSTOMER_DOCUMENT_TYPES.OTHER,
          document_number: initialData.document_number || "",
          file: null,
          file_name: initialData.file_name || "",
          file_key: initialData.file_key || "",
          file_url: initialData.file_url || "",
          remarks: initialData.remarks || "",
        }
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState({});

  const setField = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.document_type.trim()) next.document_type = "Document type is required.";
    if (!isEdit && form.mode === "file" && !form.file) {
      next.file = "Choose a file (PDF, image, doc, CSV up to 10MB).";
    }
    if ((isEdit || form.mode === "metadata") && !form.file_name.trim()) {
      next.file_name = "File name is required.";
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    if (isEdit) {
      const ok = await onSubmit?.({
        isEdit: true,
        payload: {
          document_type: form.document_type,
          document_number: form.document_number.trim() || null,
          file_name: form.file_name.trim(),
          ...(form.file_key.trim() ? { file_key: form.file_key.trim() } : {}),
          file_url: form.file_url.trim() || null,
          remarks: form.remarks.trim() || null,
        },
      });
      if (ok !== false) handleClose();
      return;
    }

    const ok = await onSubmit?.({
      isEdit: false,
      payload: {
        company_id: companyId,
        customer_id: customerId,
        document_type: form.document_type,
        document_number: form.document_number.trim() || null,
        remarks: form.remarks.trim() || null,
        ...(form.mode === "file"
          ? { file: form.file }
          : {
              file_name: form.file_name.trim(),
              file_key: form.file_key.trim() || form.file_url.trim() || form.file_name.trim(),
              file_url: form.file_url.trim() || null,
            }),
      },
    });
    if (ok !== false) handleClose();
  };

  return (
    <>
        <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-base-content">
                {isEdit ? "Update Document Details" : "Upload Customer KYC Document"}
              </h3>
              <p className="text-xs text-base-content/60">
                Store GST certificates, PAN/Aadhaar, or trade agreements.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!isEdit && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-base-200 border border-base-300">
              {[
                { id: "file", label: "Upload File", icon: UploadCloud },
                { id: "metadata", label: "External URL Reference", icon: LinkIcon },
              ].map((m) => {
                const Icon = m.icon;
                const active = form.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setField("mode", m.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      active
                        ? "bg-primary text-primary-content shadow-xs"
                        : "text-base-content/70 hover:text-base-content"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              label="Document Type *"
              value={form.document_type}
              options={Object.entries(DOCUMENT_TYPE_LABELS).map(([k, v]) => ({
                value: k,
                label: v,
              }))}
              onChange={(val) => setField("document_type", val)}
              error={errors.document_type}
              searchable={false}
            />

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Document Number
              </label>
              <input
                type="text"
                value={form.document_number}
                onChange={(e) => setField("document_number", e.target.value)}
                placeholder="GSTIN / PAN / License No"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 font-mono text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {!isEdit && form.mode === "file" ? (
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Select File <span className="text-rose-500">*</span>
              </label>
              <label
                className={`flex flex-col justify-center p-4 rounded-2xl border-2 border-dashed cursor-pointer transition-colors ${
                  errors.file
                    ? "border-rose-400 bg-rose-500/5"
                    : "border-base-300 hover:border-primary bg-base-200/30"
                }`}
              >
                {form.file ? (
                  <div className="flex items-center gap-3.5 text-left">
                    <DocumentFileThumb file={form.file} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-base-content truncate">
                        {form.file.name}
                      </p>
                      <p className="text-[11px] text-base-content/55 mt-0.5">
                        {formatFileSize(form.file.size)} • Click to replace
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-1">
                    <UploadCloud className="w-7 h-7 text-primary mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-base-content">
                      Click to browse document
                    </p>
                    <p className="text-[11px] text-base-content/50 mt-0.5">
                      PDF, JPG, PNG, WebP, DOCX, XLSX, CSV (max 10 MB)
                    </p>
                  </div>
                )}
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.txt,.csv,.doc,.docx,.xls,.xlsx"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setField("file", f);
                  }}
                />
              </label>
              {errors.file && (
                <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.file}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  File Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.file_name}
                  onChange={(e) => setField("file_name", e.target.value)}
                  placeholder="gst-certificate.pdf"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border text-sm text-base-content focus:outline-none ${
                    errors.file_name ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.file_name && (
                  <p className="mt-1 text-xs text-rose-500">{errors.file_name}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  File URL / Cloud Link
                </label>
                <input
                  type="text"
                  value={form.file_url}
                  onChange={(e) => setField("file_url", e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">Remarks</label>
            <textarea
              rows={2}
              value={form.remarks}
              onChange={(e) => setField("remarks", e.target.value)}
              placeholder="Verification notes or expiry reminders..."
              className="w-full px-3.5 py-2 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
            />
          </div>

          <div className="pt-2 border-t border-base-200 flex items-center justify-end gap-2.5">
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
              {isEdit ? "Update Metadata" : "Save Document"}
            </Button>
          </div>
        </form>
    </>
  );
}

