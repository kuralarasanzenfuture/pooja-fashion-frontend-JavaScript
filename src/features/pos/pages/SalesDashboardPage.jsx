import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  Receipt,
  Plus,
  RefreshCw,
  Building,
  GitBranch,
  PauseCircle,
  Wallet,
  RotateCcw,
  Repeat,
  Monitor,
  CreditCard,
  X,
} from "lucide-react";
import { selectCurrentUser } from "../../../redux/selectors/authSelectors.js";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs } from "../../../common/components/tabs/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import { useDashboardOverview } from "../../dashboard/hooks/useDashboard.js";
import { usePosRegisterStats } from "../hooks/usePosRegisters.js";
import { useOpenPosSessions } from "../hooks/usePosSessions.js";
import { useSaleStats } from "../hooks/useSales.js";
import {
  useSalesByProductReport,
  useSalesByCategoryReport,
  useSalesByBrandReport,
  useSalesByEmployeeReport,
  useSalesByPaymentMethodReport,
} from "../hooks/useSalesAnalytics.js";
import { usePosPrimaryImages } from "../hooks/usePosPrimaryImages.js";
import SalesKpiBentoRow from "../components/dashboard/SalesKpiBentoRow.jsx";
import SalesAnalyticsChartCard from "../components/dashboard/SalesAnalyticsChartCard.jsx";
import SalesGoalGaugeCard from "../components/dashboard/SalesGoalGaugeCard.jsx";
import TopPerformersCard from "../components/dashboard/TopPerformersCard.jsx";
import BillStatusPipelineCard from "../components/dashboard/BillStatusPipelineCard.jsx";
import StaffAndShiftsCard from "../components/dashboard/StaffAndShiftsCard.jsx";
import SalesOperationsLedger from "../components/dashboard/SalesOperationsLedger.jsx";
import { buildCompanyFilterOptions, extractEntity, extractList } from "../utils/posHelper.js";
import { ROUTES } from "../../../constants/routes.js";

