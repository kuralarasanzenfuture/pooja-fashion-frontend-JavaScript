import { useState } from "react";
import { X, UploadCloud, FileText, Link as LinkIcon, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import DocumentFileThumb from "../../../common/components/DocumentFileThumb.jsx";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import {
  SUPPLIER_DOCUMENT_TYPES,
  SUPPLIER_DOCUMENT_LABELS,
  formatFileSize,
} from "../utils/supplierHelper.js";

export default function SupplierDocumentModal(props) {
  const { isOpen = false, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <SupplierDocumentBody {...props} handleClose={handleClose} />
      </div>
    </div>
  );
}

function SupplierDocumentBody({ supplierId, companyId, saving = false, handleClose, onSubmit }) {
  const [mode, setMode] = useState("file");
  const [docType, setDocType] = useState(SUPPLIER_DOCUMENT_TYPES.GST);
  const [docNumber, setDocNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (mode === "file" && !file) {
      setError("Please select a document file to upload.");
      return;
    }
    if (mode === "link" && (!fileName.trim() || !fileUrl.trim())) {
      setError("Please provide both Document Name and URL / Reference Key.");
      return;
    }

    const ok = await onSubmit?.({
      company_id: companyId,
      supplier_id: supplierId,
      document_type: docType,
      document_number: docNumber,
      expiry_date: expiryDate,
      file: mode === "file" ? file : null,
      file_name: mode === "link" ? fileName : file?.name || "",
      file_key: mode === "link" ? fileUrl : "",
      file_url: mode === "link" ? fileUrl : "",
    });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">Upload Compliance Document</h3>
            <p className="text-[11px] text-base-content/55">
              GST Certificate, PAN, Supply Agreement, or Trade License (10MB max)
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

      <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-base-200">
          <button
            type="button"
            onClick={() => setMode("file")}
            className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              mode === "file" ? "bg-base-100 shadow-xs text-primary" : "text-base-content/60"
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" /> File Upload
          </button>
          <button
            type="button"
            onClick={() => setMode("link")}
            className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              mode === "link" ? "bg-base-100 shadow-xs text-primary" : "text-base-content/60"
            }`}
          >
            <LinkIcon className="w-3.5 h-3.5" /> External URL / Ref
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormSelect
            label="Document Type"
            value={docType}
            options={Object.values(SUPPLIER_DOCUMENT_TYPES).map((t) => ({
              value: t,
              label: SUPPLIER_DOCUMENT_LABELS[t] || t,
            }))}
            onChange={setDocType}
          />
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Document / Certificate No
            </label>
            <input
              type="text"
              placeholder="e.g. 24ABCDE1234F1Z5"
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">
            Expiry / Renewal Date (Optional)
          </label>
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
          />
        </div>

        {mode === "file" ? (
          <label className="block p-4 rounded-2xl border-2 border-dashed border-primary/35 bg-primary/5 hover:bg-primary/10 transition-colors cursor-pointer">
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.xls,.xlsx,.csv,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
            {file ? (
              <div className="flex items-center gap-3.5 text-left">
                <DocumentFileThumb file={file} size="md" />
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-bold text-base-content truncate">{file.name}</p>
                  <p className="text-base-content/55 mt-0.5">
                    {formatFileSize(file.size)} • Click to replace
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center text-xs py-1">
                <UploadCloud className="w-7 h-7 text-primary mx-auto mb-1.5" />
                <p className="font-bold text-primary">Click to browse file</p>
                <p className="text-base-content/55 mt-0.5">
                  PDF, JPG, PNG, WebP, Word, Excel up to 10 MB
                </p>
              </div>
            )}
          </label>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                Document Display Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Signed Rate Contract 2026.pdf"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                File URL or Storage Key <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="https://... or /uploads/..."
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-base-200">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={UploadCloud} loading={saving}>
            Upload Document
          </Button>
        </div>
      </form>
    </>
  );
}

