import { useState } from "react";
import { Plus, Trash2, ExternalLink, Calendar, ShieldCheck, Eye } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import DocumentFileThumb from "../../../common/components/DocumentFileThumb.jsx";
import ImageViewerModal from "../../../common/components/ui/ImageViewerModal.jsx";
import { toast } from "../../../common/components/toast/index.js";
import {
  useSupplierDocumentsBySupplier,
  useCreateSupplierDocument,
  useDeleteSupplierDocument,
} from "../hooks/useSupplierDocuments.js";
import SupplierDocumentModal from "./SupplierDocumentModal.jsx";
import {
  SUPPLIER_DOCUMENT_LABELS,
  extractList,
  extractSupplierError,
  formatDate,
  formatFileSize,
  getDocumentExpiryMeta,
  resolveDocumentUrl,
} from "../utils/supplierHelper.js";

const DOC_TYPE_BADGE = {
  gst: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300",
  pan: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  agreement: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/40 dark:text-fuchsia-300",
  license: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  other: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
};

export default function SupplierDocumentsTab({ supplierId, companyId }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewTitle, setPreviewTitle] = useState("");
  const { data: resp, isLoading } = useSupplierDocumentsBySupplier(supplierId);
  const createMut = useCreateSupplierDocument();
  const deleteMut = useDeleteSupplierDocument();

  const documents = extractList(resp, ["documents"]);

  const handleUpload = async (payload) => {
    try {
      await createMut.mutateAsync(payload);
      toast.success("Supplier document uploaded.");
      return true;
    } catch (err) {
      toast.error(extractSupplierError(err, "Failed to upload document."));
      return false;
    }
  };

  const handleDelete = async (doc) => {
    try {
      await deleteMut.mutateAsync(doc.id);
      toast.success("Document removed.");
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  if (isLoading) {
    return (
      <div className="p-10 flex justify-center">
        <span className="loading loading-spinner loading-md text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-base-content">Compliance & KYC Documents</h3>
          <p className="text-xs text-base-content/55">
            GST registrations, PAN cards, supply agreements, and license renewals
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          onClick={() => setModalOpen(true)}
        >
          Upload Document
        </Button>
      </div>

      {documents.length === 0 ? (
        <div className="p-10 rounded-3xl border border-dashed border-base-300 text-center space-y-2">
          <ShieldCheck className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No documents uploaded yet</p>
          <p className="text-xs text-base-content/50">
            Attach supplier GST certificate, PAN card, or mill agreements with expiry tracking.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => {
            const href = resolveDocumentUrl(doc.file_url || doc.file_key);
            const isImage =
              String(doc.mime_type || "").startsWith("image/") ||
              /\.(png|jpe?g|webp|gif|bmp)$/i.test(doc.file_name || doc.file_url || "");
            const expiry = getDocumentExpiryMeta(doc.expiry_date, doc.is_expired);
            return (
              <div
                key={doc.id}
                className="p-5 rounded-3xl border border-base-300 bg-base-100 shadow-2xs flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase border ${
                        DOC_TYPE_BADGE[doc.document_type] || DOC_TYPE_BADGE.other
                      }`}
                    >
                      {SUPPLIER_DOCUMENT_LABELS[doc.document_type] || doc.document_type}
                    </span>
                    {expiry && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${expiry.badge}`}
                      >
                        <Calendar className="w-2.5 h-2.5" /> {expiry.label}
                      </span>
                    )}
                  </div>

                  <div className="flex items-start gap-3">
                    {href && isImage ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewUrl(href);
                          setPreviewTitle(doc.file_name);
                        }}
                        className="cursor-pointer hover:opacity-85 transition-opacity shrink-0"
                        title="Click to zoom image"
                      >
                        <DocumentFileThumb
                          url={href}
                          name={doc.file_name}
                          mimeType={doc.mime_type}
                          size="md"
                        />
                      </button>
                    ) : (
                      <DocumentFileThumb
                        url={href}
                        name={doc.file_name}
                        mimeType={doc.mime_type}
                        size="md"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-base-content truncate" title={doc.file_name}>
                        {doc.file_name}
                      </p>
                      {doc.document_number && (
                        <p className="font-mono text-[11px] font-semibold text-base-content/70 mt-0.5">
                          No: {doc.document_number}
                        </p>
                      )}
                      <p className="text-[10px] text-base-content/50 mt-0.5">
                        {doc.file_size ? `${formatFileSize(doc.file_size)} • ` : ""}
                        Uploaded {formatDate(doc.uploaded_at)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 mt-3 border-t border-base-200 text-xs">
                  <div className="flex items-center gap-2.5">
                    {href && isImage && (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewUrl(href);
                          setPreviewTitle(doc.file_name);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                    )}
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-base-content/70 hover:text-primary hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Open File
                      </a>
                    ) : (
                      <span className="text-[11px] text-base-content/40">No file URL</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/55 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SupplierDocumentModal
        isOpen={modalOpen}
        supplierId={supplierId}
        companyId={companyId}
        saving={createMut.isPending}
        onClose={() => setModalOpen(false)}
        onSubmit={handleUpload}
      />

      <ImageViewerModal
        isOpen={Boolean(previewUrl)}
        imageUrl={previewUrl}
        title={previewTitle}
        onClose={() => setPreviewUrl(null)}
      />
    </div>
  );
}

