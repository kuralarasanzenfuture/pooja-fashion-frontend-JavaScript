import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  FileText,
  UploadCloud,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  ExternalLink,
  ShieldCheck,
  Edit2,
  Trash2,
  Building,
  X,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import DocumentFileThumb from "../../../../common/components/DocumentFileThumb.jsx";
import ImageViewerModal from "../../../../common/components/ui/ImageViewerModal.jsx";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { ROUTES } from "../../../../constants/routes.js";
import {
  useEmployeeDocuments,
  useCreateEmployeeDocument,
  useUpdateEmployeeDocument,
  useVerifyEmployeeDocument,
  useDeleteEmployeeDocument,
} from "../hooks/useEmployeeDocuments.js";
import {
  EmployeeSearchBar,
  EmployeeStatCard,
  EmployeeDeleteModal,
} from "../../shared/components/EmployeeSharedUI.jsx";
import EmployeeDocumentModal from "../../staff/components/profile/EmployeeDocumentModal.jsx";
import DocumentVerifyModal from "../components/DocumentVerifyModal.jsx";
import {
  EMPLOYEE_DOCUMENT_TYPES,
  EMPLOYEE_DOCUMENT_TYPE_LABELS,
  DOCUMENT_VERIFICATION_STATUSES,
  DOCUMENT_VERIFICATION_META,
  canUserSelectCompany,
  extractList,
  extractEmployeeError,
  formatDate,
  formatFileSize,
  resolveEmployeeAssetUrl,
} from "../../shared/utils/employeeHelper.js";

