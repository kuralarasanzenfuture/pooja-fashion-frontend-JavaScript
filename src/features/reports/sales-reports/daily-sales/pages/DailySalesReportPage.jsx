import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Download, Printer, RefreshCw } from "lucide-react";
import { selectCurrentUser } from "../../../../../redux/selectors/authSelectors.js";
import PageHeader from "../../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { toast } from "../../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../../constants/routes.js";
import { useCompanies } from "../../../../company/hooks/useCompanies.js";
import { useBranchesByCompany } from "../../../../purchases/hooks/usePurchaseLookups.js";
import { REPORTS_BY_CATEGORY } from "../../../reportCatalog.js";
import ReportFilterBar from "../../../shared/components/ReportFilterBar.jsx";
import {
  buildCompanyFilterOptions,
  extractEntity,
  extractList,
  extractMeta,
  extractPosError,
} from "../../../shared/utils/reportFormatters.js";
import {
  exportDailySalesRegisterCsv,
  useDailySalesReport,
} from "../services/dailySalesService.js";
import DailySalesKpiStrip from "../components/DailySalesKpiStrip.jsx";
import DailySalesTimeChart from "../components/DailySalesTimeChart.jsx";
import DailySalesRegisterTable from "../components/DailySalesRegisterTable.jsx";
import DailySalesIntradayActivity from "../components/DailySalesIntradayActivity.jsx";

const DAILY_REPORT_FILTER_META = {
  id: "daily",
  categoryId: "sales",
  supportsDateRange: true,
  supportsBranch: true,
  supportsPagination: true,
  extraFilters: [],
};

/**
 * Dedicated Daily Sales Report (/reports/sales/daily) with time-based telemetry
 * (1H, 1D hourly 12AM-11PM, 1W, 1M, 1Y, All), day-by-day inspection & counter bill log.
 */
export default function DailySalesReportPage() {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [focusDate, setFocusDate] = useState("");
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
    enabled: Boolean(branchCompanyId),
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

  const handleChangeFilter = (key, val) => {
    setPage(1);
    if (key === "dateRange") {
      setFocusDate("");
      setFilters((p) => ({ ...p, fromDate: val.fromDate || "", toDate: val.toDate || "" }));
      return;
    }
    if (key === "companyFilter") {
      setFocusDate("");
      setFilters((p) => ({ ...p, companyFilter: val, branchFilter: "" }));
      return;
    }
    if (key === "branchFilter") setFocusDate("");
    setFilters((p) => ({ ...p, [key]: val }));
  };

  const handleResetFilters = () => {
    setPage(1);
    setFocusDate("");
    setFilters((p) => ({
      ...p,
      companyFilter: "",
      branchFilter: "",
      fromDate: "",
      toDate: "",
      search: "",
    }));
  };

  const queryParams = useMemo(
    () => ({
      timezone: "Asia/Kolkata",
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(filters.branchFilter ? { branch_id: Number(filters.branchFilter) } : {}),
      ...(filters.fromDate ? { from_date: filters.fromDate } : {}),
      ...(filters.toDate ? { to_date: filters.toDate } : {}),
      ...(focusDate ? { focus_date: focusDate } : {}),
      page,
      limit,
    }),
    [activeCompanyScope, filters.branchFilter, filters.fromDate, filters.toDate, focusDate, page, limit]
  );

  const { data: resp, isFetching, isError, error, refetch } = useDailySalesReport(queryParams);

  const payload = useMemo(() => extractEntity(resp) || {}, [resp]);
  const summary = useMemo(() => payload?.summary || {}, [payload]);
  const rows = useMemo(() => (Array.isArray(payload?.items) ? payload.items : []), [payload]);
  const hourlySeries = useMemo(
    () => (Array.isArray(payload?.hourly_series) ? payload.hourly_series : []),
    [payload]
  );
  const intradayEvents = useMemo(
    () => (Array.isArray(payload?.intraday_events) ? payload.intraday_events : []),
    [payload]
  );
  const dailySeries = useMemo(
    () => (Array.isArray(payload?.daily_series) ? payload.daily_series : rows),
    [payload, rows]
  );
  const monthlySeries = useMemo(
    () => (Array.isArray(payload?.monthly_series) ? payload.monthly_series : []),
    [payload]
  );
  const meta = useMemo(() => extractMeta(payload, page, limit, rows.length), [payload, page, limit, rows.length]);

  const inspectedDate = focusDate || summary?.target_date || rows[0]?.date || "";
  const siblingReports = REPORTS_BY_CATEGORY.sales || [];
  const hasFilters = Boolean(filters.companyFilter || filters.branchFilter || filters.fromDate || filters.toDate);

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Reports Hub", href: ROUTES.REPORTS },
          { label: "Sales Reports", href: "/reports/sales/daily" },
          { label: "Daily Sales Register" },
        ]}
        title="Daily Sales Register"
        subtitle="Time-based billing velocity, hourly intraday breakdown, POS & GST invoices & returns"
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
                exportDailySalesRegisterCsv(rows);
                toast.success(`Exported ${rows.length} daily records to CSV`);
              }}
            >
              Export CSV
            </Button>
          </div>
        }
      />

      {/* Horizontal Sibling Sales Report Pills */}
      {siblingReports.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 print:hidden">
          {siblingReports.map((rep) => {
            const isRepActive = rep.id === "daily";
            return (
              <button
                key={rep.id}
                type="button"
                onClick={() => navigate(`/reports/sales/${rep.id}`)}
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
        reportDef={DAILY_REPORT_FILTER_META}
        canSelectCompany={canSelectCompany}
        branchCompanyId={branchCompanyId}
        companyOptions={companyOptions}
        branchOptions={branchOptions}
        filters={filters}
        onChangeFilter={handleChangeFilter}
        onReset={handleResetFilters}
        hasFilters={hasFilters}
      />

      {isError && (
        <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {extractPosError(error, "Unable to load daily sales report.")}
          </span>
          <Button type="button" size="xs" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      <DailySalesKpiStrip summary={summary} />

      <DailySalesTimeChart
        hourlySeries={hourlySeries}
        intradayEvents={intradayEvents}
        dailySeries={dailySeries}
        monthlySeries={monthlySeries}
        targetDate={inspectedDate}
        targetYear={summary?.target_year || filters.year}
        fromDate={filters.fromDate}
        toDate={filters.toDate}
        isFetching={isFetching}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <DailySalesRegisterTable
            rows={rows}
            meta={meta}
            selectedDate={inspectedDate}
            onSelectDate={(iso) => setFocusDate(iso)}
            onChangePage={setPage}
            onChangeLimit={(nextLimit) => {
              setPage(1);
              setLimit(nextLimit);
            }}
            isFetching={isFetching}
          />
        </div>
        <div className="xl:col-span-4">
          <DailySalesIntradayActivity events={intradayEvents} targetDate={inspectedDate} />
        </div>
      </div>
    </div>
  );
}
