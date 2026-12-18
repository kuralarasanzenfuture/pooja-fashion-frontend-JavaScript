import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  History,
  Printer,
  Search,
  Eye,
  Trash2,
  RotateCcw,
  Layers,
  Tag,
  CheckCircle2,
  X,
  ArrowUpRight,
  Building,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useCompanies, useCompany } from "../../../company/hooks/useCompanies.js";
import {
  usePrintJobsList,
  usePrintJobStats,
  useReprintPrintJobMutation,
  useDeletePrintJobMutation,
} from "../hooks/useProductBarcodes.js";
import {
  DEFAULT_LABEL_CONFIG,
  printBarcodeLabelsSheet,
  resolveLabelBusinessName,
} from "../utils/labelPrint.js";
import { getBarcodeErrorMessage } from "../utils/barcodeHelper.js";
import { THERMAL_RECEIPT_LOGO } from "../../../pos/utils/receiptPrint.js";

const extractList = (resp, keys = []) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  for (const k of keys) {
    if (Array.isArray(resp?.[k])) return resp[k];
    if (Array.isArray(resp?.data?.[k])) return resp.data[k];
  }
  return [];
};

const STATUS_BADGE = {
  created: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25",
  validating: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/25",
  queued: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25",
  submitted: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/25",
  printing: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
  completed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  partially_completed: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25",
  failed: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25",
  cancelled: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25",
  reprinted: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
};

