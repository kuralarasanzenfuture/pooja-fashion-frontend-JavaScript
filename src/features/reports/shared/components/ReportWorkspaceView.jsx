import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Download,
  Printer,
  RefreshCw,
  BarChart3,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useBranchesByCompany } from "../../../purchases/hooks/usePurchaseLookups.js";
import { useAllCustomers } from "../../../customers/hooks/useCustomers.js";
import { useAllSuppliers } from "../../../suppliers/hooks/useSuppliers.js";
import { useReportData } from "../hooks/useReports.js";
import {
  buildCompanyFilterOptions,
  exportReportCsv,
  extractEntity,
  extractList,
  extractMeta,
  extractPosError,
} from "../utils/reportFormatters.js";
import ReportFilterBar from "./ReportFilterBar.jsx";
import ReportSummaryStrip from "./ReportSummaryStrip.jsx";
import ReportBarVisualizer from "./ReportBarVisualizer.jsx";
import ReportCellRenderer from "./ReportCellRenderer.jsx";
import { ROUTES } from "../../../../constants/routes.js";

/**
 * Full-width report workspace canvas with horizontal sibling-report pills,
 * adaptive filters, plain-English summary insights, domain visual panels, and paginated table.
 */
export default function ReportWorkspaceView({
  reportDef,
  categories = [],
  reportsByCategory = {},
  renderSecondaryPanel,
}) {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [filters, setFilters] = useState({
    companyFilter: "",
    branchFilter: "",
    fromDate: "",
    toDate: "",
    search: "",
    year: new Date().getFullYear(),
    threshold: 10,
    deadDays: 90,
    days: 30,
    slowThreshold: 5,
    groupBy: "product",
    movementType: "",
    supplyType: "all",
    purchaseReturnStatus: "",
    settlementType: "",
    includeZero: false,
    includeZeroSales: true,
    selectedCustomerId: "",
    selectedSupplierId: "",
  });

  const extraFilters = reportDef.extraFilters;
  const extraSet = useMemo(() => new Set(extraFilters || []), [extraFilters]);

  const activeCompanyScope = canSelectCompany
    ? filters.companyFilter
      ? Number(filters.companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companyOptions = useMemo(() => buildCompanyFilterOptions(companiesResp), [companiesResp]);

  const branchCompanyId = activeCompanyScope || userCompanyId || "";
  const { data: branchResp } = useBranchesByCompany(branchCompanyId, {
    enabled: Boolean(branchCompanyId) && Boolean(reportDef?.supportsBranch),
  });
  const branchOptions = useMemo(
    () => [
      { value: "", label: "All Branches" },
      ...extractList(branchResp, ["branches"]).map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branchName || b.name || `Branch #${b.id}`,
      })),
    ],
    [branchResp]
  );

  const { data: customersResp } = useAllCustomers(
    { ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}) },
    { enabled: extraSet.has("customerSelect") }
  );
  const customerOptions = useMemo(
    () => [
      { value: "", label: "All Customers (Directory)" },
      ...extractList(customersResp, ["customers"]).map((c) => ({
        value: String(c.id),
        label: `${c.display_name || c.name} (${c.customer_code || `#${c.id}`})`,
      })),
    ],
    [customersResp]
  );

  const { data: suppliersResp } = useAllSuppliers(
    { ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}) },
    { enabled: extraSet.has("supplierSelect") }
  );
  const supplierOptions = useMemo(
    () => [
      { value: "", label: "All Suppliers (Directory)" },
      ...extractList(suppliersResp, ["suppliers"]).map((s) => ({
        value: String(s.id),
        label: `${s.supplier_name || s.name} (${s.supplier_code || `#${s.id}`})`,
      })),
    ],
    [suppliersResp]
  );

  const handleChangeFilter = (key, val) => {
    setPage(1);
    if (key === "dateRange") {
      setFilters((p) => ({ ...p, fromDate: val.fromDate || "", toDate: val.toDate || "" }));
      return;
    }
    if (key === "companyFilter") {
      setFilters((p) => ({ ...p, companyFilter: val, branchFilter: "" }));
      return;
    }
    setFilters((p) => ({ ...p, [key]: val }));
  };

  const handleResetFilters = () => {
    setPage(1);
    setFilters((p) => ({
      ...p,
      companyFilter: "",
      branchFilter: "",
      fromDate: "",
      toDate: "",
      search: "",
      movementType: "",
      supplyType: "all",
      purchaseReturnStatus: "",
      settlementType: "",
      selectedCustomerId: "",
      selectedSupplierId: "",
    }));
  };

  const queryParams = useMemo(() => {
    const p = {
      timezone: "Asia/Kolkata",
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(reportDef.supportsBranch && filters.branchFilter
        ? { branch_id: Number(filters.branchFilter) }
        : {}),
      ...(reportDef.supportsDateRange && filters.fromDate ? { from_date: filters.fromDate } : {}),
      ...(reportDef.supportsDateRange && filters.toDate ? { to_date: filters.toDate } : {}),
      ...(reportDef.supportsSearch && filters.search.trim()
        ? { search: filters.search.trim() }
        : {}),
      ...(reportDef.supportsPagination ? { page, limit } : {}),
    };
    if (extraSet.has("year")) p.year = filters.year;
    if (extraSet.has("threshold")) p.threshold = filters.threshold;
    if (extraSet.has("deadDays")) p.dead_days = filters.deadDays;
    if (extraSet.has("days")) p.days = filters.days;
    if (extraSet.has("slowThreshold")) p.slow_threshold = filters.slowThreshold;
    if (extraSet.has("includeZeroSales"))
      p.include_zero_sales = filters.includeZeroSales ? "true" : "false";
    if (extraSet.has("includeZero")) p.include_zero = filters.includeZero ? "true" : "false";
    if (extraSet.has("groupBy")) p.group_by = filters.groupBy;
    if (extraSet.has("movementType") && filters.movementType)
      p.movement_type = filters.movementType;
    if (extraSet.has("supplyType")) p.supply_type = filters.supplyType;
    if (extraSet.has("purchaseReturnStatus") && filters.purchaseReturnStatus)
      p.status = filters.purchaseReturnStatus;
    if (extraSet.has("settlementType") && filters.settlementType)
      p.settlement_type = filters.settlementType;
    if (extraSet.has("customerSelect") && filters.selectedCustomerId)
      p.customer_id = Number(filters.selectedCustomerId);
    if (extraSet.has("supplierSelect") && filters.selectedSupplierId)
      p.supplier_id = Number(filters.selectedSupplierId);
    return p;
  }, [activeCompanyScope, reportDef, filters, page, limit, extraSet]);

  const {
    data: reportResp,
    isFetching,
    isError,
    error,
    refetch,
  } = useReportData(reportDef.endpoint, queryParams);

  const payload = useMemo(() => extractEntity(reportResp) || {}, [reportResp]);
  const summary = useMemo(() => payload?.summary || {}, [payload]);
  const rows = useMemo(() => {
    const key = reportDef.itemsKey || "items";
    return Array.isArray(payload?.[key]) ? payload[key] : [];
  }, [payload, reportDef.itemsKey]);
  const meta = useMemo(
    () => extractMeta(payload, page, limit, rows.length),
    [payload, page, limit, rows.length]
  );

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.id === reportDef.categoryId) || categories[0],
    [categories, reportDef.categoryId]
  );
  const siblingReports = useMemo(
    () => reportsByCategory[reportDef.categoryId] || [],
    [reportsByCategory, reportDef.categoryId]
  );

  const summaryCards = useMemo(
    () =>
      typeof reportDef.buildSummaryCards === "function"
        ? reportDef.buildSummaryCards(summary)
        : [],
    [reportDef, summary]
  );

  const insightText = useMemo(
    () =>
      typeof reportDef.buildInsight === "function" ? reportDef.buildInsight(summary, payload) : "",
    [reportDef, summary, payload]
  );

  const columns = useMemo(
    () =>
      typeof reportDef.getColumns === "function"
        ? reportDef.getColumns(payload)
        : reportDef.columns || [],
    [reportDef, payload]
  );

  const chartRows = useMemo(() => {
    if (!reportDef.chart) return [];
    const list = payload?.[reportDef.chart.listKey || "items"];
    return Array.isArray(list) ? list : [];
  }, [reportDef.chart, payload]);

  const hasFilters = Boolean(
    filters.companyFilter ||
      filters.branchFilter ||
      filters.fromDate ||
      filters.toDate ||
      filters.search ||
      filters.movementType ||
      filters.purchaseReturnStatus ||
      filters.settlementType ||
      filters.selectedCustomerId ||
      filters.selectedSupplierId ||
      (extraSet.has("supplyType") && filters.supplyType !== "all")
  );

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Reports Hub", href: ROUTES.REPORTS },
          {
            label: activeCategoryObj?.title || "Reports",
            href: `/reports/${reportDef.categoryId}/${siblingReports[0]?.id || reportDef.id}`,
          },
          { label: reportDef.title },
        ]}
        title={reportDef.title}
        subtitle={reportDef.subtitle}
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2 print:hidden">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            />
            <Button variant="outline" size="sm" icon={Printer} onClick={() => window.print()}>
              Print
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Download}
              disabled={rows.length === 0}
              onClick={() => {
                exportReportCsv({
                  filename: `${reportDef.categoryId}-${reportDef.id}`,
                  columns,
                  rows,
                });
                toast.success(`Exported ${rows.length} rows to CSV`);
              }}
            >
              Export CSV
            </Button>
          </div>
        }
      />

      {/* Compact In-Page Sub-Report Quick Pills */}
      {siblingReports.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 print:hidden">
          {siblingReports.map((rep) => {
            const isRepActive = rep.id === reportDef.id;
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
        reportDef={reportDef}
        canSelectCompany={canSelectCompany}
        branchCompanyId={branchCompanyId}
        companyOptions={companyOptions}
        branchOptions={branchOptions}
        customerOptions={customerOptions}
        supplierOptions={supplierOptions}
        filters={filters}
        onChangeFilter={handleChangeFilter}
        onReset={handleResetFilters}
        hasFilters={hasFilters}
      />

      {isError && (
        <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {extractPosError(error, "Unable to fetch report data from server.")}
          </span>
          <Button type="button" size="xs" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      <ReportSummaryStrip cards={summaryCards} insight={insightText} />

      {typeof renderSecondaryPanel === "function" && renderSecondaryPanel(reportDef, payload)}

      {reportDef.chart &&
        (chartRows.length > 0 || (reportResp && reportDef.chart.kind !== "categorical")) && (
          <ReportBarVisualizer
            title={reportDef.chart.title}
            kind={reportDef.chart.kind || "categorical"}
            metricLabel={reportDef.chart.metricLabel}
            rows={chartRows}
            labelKey={reportDef.chart.labelKey}
            valueKey={reportDef.chart.valueKey}
            year={filters.year}
            fromDate={filters.fromDate}
            toDate={filters.toDate}
            extraFilters={reportDef.extraFilters}
            onChangeYear={
              extraSet.has("year") ? (nextYear) => handleChangeFilter("year", nextYear) : undefined
            }
          />
        )}

      {/* Main Data Table */}
      <div className="rounded-3xl border border-base-300/90 bg-base-100 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-base-200 flex items-center justify-between gap-2 bg-base-200/35">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
            <span>Report Records ({rows.length})</span>
            {isFetching && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="p-12 text-center">
            <BarChart3 className="w-10 h-10 text-base-content/25 mx-auto mb-2" />
            <p className="text-sm font-bold text-base-content">No records for this selection</p>
            <p className="text-xs text-base-content/55 mt-1 max-w-md mx-auto">
              Try widening your date range or resetting active filters to inspect more records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/45 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-4 py-3 whitespace-nowrap ${
                        col.align === "right" ? "text-right" : "text-left"
                      }`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200/80">
                {rows.map((row, rIdx) => (
                  <tr
                    key={row.id || row.product_id || row.customer_id || row.supplier_id || rIdx}
                    className="hover:bg-base-200/30 transition-colors"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 ${
                          col.align === "right" ? "text-right" : "text-left"
                        }`}
                      >
                        <ReportCellRenderer value={row?.[col.key]} col={col} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {reportDef.supportsPagination && (
        <Pagination
          page={meta.page}
          limit={meta.limit}
          total={meta.total}
          totalPages={meta.totalPages}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}
