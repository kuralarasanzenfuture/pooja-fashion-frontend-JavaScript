import { useState } from "react";
import {
  FileText,
  ExternalLink,
  Edit2,
  Trash2,
  Eye,
  UploadCloud,
  Calendar,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import DocumentFileThumb from "../../../common/components/DocumentFileThumb.jsx";
import ImageViewerModal from "../../../common/components/ui/ImageViewerModal.jsx";
import { toast } from "../../../common/components/toast/index.js";
import {
  useCustomerDocumentsByCustomer,
  useCreateCustomerDocument,
  useUpdateCustomerDocument,
  useDeleteCustomerDocument,
} from "../hooks/useCustomerDocuments.js";
import CustomerDocumentModal from "./CustomerDocumentModal.jsx";
import {
  DOCUMENT_TYPE_LABELS,
  extractList,
  extractCustomerError,
  formatDate,
  formatFileSize,
  resolveDocumentUrl,
} from "../utils/customerHelper.js";

export default function CustomerDocumentsTab({ customerId, companyId, customerName }) {
  const { data: docsResp, isLoading } = useCustomerDocumentsByCustomer(customerId);
  const documents = extractList(docsResp, ["documents"]);

  const createMut = useCreateCustomerDocument();
  const updateMut = useUpdateCustomerDocument();
  const deleteMut = useDeleteCustomerDocument();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewTitle, setPreviewTitle] = useState("");

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: editing.id, data: payload });
        toast.success("Document metadata updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Document uploaded and linked.");
      }
      setModalOpen(false);
      setEditing(null);
      return true;
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to save document."));
      return false;
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 flex items-center justify-center">
        <span className="loading loading-spinner loading-md text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-base-content">
            KYC & Business Compliance Documents
          </h3>
          <p className="text-xs text-base-content/60">
            GST certificates, PAN, Aadhaar, and trade agreements for {customerName || "this customer"}.
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={UploadCloud}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          Upload Document
        </Button>
      </div>

      {documents.length === 0 ? (
        <div className="p-10 rounded-3xl bg-base-200/40 border border-base-300 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center mx-auto">
            <FileText className="w-7 h-7" />
          </div>
          <h4 className="text-sm font-bold text-base-content">No Documents Uploaded</h4>
          <p className="text-xs text-base-content/60 max-w-md mx-auto">
            Upload scanned KYC copies (GST, PAN, Aadhaar) or attach cloud reference links.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => {
            const url = resolveDocumentUrl(doc.file_url);
            const isImage =
              String(doc.mime_type || "").startsWith("image/") ||
              /\.(png|jpe?g|webp|gif)$/i.test(doc.file_name || "");

            return (
              <div
                key={doc.id}
                className="rounded-3xl p-5 border border-base-300 bg-base-100 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
                      {DOCUMENT_TYPE_LABELS[doc.document_type] || doc.document_type}
                    </span>
                    <span className="text-[11px] font-mono text-base-content/50">
                      {formatFileSize(doc.file_size)}
                    </span>
                  </div>

                  <div className="flex items-start gap-3">
                    {url && isImage ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewUrl(url);
                          setPreviewTitle(doc.file_name);
                        }}
                        className="cursor-pointer hover:opacity-85 transition-opacity shrink-0"
                        title="Click to zoom image"
                      >
                        <DocumentFileThumb
                          url={url}
                          name={doc.file_name}
                          mimeType={doc.mime_type}
                          size="md"
                        />
                      </button>
                    ) : (
                      <DocumentFileThumb
                        url={url}
                        name={doc.file_name}
                        mimeType={doc.mime_type}
                        size="md"
                      />
                    )}
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-base-content truncate">{doc.file_name}</h4>
                      {doc.document_number && (
                        <p className="text-xs font-mono text-primary font-semibold mt-0.5">
                          #{doc.document_number}
                        </p>
                      )}
                    </div>
                  </div>
                  {doc.remarks && (
                    <p className="text-xs text-base-content/60 mt-2 line-clamp-2">{doc.remarks}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-base-200 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-[11px] text-base-content/50">
                    <Calendar className="w-3 h-3" /> {formatDate(doc.uploaded_at)}
                  </span>
                  <div className="flex items-center gap-1">
                    {url && isImage && (
                      <div className="tooltip tooltip-top" data-tip="Preview Image">
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewUrl(url);
                            setPreviewTitle(doc.file_name);
                          }}
                          className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary cursor-pointer"
                          aria-label="Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                    {url && (
                      <div className="tooltip tooltip-top" data-tip="Open File">
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary inline-flex"
                          aria-label="Open file"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    )}
                    <div className="tooltip tooltip-top" data-tip="Edit Metadata">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(doc);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                        aria-label="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="tooltip tooltip-top tooltip-error" data-tip="Delete Document">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteMut.mutateAsync({ id: doc.id });
                            toast.success("Document deleted.");
                          } catch (err) {
                            toast.error(extractCustomerError(err, "Failed to delete document."));
                          }
                        }}
                        className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CustomerDocumentModal
        isOpen={modalOpen}
        customerId={customerId}
        companyId={companyId}
        initialData={editing}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
      />

      {previewUrl && (
        <ImageViewerModal
          isOpen={Boolean(previewUrl)}
          imageUrl={previewUrl}
          title={previewTitle}
          onClose={() => setPreviewUrl(null)}
        />
      )}
    </div>
  );
}

