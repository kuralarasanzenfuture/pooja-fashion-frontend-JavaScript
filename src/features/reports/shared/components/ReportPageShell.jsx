import { useNavigate } from "react-router-dom";
import { AlertCircle, Download, Printer, RefreshCw } from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { REPORT_CATEGORIES, REPORTS_BY_CATEGORY } from "../../reportCatalog.js";
import ReportFilterBar from "./ReportFilterBar.jsx";
import { exportReportCsv, extractPosError } from "../utils/reportFormatters.js";

/**
 * Consistent application shell for every standalone report page:
 * Breadcrumbs, Refresh/Print/Export actions, horizontal category tabs, adaptive filter bar & error guard.
 */
export default function ReportPageShell({
  categoryId,
  reportId,
  title,
  subtitle,
  csvFilename,
  exportColumns = [],
  exportRows = [],
  filterMeta,
  workspace,
  children,
}) {
  const navigate = useNavigate();
  const activeCategoryObj =
    REPORT_CATEGORIES.find((c) => c.id === categoryId) || REPORT_CATEGORIES[0];
  const siblingReports = REPORTS_BY_CATEGORY[categoryId] || [];

  const rowsToExport = exportRows.length ? exportRows : workspace.rows;

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Reports Hub", href: ROUTES.REPORTS },
          {
            label: activeCategoryObj?.title || "Reports",
            href: `/reports/${categoryId}/${siblingReports[0]?.id || reportId}`,
          },
          { label: title },
        ]}
        title={title}
        subtitle={subtitle}
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2 print:hidden">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={workspace.isFetching}
              onClick={() => workspace.refetch()}
            />
            <Button variant="outline" size="sm" icon={Printer} onClick={() => window.print()}>
              Print
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Download}
              disabled={rowsToExport.length === 0 || exportColumns.length === 0}
              onClick={() => {
                exportReportCsv({
                  filename: csvFilename || `${categoryId}-${reportId}`,
                  columns: exportColumns,
                  rows: rowsToExport,
                });
                toast.success(`Exported ${rowsToExport.length} rows to CSV`);
              }}
            >
              Export CSV
            </Button>
          </div>
        }
      />

      {siblingReports.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 print:hidden">
          {siblingReports.map((rep) => {
            const isRepActive = rep.id === reportId;
            return (
              <button
                key={rep.id}
                type="button"
                onClick={() => navigate(`/reports/${rep.categoryId}/${rep.id}`)}
                className={`px-3.5 py-1.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                  isRepActive
                    ? "bg-primary text-primary-content border-primary shadow-xs"
                    : "bg-base-100 border-base-300 text-base-content/75 hover:border-primary/45 hover:text-primary"
                }`}
              >
                {rep.shortTitle || rep.title}
              </button>
            );
          })}
        </div>
      )}

      <ReportFilterBar
        reportDef={filterMeta}
        canSelectCompany={workspace.canSelectCompany}
        branchCompanyId={workspace.branchCompanyId}
        companyOptions={workspace.companyOptions}
        branchOptions={workspace.branchOptions}
        customerOptions={workspace.customerOptions}
        supplierOptions={workspace.supplierOptions}
        filters={workspace.filters}
        onChangeFilter={workspace.handleChangeFilter}
        onReset={workspace.handleResetFilters}
        hasFilters={workspace.hasFilters}
      />

      {workspace.isError && (
        <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {extractPosError(workspace.error, "Unable to fetch report data from server.")}
          </span>
          <Button type="button" size="xs" variant="outline" onClick={() => workspace.refetch()}>
            Retry
          </Button>
        </div>
      )}

      {children}
    </div>
  );
}
