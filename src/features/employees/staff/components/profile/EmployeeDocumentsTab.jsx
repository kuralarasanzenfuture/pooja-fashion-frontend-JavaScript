import { useState } from "react";
import {
  FileText,
  UploadCloud,
  ExternalLink,
  Eye,
  ShieldCheck,
  Edit2,
  Trash2,
  Calendar,
} from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import DocumentFileThumb from "../../../../../common/components/DocumentFileThumb.jsx";
import ImageViewerModal from "../../../../../common/components/ui/ImageViewerModal.jsx";
import { toast } from "../../../../../common/components/toast/index.js";
import {
  useCreateEmployeeDocument,
  useUpdateEmployeeDocument,
  useVerifyEmployeeDocument,
  useDeleteEmployeeDocument,
} from "../../../documents/hooks/useEmployeeDocuments.js";
import DocumentVerifyModal from "../../../documents/components/DocumentVerifyModal.jsx";
import EmployeeDocumentModal from "./EmployeeDocumentModal.jsx";
import { EmployeeDeleteModal } from "../../../shared/components/EmployeeSharedUI.jsx";
import {
  DOCUMENT_VERIFICATION_META,
  extractEmployeeError,
  formatDate,
  formatFileSize,
  resolveEmployeeAssetUrl,
} from "../../../shared/utils/employeeHelper.js";

export default function EmployeeDocumentsTab({ employee, documents = [], onChanged }) {
  const [modal, setModal] = useState({ open: false, data: null });
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewState, setPreviewState] = useState({ url: null, title: "" });

  const createMut = useCreateEmployeeDocument();
  const updateMut = useUpdateEmployeeDocument();
  const verifyMut = useVerifyEmployeeDocument();
  const deleteMut = useDeleteEmployeeDocument();

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync(payload);
        toast.success("Document updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Document uploaded and linked.");
      }
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save document."));
      return false;
    }
  };

  const handleVerify = async ({ id, data }) => {
    try {
      await verifyMut.mutateAsync({ id, data });
      toast.success(`Document marked ${data.verification_status}.`);
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to verify document."));
      return false;
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Document "${deleteTarget.file_name}" deleted.`);
      setDeleteTarget(null);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete document."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-base-content">Employee KYC & HR Documents</h3>
          <p className="text-xs text-base-content/55">
            Upload, preview, and verify Aadhaar, PAN, photo, and offer/appointment records.
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={UploadCloud}
          onClick={() => setModal({ open: true, data: null })}
        >
          Upload Document
        </Button>
      </div>

      {documents.length === 0 ? (
        <div className="p-10 rounded-3xl border border-dashed border-base-300 bg-base-200/35 text-center space-y-2">
          <FileText className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No documents uploaded</p>
          <p className="text-xs text-base-content/55">
            Attach Aadhaar, PAN, education certificates, or signed appointment letters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => {
            const url = resolveEmployeeAssetUrl(doc.file_url);
            const vMeta =
              DOCUMENT_VERIFICATION_META[doc.verification_status] ||
              DOCUMENT_VERIFICATION_META.pending;
            const isImage =
              String(doc.mime_type || "").startsWith("image/") ||
              /\.(png|jpe?g|webp|gif)$/i.test(doc.file_name || "");

            return (
              <div
                key={doc.id}
                className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                      {doc.document_type_label || doc.document_type}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${vMeta.badge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${vMeta.dot}`} />
                      {vMeta.label}
                    </span>
                  </div>

                  <div className="flex items-start gap-3">
                    <DocumentFileThumb
                      url={url}
                      name={doc.file_name}
                      mimeType={doc.mime_type}
                      size="md"
                    />
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-base-content truncate">
                        {doc.file_name}
                      </h4>
                      <p className="text-[11px] text-base-content/50 mt-0.5">
                        {formatFileSize(doc.file_size_bytes)}
                      </p>
                      {doc.document_number_masked && (
                        <p className="text-xs font-mono text-primary font-semibold mt-0.5">
                          #{doc.document_number_masked}
                        </p>
                      )}
                    </div>
                  </div>

                  {doc.remarks && (
                    <p className="text-xs text-base-content/60 line-clamp-2">{doc.remarks}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-base-200 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-[11px] text-base-content/50">
                    <Calendar className="w-3 h-3" /> {formatDate(doc.uploaded_at)}
                  </span>
                  <div className="flex items-center gap-1">
                    {url && isImage && (
                      <button
                        type="button"
                        onClick={() => setPreviewState({ url, title: doc.file_name })}
                        className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary cursor-pointer"
                        title="Preview Image"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    )}
                    {url && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary"
                        title="Open File"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setVerifyTarget(doc)}
                      className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-base-content/60 hover:text-emerald-600 cursor-pointer"
                      title="Verify / Reject"
                    >
                      <ShieldCheck className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, data: doc })}
                      className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(doc)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <EmployeeDocumentModal
        isOpen={modal.open}
        companyId={employee.company_id}
        employeeId={employee.id}
        initialData={modal.data}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setModal({ open: false, data: null })}
        onSubmit={handleSubmit}
      />

      <DocumentVerifyModal
        isOpen={Boolean(verifyTarget)}
        documentItem={verifyTarget}
        saving={verifyMut.isPending}
        onClose={() => setVerifyTarget(null)}
        onSubmit={handleVerify}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Document"
        itemName={deleteTarget?.file_name || ""}
        itemCode={deleteTarget?.document_type_label || ""}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      {previewState.url && (
        <ImageViewerModal
          isOpen={Boolean(previewState.url)}
          imageUrl={previewState.url}
          title={previewState.title}
          onClose={() => setPreviewState({ url: null, title: "" })}
        />
      )}
    </div>
  );
}