export default function PrintHistoryPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [companyId, setCompanyId] = useState(userCompanyId ? String(userCompanyId) : "");
  const [search, setSearch] = useState("");
  const [targetFilter, setTargetFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [inspectModal, setInspectModal] = useState({ isOpen: false, job: null });

  const {
    isRendered: isInspectRendered,
    handleClose: handleCloseInspect,
    backdropClasses,
    cardClasses,
  } = useModalAnimation(inspectModal.isOpen, () =>
    setInspectModal((prev) => ({ ...prev, isOpen: false }))
  );

  const inspectJob = inspectModal.job;

  const { data: companiesResp } = useCompanies(
    { limit: 50, status: "active" },
    { enabled: canSelectCompany && !userCompanyId }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);
  const activeCompanyId =
    companyId || (userCompanyId ? String(userCompanyId) : companies[0]?.id ? String(companies[0].id) : "");
  const companyOptions = useMemo(
    () =>
      companies.map((c) => ({
        value: String(c.id),
        label: c.companyName || c.company_name || `Company #${c.id}`,
      })),
    [companies]
  );

  const { data: companyResp } = useCompany(activeCompanyId, { enabled: Boolean(activeCompanyId) });
  const companyDoc = companyResp?.data || companyResp || null;

  const queryParams = useMemo(
    () => ({
      page,
      limit: 15,
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(targetFilter ? { print_target: targetFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
    }),
    [page, activeCompanyId, search, targetFilter, statusFilter, fromDate, toDate]
  );

  const { data: jobsResp, isLoading } = usePrintJobsList(queryParams, {
    enabled: Boolean(activeCompanyId),
  });
  const { data: statsResp } = usePrintJobStats(
    activeCompanyId ? { company_id: Number(activeCompanyId) } : {},
    { enabled: Boolean(activeCompanyId) }
  );

  const jobs = useMemo(() => extractList(jobsResp, ["jobs"]), [jobsResp]);
  const totalItems = jobsResp?.meta?.total ?? jobsResp?.total ?? jobs.length;
  const stats = statsResp?.data || statsResp || {};

  const reprintMut = useReprintPrintJobMutation();
  const deleteMut = useDeletePrintJobMutation();

  const handleInstantReprint = async (job) => {
    try {
      const resp = await reprintMut.mutateAsync(job.id);
      const cloned = resp?.data || resp || job;
      const items = (cloned.items || job.items || []).map((it, idx) => ({
        uid: `reprint-${job.id}-${idx}`,
        variantId: it.variant_id,
        productId: it.product_id,
        productName: it.product_name_snapshot,
        variantName: it.variant_name_snapshot,
        sku: it.sku_snapshot,
        barcode: it.barcode_snapshot,
        barcodeType: it.barcode_type_snapshot,
        qty: it.quantity,
        priceGroup: it.price_group || job.price_group || "RETAIL",
        retailPrice: it.unit_price_snapshot,
        mrp: it.mrp_snapshot,
        wholesalePrice: it.wholesale_price_snapshot,
        minSellingPrice: it.min_selling_price_snapshot,
        packingDate: it.packing_date || "",
        imageUrl: it.image_url_snapshot || null,
      }));
      const mergedConfig = {
        ...DEFAULT_LABEL_CONFIG,
        ...(job.config_snapshot || {}),
        presetId: job.preset_id || job.config_snapshot?.presetId || "roll_50x25",
        printTarget: job.print_target || job.config_snapshot?.printTarget || "sheet",
      };
      printBarcodeLabelsSheet({
        items,
        config: mergedConfig,
        businessName: job.business_name_snapshot || resolveLabelBusinessName(companyDoc),
        businessLogoUrl: companyDoc?.logoUrl || companyDoc?.logo_url || THERMAL_RECEIPT_LOGO,
      });
      toast.success(`Reprinted batch ${job.job_number} (${cloned.job_number})`);
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Reprint failed"));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Barcode Print History"
        subtitle="Audit every garment label batch, printed SKU quantities, paper formats, operators, and trigger 1-click reprints."
        breadcrumbs={[
          { label: "Dashboard", href: ROUTES.DASHBOARD },
          { label: "Barcode & Labels", href: ROUTES.BARCODE_GENERATOR },
          { label: "Print History" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Printer}
              onClick={() => navigate(ROUTES.BARCODE_PRINT)}
            >
              New Print Batch
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-base-100 border border-base-300 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">Total Batches</p>
            <p className="text-2xl font-black text-base-content mt-0.5 tabular-nums">{stats.total_jobs ?? 0}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-base-100 border border-base-300 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">Total Labels Printed</p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
              {Number(stats.total_labels_printed || 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <Tag className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-base-100 border border-base-300 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">Today&apos;s Labels</p>
            <p className="text-2xl font-black text-base-content mt-0.5 tabular-nums">
              {Number(stats.today_labels || 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-base-100 border border-base-300 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">A4 vs Thermal Roll</p>
            <p className="text-sm font-black text-base-content mt-1 tabular-nums">
              {stats.sheet_jobs ?? 0} Sheet · {stats.roll_jobs ?? 0} Roll
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-base-100 border border-base-300 p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search job #, product, SKU, barcode..."
            className="input input-sm input-bordered w-full pl-9 rounded-xl"
          />
        </div>
        {canSelectCompany && companyOptions.length > 0 && (
          <MasterFilterDropdown
            label="Company"
            icon={Building}
            value={activeCompanyId}
            minWidth="min-w-[180px]"
            options={companyOptions}
            onChange={(val) => {
              setCompanyId(val);
              setPage(1);
            }}
          />
        )}
        <MasterFilterDropdown
          label="All Paper Modes"
          icon={Layers}
          value={targetFilter}
          minWidth="min-w-[160px]"
          options={[
            { value: "", label: "All Paper Modes" },
            { value: "sheet", label: "A4 Sheet Packing", dotColor: "bg-indigo-500" },
            { value: "roll", label: "Thermal Roll (1/feed)", dotColor: "bg-emerald-500" },
          ]}
          onChange={(val) => {
            setTargetFilter(val);
            setPage(1);
          }}
        />
        <MasterFilterDropdown
          label="All Status"
          icon={CheckCircle2}
          value={statusFilter}
          minWidth="min-w-[150px]"
          options={[
            { value: "", label: "All Status" },
            { value: "submitted", label: "Submitted (Spooler)", dotColor: "bg-teal-500" },
            { value: "completed", label: "Completed", dotColor: "bg-emerald-500" },
            { value: "printing", label: "Printing", dotColor: "bg-indigo-500" },
            { value: "partially_completed", label: "Partially Completed", dotColor: "bg-amber-500" },
            { value: "failed", label: "Failed", dotColor: "bg-rose-500" },
            { value: "cancelled", label: "Cancelled", dotColor: "bg-slate-400" },
            { value: "reprinted", label: "Reprinted", dotColor: "bg-indigo-400" },
            { value: "queued", label: "Queued", dotColor: "bg-amber-400" },
          ]}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
        />
        <DatePicker value={fromDate} onChange={(val) => { setFromDate(val); setPage(1); }} placeholder="From Date" size="sm" />
        <DatePicker value={toDate} onChange={(val) => { setToDate(val); setPage(1); }} placeholder="To Date" size="sm" />
      </div>

      {/* Jobs Table */}
      <div className="rounded-3xl bg-base-100 border border-base-300 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-base-200/70 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
              <tr>
                <th className="py-3.5 px-4">Print Batch #</th>
                <th className="py-3.5 px-4">Date &amp; Operator</th>
                <th className="py-3.5 px-4">Template &amp; Paper Size</th>
                <th className="py-3.5 px-4">Items &amp; Barcodes</th>
                <th className="py-3.5 px-4 text-right">Labels</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-base-content/50">
                    Loading print history...
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-base-content/50 space-y-2">
                    <History className="w-8 h-8 mx-auto opacity-35" />
                    <p className="font-bold text-base-content/70">No barcode print runs recorded yet</p>
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-base-200/35">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-black text-primary">{job.job_number}</span>
                      {job.reprint_count > 0 && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-base-200 font-bold text-base-content/70">
                          {job.reprint_count}x reprinted
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-base-content">
                        {new Date(job.printed_at).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                      <div className="text-[11px] text-base-content/55">{job.printed_by_name}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-base-content">{job.template_name}</div>
                      <div className="text-[11px] text-base-content/60">
                        {job.paper_size_label} · {job.print_target === "roll" ? "Thermal Roll" : "A4 Sheet"}
                      </div>
                      {job.printer_name && (
                        <div className="text-[10px] font-mono text-primary mt-0.5 truncate max-w-[230px]">
                          {job.printer_name} ({job.command_language || job.print_channel || "direct"})
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-base-content">
                        {job.total_products} SKU{job.total_products === 1 ? "" : "s"}
                      </div>
                      {job.items?.[0] && (
                        <div className="text-[11px] text-base-content/55 truncate max-w-[230px]">
                          {job.items[0].product_name_snapshot}
                          {job.items.length > 1 ? ` +${job.items.length - 1} more` : ""}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      <span className="font-black text-sm text-base-content">{job.total_labels}</span>
                      <span className="block text-[10px] text-base-content/55">
                        {job.print_channel === "direct" && job.submitted_labels != null
                          ? `${job.submitted_labels} sent${
                              job.failed_labels > 0 ? ` · ${job.failed_labels} err` : ""
                            }`
                          : `${job.total_sheets} page${job.total_sheets === 1 ? "" : "s"}`}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          STATUS_BADGE[job.status] || STATUS_BADGE.completed
                        }`}
                      >
                        {String(job.status || "").replace("_", " ")}
                      </span>
                      {job.error_message && (
                        <div
                          className="tooltip tooltip-top tooltip-error block text-left"
                          data-tip={job.error_message}
                        >
                          <div className="text-[10px] text-rose-600 mt-1 max-w-[180px] truncate">
                            {job.error_message}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="Inspect Batch Items">
                          <button
                            type="button"
                            onClick={() => setInspectModal({ isOpen: true, job })}
                            aria-label="Inspect Batch Items"
                            className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/70 hover:text-base-content cursor-pointer transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-primary" data-tip="Instant Reprint Batch">
                          <button
                            type="button"
                            onClick={() => handleInstantReprint(job)}
                            aria-label="Instant Reprint Batch"
                            className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-primary" data-tip="Edit & Reprint in Print Studio">
                          <button
                            type="button"
                            onClick={() => navigate(`${ROUTES.BARCODE_PRINT}?reprint_job_id=${job.id}`)}
                            aria-label="Edit and Reprint in Print Studio"
                            className="p-1.5 rounded-lg hover:bg-primary/10 text-primary cursor-pointer transition-colors"
                          >
                            <ArrowUpRight className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Print Log">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteMut.mutateAsync(job.id);
                              toast.success("Print history entry deleted");
                            }}
                            aria-label="Delete Print Log"
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/55 hover:text-rose-600 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-base-200">
          <Pagination
            currentPage={page}
            totalPages={Math.max(1, Math.ceil(totalItems / 15))}
            totalItems={totalItems}
            itemsPerPage={15}
            onPageChange={setPage}
          />
        </div>
      </div>

      {/* Inspect Batch Modal */}
      {isInspectRendered && inspectJob && (
        <div
          className={backdropClasses}
          onClick={handleCloseInspect}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-3xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[88vh] ${cardClasses}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-base-content">
                  Print Batch {inspectJob.job_number}
                </h3>
                <p className="text-xs text-base-content/60">
                  {inspectJob.template_name} · {inspectJob.total_labels} labels · {inspectJob.printed_by_name}
                </p>
              </div>
              <div className="tooltip tooltip-left" data-tip="Close">
                <button
                  type="button"
                  onClick={handleCloseInspect}
                  aria-label="Close"
                  className="p-1.5 rounded-xl hover:bg-base-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {inspectJob.printer_name && (
                <div className="p-3 rounded-xl bg-base-200/50 border border-base-300 text-xs flex flex-wrap gap-4">
                  <span>
                    <span className="text-base-content/55">Printer:</span>{" "}
                    <strong>{inspectJob.printer_name}</strong> ({inspectJob.printer_connection_type || "OS"})
                  </span>
                  <span>
                    <span className="text-base-content/55">Channel:</span>{" "}
                    <strong className="font-mono uppercase">{inspectJob.print_channel || "browser"}</strong>
                  </span>
                  <span>
                    <span className="text-base-content/55">Submitted:</span>{" "}
                    <strong>{inspectJob.submitted_labels ?? 0}/{inspectJob.total_labels}</strong>
                  </span>
                  {inspectJob.external_job_id && (
                    <span>
                      <span className="text-base-content/55">Spool ID:</span>{" "}
                      <strong className="font-mono">{inspectJob.external_job_id}</strong>
                    </span>
                  )}
                </div>
              )}
              {inspectJob.error_message && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-700 dark:text-rose-300 font-semibold">
                  <span className="font-bold">Error:</span> {inspectJob.error_message}
                </div>
              )}
              {inspectJob.notes && (
                <div className="p-3 rounded-xl bg-base-200/60 text-xs text-base-content/75">
                  <span className="font-bold">Notes:</span> {inspectJob.notes}
                </div>
              )}
              <table className="w-full text-left text-xs border border-base-300 rounded-xl overflow-hidden">
                <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase text-base-content/60">
                  <tr>
                    <th className="py-2.5 px-3">Product / Variant</th>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3">Barcode</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {(inspectJob.items || []).map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-base-content">{item.product_name_snapshot}</div>
                        <div className="text-[11px] text-base-content/55">{item.variant_name_snapshot || "—"}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold">{item.sku_snapshot || "—"}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-primary">{item.barcode_snapshot || "—"}</td>
                      <td className="py-2.5 px-3 text-right font-black tabular-nums">{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-4 border-t border-base-200 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const id = inspectJob.id;
                  handleCloseInspect();
                  navigate(`${ROUTES.BARCODE_PRINT}?reprint_job_id=${id}`);
                }}
              >
                Open in Print Studio
              </Button>
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                icon={RotateCcw}
                loading={reprintMut.isPending}
                onClick={() => handleInstantReprint(inspectJob)}
              >
                Instant Reprint All Labels
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