export default function EmployeeDocumentsPage() {
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [companyFilter, setCompanyFilter] = useState("");
  const [docTypeFilter, setDocTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [expiredOnly, setExpiredOnly] = useState(false);

  const [docModal, setDocModal] = useState({ open: false, data: null });
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewState, setPreviewState] = useState({ url: null, title: "" });

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);
  const singleCompanyId =
    canSelectCompany && companies.length === 1 ? String(companies[0].id) : "";

  const companyOptions = useMemo(
    () => [
      { value: "", label: "All Companies" },
      ...companies.map((c) => ({
        value: String(c.id),
        label: c.companyName || c.company_name || `Company #${c.id}`,
      })),
    ],
    [companies]
  );

  const queryParams = useMemo(() => {
    const p = {
      page,
      limit,
      search: search.trim() || undefined,
      document_type: docTypeFilter || undefined,
      verification_status: statusFilter || undefined,
      ...(expiredOnly ? { expired_only: "true" } : {}),
    };
    if (canSelectCompany && companyFilter) p.company_id = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.company_id = Number(userCompanyId);
    return p;
  }, [page, limit, search, docTypeFilter, statusFilter, expiredOnly, canSelectCompany, companyFilter, userCompanyId]);

  const { data: docsResp, isLoading, isFetching, refetch } = useEmployeeDocuments(queryParams);
  const createMut = useCreateEmployeeDocument();
  const updateMut = useUpdateEmployeeDocument();
  const verifyMut = useVerifyEmployeeDocument();
  const deleteMut = useDeleteEmployeeDocument();

  const documents = useMemo(() => extractList(docsResp, ["documents"]), [docsResp]);
  const meta = docsResp?.meta || { page: 1, limit, total: documents.length, totalPages: 1 };

  const activeFiltersCount = [
    search.trim(),
    docTypeFilter,
    statusFilter,
    expiredOnly ? "expired" : "",
    canSelectCompany ? companyFilter : "",
  ].filter(Boolean).length;

  const handleSaveDoc = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync(payload);
        toast.success("Employee document updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Employee document uploaded.");
      }
      refetch();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save employee document."));
      return false;
    }
  };

  const handleVerifySubmit = async ({ id, data }) => {
    try {
      await verifyMut.mutateAsync({ id, data });
      toast.success(`Document marked ${data.verification_status}.`);
      refetch();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to verify document."));
      return false;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Document "${deleteTarget.file_name}" deleted.`);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete document."));
    }
  };

  const effectiveCompanyId = companyFilter || singleCompanyId || userCompanyId;
  const verifiedCount = documents.filter((d) => d.verification_status === "verified").length;
  const pendingCount = documents.filter((d) => d.verification_status === "pending").length;
  const rejectedCount = documents.filter((d) => d.verification_status === "rejected").length;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Employees", href: ROUTES.EMPLOYEES },
          { label: "Employee Documents" },
        ]}
        title="Employee Documents Vault"
        description="Review KYC copies, educational certificates, and appointment letters across your staff."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-bottom" data-tip="Refresh Documents">
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => refetch()}
                loading={isFetching && !isLoading}
              />
            </div>
            <Button
              variant="clip-six"
              size="sm"
              icon={UploadCloud}
              onClick={() => setDocModal({ open: true, data: null })}
            >
              Upload Document
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <EmployeeStatCard
          label="Total Records"
          value={meta.total ?? documents.length}
          sublabel="Matching uploaded files"
          icon={FileText}
          iconClassName="bg-indigo-500/10 border-indigo-500/20 text-indigo-600"
        />
        <EmployeeStatCard
          label="Verified"
          value={verifiedCount}
          sublabel="Current page approved"
          icon={CheckCircle2}
          iconClassName="bg-emerald-500/10 border-emerald-500/20 text-emerald-600"
          valueClassName="text-emerald-600 dark:text-emerald-400"
        />
        <EmployeeStatCard
          label="Pending Review"
          value={pendingCount}
          sublabel="Awaiting HR approval"
          icon={Clock}
          iconClassName="bg-amber-500/10 border-amber-500/20 text-amber-600"
        />
        <EmployeeStatCard
          label="Rejected"
          value={rejectedCount}
          sublabel="Needs re-submission"
          icon={XCircle}
          iconClassName="bg-rose-500/10 border-rose-500/20 text-rose-600"
        />
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <EmployeeSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by employee name, code, filename, or remarks..."
          />
          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDocTypeFilter("");
                setStatusFilter("");
                setExpiredOnly(false);
                if (canSelectCompany) setCompanyFilter("");
                setPage(1);
              }}
              className="inline-flex items-center gap-1 text-xs text-rose-600 font-bold px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 cursor-pointer self-start lg:self-auto"
            >
              <X className="w-3.5 h-3.5" /> Reset ({activeFiltersCount})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-base-200/80">
          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              value={companyFilter}
              options={companyOptions}
              onChange={(val) => {
                setCompanyFilter(val);
                setPage(1);
              }}
              icon={Building}
              searchable={true}
            />
          )}
          <MasterFilterDropdown
            label="Document Type"
            value={docTypeFilter}
            options={[
              { value: "", label: "All Types" },
              ...EMPLOYEE_DOCUMENT_TYPES.map((t) => ({
                value: t,
                label: EMPLOYEE_DOCUMENT_TYPE_LABELS[t] || t,
              })),
            ]}
            onChange={(val) => {
              setDocTypeFilter(val);
              setPage(1);
            }}
          />
          <MasterFilterDropdown
            label="Verification"
            value={statusFilter}
            options={[
              { value: "", label: "All Statuses" },
              ...DOCUMENT_VERIFICATION_STATUSES.map((s) => ({
                value: s,
                label: DOCUMENT_VERIFICATION_META[s]?.label || s,
                dotColor: DOCUMENT_VERIFICATION_META[s]?.dot,
              })),
            ]}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          />
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={expiredOnly}
              onChange={(e) => {
                setExpiredOnly(e.target.checked);
                setPage(1);
              }}
              className="checkbox checkbox-primary checkbox-xs"
            />
            <span>Expired Only</span>
          </label>
        </div>
      </div>

      {/* Documents Grid */}
      {isLoading ? (
        <div className="p-12 rounded-3xl border border-base-300 bg-base-100 flex items-center justify-center">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : documents.length === 0 ? (
        <div className="p-12 rounded-3xl border border-base-300 bg-base-100 text-center space-y-3">
          <FileText className="w-10 h-10 text-base-content/30 mx-auto" />
          <p className="font-bold text-sm text-base-content">No matching employee documents</p>
          <p className="text-xs text-base-content/55">
            Upload Aadhaar, PAN, photo, or signed letters for any employee.
          </p>
          <Button variant="clip-six" size="sm" onClick={() => setDocModal({ open: true, data: null })}>
            Upload Document
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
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
                className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                      {doc.document_type_label || doc.document_type}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${vMeta.badge}`}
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
                      <h4 className="text-sm font-bold text-base-content truncate">
                        {doc.file_name}
                      </h4>
                      <Link
                        to={`/employees/${doc.employee_id}`}
                        className="text-xs font-semibold text-primary hover:underline block truncate mt-0.5"
                      >
                        {doc.employee_name || `Employee #${doc.employee_id}`}{" "}
                        {doc.employee_code ? `(${doc.employee_code})` : ""}
                      </Link>
                      <div className="flex items-center gap-2 text-[11px] text-base-content/50 mt-0.5">
                        <span>{formatFileSize(doc.file_size_bytes)}</span>
                        {doc.document_number_masked && (
                          <span className="font-mono">{doc.document_number_masked}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {doc.remarks && (
                    <p className="text-xs text-base-content/60 line-clamp-2">{doc.remarks}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-base-200 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[11px] text-base-content/50">
                    Uploaded {formatDate(doc.uploaded_at)}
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
                      onClick={() => setDocModal({ open: true, data: doc })}
                      className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                      title="Edit Metadata"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(doc)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                      title="Delete Document"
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

      {!isLoading && documents.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || documents.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <EmployeeDocumentModal
        isOpen={docModal.open}
        companyId={effectiveCompanyId}
        allowEmployeeSelect={true}
        initialData={docModal.data}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setDocModal({ open: false, data: null })}
        onSubmit={handleSaveDoc}
      />

      <DocumentVerifyModal
        isOpen={Boolean(verifyTarget)}
        documentItem={verifyTarget}
        saving={verifyMut.isPending}
        onClose={() => setVerifyTarget(null)}
        onSubmit={handleVerifySubmit}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Document"
        itemName={deleteTarget?.file_name || ""}
        itemCode={deleteTarget?.document_type_label || ""}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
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