const toLocalIsoDate = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export default function SalesDashboardPage() {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [companyFilter, setCompanyFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [comparisonYear, setComparisonYear] = useState(() => new Date().getFullYear());
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState("");

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { resolvePrimaryImage } = usePosPrimaryImages(activeCompanyScope || "");

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companyOptions = useMemo(() => buildCompanyFilterOptions(companiesResp), [companiesResp]);

  const branchLookupCompanyId = activeCompanyScope || userCompanyId || "";
  const { data: branchResp } = useBranchesByCompany(branchLookupCompanyId, {
    enabled: Boolean(branchLookupCompanyId),
  });
  const branchOptions = useMemo(
    () => [
      { value: "", label: "All Branches" },
      ...extractList(branchResp, ["branches"]).map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branchName || b.name || `Branch #${b.id}`,
        badge: b.branch_code || b.branchCode || undefined,
      })),
    ],
    [branchResp]
  );

  const overviewParams = useMemo(
    () => ({
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
      days: 30,
      year: comparisonYear,
      timezone: "Asia/Kolkata",
    }),
    [activeCompanyScope, branchFilter, fromDate, toDate, comparisonYear]
  );

  const reportParams = useMemo(
    () => ({
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
      timezone: "Asia/Kolkata",
    }),
    [activeCompanyScope, branchFilter, fromDate, toDate]
  );

  const {
    data: overviewResp,
    isFetching: overviewBusy,
    refetch: refetchOverview,
  } = useDashboardOverview(overviewParams);

  const {
    data: statsResp,
    isFetching: statsBusy,
    refetch: refetchStats,
  } = useSaleStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });

  const { data: regStatsResp, refetch: refetchRegStats } = usePosRegisterStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });

  const { data: openSessionsResp, refetch: refetchSessions } = useOpenPosSessions({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });

  const {
    data: prodRepResp,
    isFetching: prodBusy,
    refetch: refetchProdRep,
  } = useSalesByProductReport({ ...reportParams, limit: 8 });
  const { data: catRepResp, refetch: refetchCatRep } = useSalesByCategoryReport(reportParams);
  const { data: brandRepResp, refetch: refetchBrandRep } = useSalesByBrandReport(reportParams);
  const {
    data: empRepResp,
    isFetching: empBusy,
    refetch: refetchEmpRep,
  } = useSalesByEmployeeReport(reportParams);
  const { data: payRepResp, refetch: refetchPayRep } =
    useSalesByPaymentMethodReport(reportParams);

  const overview = useMemo(() => extractEntity(overviewResp) || {}, [overviewResp]);
  const kpis = useMemo(() => overview?.kpis || {}, [overview]);
  const charts = useMemo(() => overview?.charts || {}, [overview]);
  const stats = useMemo(() => extractEntity(statsResp) || {}, [statsResp]);
  const regStats = useMemo(() => extractEntity(regStatsResp) || {}, [regStatsResp]);
  const openSessions = useMemo(
    () => extractList(openSessionsResp, ["sessions"]),
    [openSessionsResp]
  );

  const prodReport = useMemo(() => extractEntity(prodRepResp) || {}, [prodRepResp]);
  const catReport = useMemo(() => extractEntity(catRepResp) || {}, [catRepResp]);
  const brandReport = useMemo(() => extractEntity(brandRepResp) || {}, [brandRepResp]);
  const empReport = useMemo(() => extractEntity(empRepResp) || {}, [empRepResp]);
  const payReport = useMemo(() => extractEntity(payRepResp) || {}, [payRepResp]);

  const applyQuickRange = (preset) => {
    const today = new Date();
    const todayStr = toLocalIsoDate(today);
    if (preset === "today") {
      setFromDate(todayStr);
      setToDate(todayStr);
    } else if (preset === "7d") {
      const s = new Date(today);
      s.setDate(today.getDate() - 6);
      setFromDate(toLocalIsoDate(s));
      setToDate(todayStr);
    } else if (preset === "month") {
      const s = new Date(today.getFullYear(), today.getMonth(), 1);
      setFromDate(toLocalIsoDate(s));
      setToDate(todayStr);
    } else {
      setFromDate("");
      setToDate("");
    }
  };

  const todayIso = toLocalIsoDate();
  const sevenStart = new Date();
  sevenStart.setDate(sevenStart.getDate() - 6);
  const sevenIso = toLocalIsoDate(sevenStart);
  const nowRef = new Date();
  const monthIso = toLocalIsoDate(new Date(nowRef.getFullYear(), nowRef.getMonth(), 1));

  const activePresetId =
    !fromDate && !toDate
      ? "all"
      : fromDate === todayIso && toDate === todayIso
      ? "today"
      : fromDate === sevenIso && toDate === todayIso
      ? "7d"
      : fromDate === monthIso && toDate === todayIso
      ? "month"
      : "";

  const handleRefreshAll = () => {
    refetchOverview();
    refetchStats();
    refetchRegStats();
    refetchSessions();
    refetchProdRep();
    refetchCatRep();
    refetchBrandRep();
    refetchEmpRep();
    refetchPayRep();
    toast.success("Sales dashboard refreshed");
  };

  const hasFilters = Boolean(companyFilter || branchFilter || fromDate || toDate || ledgerStatusFilter);
  const busy = overviewBusy || statsBusy;

  const paymentTenderRows = useMemo(() => {
    const reportItems = Array.isArray(payReport?.items) ? payReport.items : [];
    if (reportItems.length > 0) return reportItems;
    return charts?.sales_by_payment_method?.breakdown || [];
  }, [payReport, charts]);

  const categoryRows = useMemo(() => {
    const reportItems = Array.isArray(catReport?.items) ? catReport.items : [];
    if (reportItems.length > 0) return reportItems;
    return charts?.sales_by_category?.categories || [];
  }, [catReport, charts]);

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title="Sales Analytics & Operations"
        subtitle="Track net counter revenue, gross profit margin, best-selling styles, cashier performance & live billing"
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={busy}
              onClick={handleRefreshAll}
            />
            <Button
              variant="outline"
              size="sm"
              icon={Monitor}
              onClick={() => navigate(ROUTES.POS_SESSIONS)}
            >
              Counters &amp; Shifts
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={CreditCard}
              onClick={() => navigate(ROUTES.POS_PAYMENT_METHODS)}
            >
              Payment Methods
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => navigate(`${ROUTES.BILLING}?view=new`)}
            >
              New POS Bill
            </Button>
          </div>
        }
      />

      {/* Quick Navigation + Scope Filters Strip */}
      <div className="rounded-3xl border border-base-300/90 bg-base-100 px-4 py-3 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: "Fast POS Counter", path: `${ROUTES.BILLING}?view=new`, icon: Receipt },
              { label: "All Bills", path: ROUTES.SALES_ALL, icon: TrendingUp },
              {
                label: `Held Queue (${stats.held_count ?? 0})`,
                path: `${ROUTES.BILLING}?view=hold`,
                icon: PauseCircle,
              },
              {
                label: `Drafts (${stats.draft_count ?? 0})`,
                path: `${ROUTES.BILLING}?view=quotations`,
                icon: Receipt,
              },
              { label: "Due Collection", path: ROUTES.SALES_PAYMENTS, icon: Wallet },
              { label: "Returns", path: ROUTES.SALES_RETURNS, icon: RotateCcw },
              { label: "Exchanges", path: ROUTES.SALES_EXCHANGES, icon: Repeat },
            ].map((chip) => {
              const IconComp = chip.icon;
              return (
                <button
                  key={chip.path}
                  type="button"
                  onClick={() => navigate(chip.path)}
                  className="px-3 py-1.5 rounded-2xl text-xs font-bold border border-base-300 bg-base-100 text-base-content/75 hover:border-primary/45 hover:text-primary flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <IconComp className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">{chip.label}</span>
                </button>
              );
            })}
          </div>

          <SlidingTabs
            variant="pill"
            size="xs"
            activeTab={activePresetId}
            onChange={applyQuickRange}
            tabs={[
              { id: "all", label: "Live" },
              { id: "today", label: "Today" },
              { id: "7d", label: "7 Days" },
              { id: "month", label: "Month" },
            ]}
          />
        </div>

        {(canSelectCompany || branchLookupCompanyId || hasFilters) && (
          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-base-200">
            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                icon={Building}
                value={companyFilter}
                onChange={(val) => {
                  setCompanyFilter(val);
                  setBranchFilter("");
                }}
                options={companyOptions}
              />
            )}

            {branchLookupCompanyId && (
              <MasterFilterDropdown
                label="Branch"
                icon={GitBranch}
                value={branchFilter}
                onChange={setBranchFilter}
                options={branchOptions}
                searchable={branchOptions.length > 6}
              />
            )}

            <DateRangePicker
              fromDate={fromDate}
              toDate={toDate}
              onChange={({ fromDate: nextFrom, toDate: nextTo }) => {
                setFromDate(nextFrom);
                setToDate(nextTo);
              }}
              placeholder="Sales Period Range"
            />

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setCompanyFilter("");
                  setBranchFilter("");
                  setFromDate("");
                  setToDate("");
                  setLedgerStatusFilter("");
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Reset Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bento Row 1: Hero Primary KPI Strip (Ref Images 2, 4, 5) */}
      <SalesKpiBentoRow
        kpis={kpis}
        stats={stats}
        regStats={regStats}
        productSummary={prodReport?.summary || {}}
        dailyTrend={charts.daily_sales_trend || []}
        onOpenBills={() => navigate(ROUTES.SALES_ALL)}
        onOpenHeld={() => navigate(`${ROUTES.BILLING}?view=hold`)}
        onOpenDue={() => navigate(ROUTES.SALES_PAYMENTS)}
        onOpenShifts={() => navigate(ROUTES.POS_SESSIONS)}
      />

      {/* Bento Row 2: Striped Capsule Revenue Chart (8 cols) + Segmented Sales Goal Arc (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8">
          <SalesAnalyticsChartCard
            monthlyComparison={charts.monthly_sales_comparison || {}}
            dailyTrend={charts.daily_sales_trend || []}
            year={comparisonYear}
            onYearChange={setComparisonYear}
            loading={overviewBusy}
          />
        </div>
        <div className="xl:col-span-4">
          <SalesGoalGaugeCard
            actualRevenue={Number(kpis.this_month_sales ?? kpis.net_sales_amount ?? 0)}
            collectedAmount={Number(stats.total_collected_amount ?? 0)}
            dueAmount={Number(stats.total_due_amount ?? kpis.pending_sales_amount ?? 0)}
            heldCount={Number(stats.held_count ?? kpis.held_bills_count ?? 0)}
            openShiftsCount={Number(regStats.open_sessions_count ?? openSessions.length ?? 0)}
            onOpenHeld={() => navigate(`${ROUTES.BILLING}?view=hold`)}
            onOpenDue={() => navigate(ROUTES.SALES_PAYMENTS)}
          />
        </div>
      </div>

      {/* Bento Row 3: Top Products/Category Donut/Brands + Order Pipeline & Tenders + Team & Shifts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-12 xl:col-span-5">
          <TopPerformersCard
            products={prodReport?.items || []}
            categories={categoryRows}
            brands={brandReport?.items || []}
            resolvePrimaryImage={resolvePrimaryImage}
            loading={prodBusy}
          />
        </div>

        <div className="lg:col-span-6 xl:col-span-4">
          <BillStatusPipelineCard
            stats={stats}
            paymentBreakdown={paymentTenderRows}
            activeStatusFilter={ledgerStatusFilter}
            onSelectStatus={setLedgerStatusFilter}
            onClearStatus={() => setLedgerStatusFilter("")}
          />
        </div>

        <div className="lg:col-span-6 xl:col-span-3">
          <StaffAndShiftsCard
            employees={empReport?.items || []}
            openSessions={openSessions}
            onOpenShifts={() => navigate(ROUTES.POS_SESSIONS)}
            loading={empBusy}
          />
        </div>
      </div>

      {/* Bento Row 4: Full Operational Recent Sales Ledger */}
      <SalesOperationsLedger
        controlledStatusFilter={ledgerStatusFilter}
        onControlledStatusChange={setLedgerStatusFilter}
        externalCompanyScope={activeCompanyScope}
        hideCompanyFilter={canSelectCompany}
        externalFromDate={fromDate}
        externalToDate={toDate}
        defaultLimit={10}
        onMutated={handleRefreshAll}
      />
    </div>
  );
}
