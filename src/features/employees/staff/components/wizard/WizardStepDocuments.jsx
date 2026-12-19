import { useState } from "react";
import {
  FileCheck,
  Upload,
  Trash2,
  Plus,
  ExternalLink,
  CheckCircle2,
  FileText,
} from "lucide-react";
import DocumentFileThumb from "../../../../../common/components/DocumentFileThumb.jsx";
import FormSelect from "../../../../product-masters/products/components/FormSelect.jsx";
import {
  EMPLOYEE_DOCUMENT_TYPES,
  EMPLOYEE_DOCUMENT_TYPE_LABELS,
  DOCUMENT_VERIFICATION_META,
  formatFileSize,
  resolveEmployeeAssetUrl,
} from "../../../shared/utils/employeeHelper.js";

const CHECKLIST_TYPES = [
  "aadhaar",
  "pan",
  "address_proof",
  "signature",
  "education_certificate",
  "experience_certificate",
];

const ACCEPTED_DOC_TYPES =
  ".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.xls,.xlsx,.csv,.txt";

export default function WizardStepDocuments({
  data,
  isEdit,
  summaryPreview,
  existingDocs = [],
  removedDocIds = [],
  onQueueChecklistDoc,
  onAddExtraDoc,
  onUpdateQueuedDoc,
  onRemoveQueuedDoc,
  onToggleRemoveExistingDoc,
}) {
  const [customType, setCustomType] = useState("offer_letter");
  const [customDocNumber, setCustomDocNumber] = useState("");
  const [customRemarks, setCustomRemarks] = useState("");

  const activeExistingDocs = existingDocs.filter((d) => !removedDocIds.includes(String(d.id)));

  const handleChecklistUpload = (docType, file) => {
    if (!file) return;
    onQueueChecklistDoc(docType, file);
  };

  const handleExtraFilePick = (file) => {
    if (!file) return;
    onAddExtraDoc({
      document_type: customType || "other",
      document_number: customDocNumber.trim(),
      remarks: customRemarks.trim(),
      file,
    });
    setCustomDocNumber("");
    setCustomRemarks("");
  };

  const documentTypeOptions = EMPLOYEE_DOCUMENT_TYPES.map((t) => ({
    value: t,
    label: EMPLOYEE_DOCUMENT_TYPE_LABELS[t] || t,
  }));

  return (
    <div className="space-y-5">
      {/* Checklist KYC Upload Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
            <FileCheck className="w-3.5 h-3.5" /> Standard KYC & HR Document Checklist
          </p>
          <span className="text-[11px] text-base-content/50">
            PDF, Images, Office Docs (max 10 MB)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {CHECKLIST_TYPES.map((docType) => {
            const label = EMPLOYEE_DOCUMENT_TYPE_LABELS[docType] || docType;
            const queued = data.queuedDocs.find((d) => d.slotKey === docType);
            const saved = activeExistingDocs.find((d) => d.document_type === docType);
            const hasDoc = Boolean(queued || saved);

            return (
              <div
                key={docType}
                className={`rounded-2xl border p-3.5 transition-all duration-200 ${
                  hasDoc
                    ? "border-emerald-300/80 bg-emerald-50/50 dark:bg-emerald-950/25 dark:border-emerald-800/50"
                    : "border-base-300 bg-base-200/35"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {queued ? (
                      <DocumentFileThumb file={queued.file} size="sm" />
                    ) : saved ? (
                      <DocumentFileThumb
                        url={resolveEmployeeAssetUrl(saved.file_url)}
                        name={saved.file_name}
                        mimeType={saved.mime_type}
                        size="sm"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Upload className="w-4 h-4" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="text-xs font-bold text-base-content truncate">{label}</p>
                      <p className="text-[11px] text-base-content/55 truncate">
                        {queued
                          ? `${queued.file.name} • ${formatFileSize(queued.file.size)}`
                          : saved
                          ? `${saved.file_name} (Saved)`
                          : "Optional — click upload"}
                      </p>
                    </div>
                  </div>

                  {queued ? (
                    <button
                      type="button"
                      onClick={() => onRemoveQueuedDoc(queued.key)}
                      className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-rose-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      aria-label={`Remove ${label}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <label className="shrink-0 cursor-pointer text-[11px] font-bold text-primary bg-primary/12 hover:bg-primary/20 border border-primary/20 px-3 py-1.5 rounded-xl transition-colors">
                      {saved ? "Replace" : "Upload"}
                      <input
                        type="file"
                        accept={ACCEPTED_DOC_TYPES}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          handleChecklistUpload(docType, f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                </div>

                {queued && (
                  <div className="mt-2.5 pt-2.5 border-t border-emerald-500/15 grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Doc / ID Number (optional)"
                      maxLength={100}
                      value={queued.document_number || ""}
                      onChange={(e) =>
                        onUpdateQueuedDoc(queued.key, "document_number", e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-base-100 border border-base-300 text-[11px] text-base-content focus:outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      placeholder="Remarks (optional)"
                      maxLength={255}
                      value={queued.remarks || ""}
                      onChange={(e) => onUpdateQueuedDoc(queued.key, "remarks", e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-base-100 border border-base-300 text-[11px] text-base-content focus:outline-none focus:border-primary"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Additional Document Upload */}
      <div className="p-4 rounded-2xl border border-base-300 bg-base-200/35 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-base-content flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-primary" /> Attach Offer Letter, Appointment Letter or Other Document
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-4">
            <FormSelect
              label="Document Type"
              value={customType}
              options={documentTypeOptions}
              onChange={(val) => setCustomType(val || "other")}
              searchable={false}
              size="sm"
            />
          </div>
          <div className="sm:col-span-4 space-y-1">
            <label className="text-[11px] font-bold text-base-content/70 block">
              Reference / Doc Number
            </label>
            <input
              type="text"
              placeholder="Optional reference no."
              maxLength={100}
              value={customDocNumber}
              onChange={(e) => setCustomDocNumber(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-base-300 bg-base-100 text-xs text-base-content focus:outline-none focus:border-primary"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="w-full h-9 rounded-xl bg-primary/12 hover:bg-primary/20 text-primary border border-primary/25 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" /> Choose & Queue File
              <input
                type="file"
                accept={ACCEPTED_DOC_TYPES}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  handleExtraFilePick(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        {/* Extra queued docs list */}
        {data.queuedDocs.filter((d) => !d.slotKey).length > 0 && (
          <div className="space-y-2 pt-2 border-t border-base-300/70">
            {data.queuedDocs
              .filter((d) => !d.slotKey)
              .map((doc) => (
                <div
                  key={doc.key}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-base-100 border border-base-300"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <DocumentFileThumb file={doc.file} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-base-content truncate">
                        {EMPLOYEE_DOCUMENT_TYPE_LABELS[doc.document_type] || doc.document_type}
                        {doc.document_number ? ` • #${doc.document_number}` : ""}
                      </p>
                      <p className="text-[11px] text-base-content/55 truncate">
                        {doc.file.name} ({formatFileSize(doc.file.size)})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveQueuedDoc(doc.key)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Existing Saved Documents (Edit mode) */}
      {isEdit && existingDocs.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-base-200">
          <p className="text-xs font-bold uppercase tracking-wider text-base-content/60">
            Previously Uploaded Documents ({activeExistingDocs.length} active)
          </p>
          <div className="space-y-2">
            {existingDocs.map((doc) => {
              const markedDelete = removedDocIds.includes(String(doc.id));
              const vMeta =
                DOCUMENT_VERIFICATION_META[doc.verification_status] ||
                DOCUMENT_VERIFICATION_META.pending;
              const fileUrl = resolveEmployeeAssetUrl(doc.file_url);
              return (
                <div
                  key={doc.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-2xl border transition-opacity ${
                    markedDelete
                      ? "opacity-50 border-rose-300 bg-rose-50/30 dark:bg-rose-950/20"
                      : "border-base-300 bg-base-100"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <DocumentFileThumb
                      url={fileUrl}
                      name={doc.file_name}
                      mimeType={doc.mime_type}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-base-content truncate">
                          {doc.document_type_label || doc.document_type}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${vMeta.badge}`}>
                          {vMeta.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-base-content/55 truncate">{doc.file_name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {fileUrl && (
                      <a
                        href={fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary"
                        title="Open uploaded file"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleRemoveExistingDoc(doc.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        markedDelete
                          ? "bg-base-200 text-base-content"
                          : "bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                      }`}
                    >
                      {markedDelete ? "Undo" : "Remove"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Onboarding Summary Strip */}
      <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-extrabold text-primary uppercase tracking-wider">
          <CheckCircle2 className="w-4 h-4" /> Summary Before Saving
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[10px] text-base-content/55 uppercase font-semibold block">
              Employee
            </span>
            <span className="font-bold text-base-content block truncate">
              {summaryPreview.fullName || "—"}
            </span>
            <span className="text-[11px] font-mono text-base-content/65 block truncate">
              {summaryPreview.mobile || "—"}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-base-content/55 uppercase font-semibold block">
              Role & Joining
            </span>
            <span className="font-bold text-base-content block truncate">
              {summaryPreview.designationLabel || summaryPreview.departmentLabel || "General Staff"}
            </span>
            <span className="text-[11px] text-base-content/65 block truncate">
              {summaryPreview.joiningDate || "—"}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-base-content/55 uppercase font-semibold block">
              Branches & Contacts
            </span>
            <span className="font-bold text-base-content block">
              {data.branch_assignments.length} branch(es)
            </span>
            <span className="text-[11px] text-base-content/65 block">
              {data.emergency_contacts.length} emergency contact(s)
            </span>
          </div>
          <div>
            <span className="text-[10px] text-base-content/55 uppercase font-semibold block">
              Salary & Documents
            </span>
            <span className="font-bold text-base-content block">
              {data.bank_accounts.length} bank account(s)
            </span>
            <span className="text-[11px] text-base-content/65 inline-flex items-center gap-1">
              <FileText className="w-3 h-3" /> {data.queuedDocs.length + activeExistingDocs.length} doc(s)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
