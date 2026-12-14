import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  TrendingUp,
  Receipt,
  IndianRupee,
  Wallet,
  RotateCcw,
  AlertTriangle,
  ArrowUpRight,
  ArrowUp,
  ArrowDown,
  Plus,
  RefreshCw,
  Building,
  GitBranch,
  PauseCircle,
  CalendarDays,
  Boxes,
  Repeat,
  ShoppingBag,
  Sparkles,
  Eye,
  X,
  ChevronRight,
} from "lucide-react";
import { selectCurrentUser } from "../../../redux/selectors/authSelectors.js";
import { ROUTES } from "../../../constants/routes.js";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs } from "../../../common/components/tabs/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import { useSales } from "../../pos/hooks/useSales.js";
import { useLowStockBalances } from "../../stock/hooks/useStockBalances.js";
import PosStatusBadge, { SaleTypeBadge } from "../../pos/components/PosStatusBadge.jsx";
import SaleReceiptModal from "../../pos/components/SaleReceiptModal.jsx";
import { useDashboardOverview } from "../hooks/useDashboard.js";
import DailySalesTrendChart from "../components/DailySalesTrendChart.jsx";
import MonthlyComparisonChart from "../components/MonthlyComparisonChart.jsx";
import InvoiceVolumeChart from "../components/InvoiceVolumeChart.jsx";
import PaymentMethodChart from "../components/PaymentMethodChart.jsx";
import CategorySalesCard from "../components/CategorySalesCard.jsx";
import {
  POS_CODE_BADGE_CLASS,
  buildCompanyFilterOptions,
  extractEntity,
  extractList,
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatQty,
} from "../../pos/utils/posHelper.js";

const toLocalIsoDate = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

function DeltaIndicator({ value = 0 }) {
  const pct = Number(value || 0);
  const up = pct >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-sm font-bold tabular-nums ${
        up ? "text-emerald-600" : "text-rose-500"
      }`}
    >
      {up ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />}
      {Math.abs(pct)}%
    </span>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const currentUser = useSelector(selectCurrentUser);
  const roleCode = String(currentUser?.roleCode || currentUser?.role || "").toUpperCase();
  const userCompanyId = currentUser?.companyId || currentUser?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const userName =
    currentUser?.fullName ||
    currentUser?.full_name ||
    currentUser?.name ||
    currentUser?.username ||
    "Pooja";

  const [companyFilter, setCompanyFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [trendDays, setTrendDays] = useState(30);
  const [comparisonYear, setComparisonYear] = useState(() => new Date().getFullYear());
  const [includeEmptyCategories, setIncludeEmptyCategories] = useState(false);

  const [receiptTarget, setReceiptTarget] = useState(null);

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companyOptions = useMemo(
    () => buildCompanyFilterOptions(companiesResp),
    [companiesResp]
  );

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
      days: trendDays,
      year: comparisonYear,
      include_empty_categories: includeEmptyCategories ? "true" : "false",
      timezone: "Asia/Kolkata",
    }),
    [
      activeCompanyScope,
      branchFilter,
      fromDate,
      toDate,
      trendDays,
      comparisonYear,
      includeEmptyCategories,
    ]
  );

  const {
    data: overviewResp,
    isFetching: overviewBusy,
    isError: overviewError,
    refetch: refetchOverview,
  } = useDashboardOverview(overviewParams);

  const overview = useMemo(() => extractEntity(overviewResp) || {}, [overviewResp]);
  const kpis = useMemo(() => overview?.kpis || {}, [overview]);
  const charts = useMemo(() => overview?.charts || {}, [overview]);

  const recentSalesParams = useMemo(
    () => ({
      page: 1,
      limit: 6,
      sort_by: "sale_date",
      sort_order: "desc",
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(fromDate ? { from_date: `${fromDate}T00:00:00.000Z` } : {}),
      ...(toDate ? { to_date: `${toDate}T23:59:59.999Z` } : {}),
    }),
    [activeCompanyScope, branchFilter, fromDate, toDate]
  );
  const {
    data: recentSalesResp,
    isFetching: salesBusy,
    refetch: refetchRecentSales,
  } = useSales(recentSalesParams);
  const recentBills = useMemo(() => extractList(recentSalesResp, ["sales"]), [recentSalesResp]);

  const lowStockParams = useMemo(
    () => ({
      page: 1,
      limit: 5,
      threshold: 5,
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
    }),
    [activeCompanyScope, branchFilter]
  );
  const {
    data: lowStockResp,
    isFetching: stockBusy,
    refetch: refetchLowStock,
  } = useLowStockBalances(lowStockParams);
  const lowStockRows = useMemo(
    () => extractList(lowStockResp, ["low_stock", "balances"]),
    [lowStockResp]
  );

  const isRefreshing = overviewBusy || salesBusy || stockBusy;

  const handleRefreshAll = () => {
    refetchOverview();
    refetchRecentSales();
    refetchLowStock();
    toast.success("Dashboard metrics refreshed");
  };

  const applyQuickRange = (preset) => {
    const today = new Date();
    const todayStr = toLocalIsoDate(today);
    if (preset === "today") {
      setFromDate(todayStr);
      setToDate(todayStr);
      setTrendDays(7);
    } else if (preset === "7d") {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      setFromDate(toLocalIsoDate(start));
      setToDate(todayStr);
      setTrendDays(7);
    } else if (preset === "month") {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      setFromDate(toLocalIsoDate(start));
      setToDate(todayStr);
      setTrendDays(30);
    } else {
      setFromDate("");
      setToDate("");
      setTrendDays(30);
    }
  };

  const hasFilters = Boolean(companyFilter || branchFilter || fromDate || toDate);

  const todayIso = toLocalIsoDate();
  const sevenDaysStart = new Date();
  sevenDaysStart.setDate(sevenDaysStart.getDate() - 6);
  const sevenDaysIso = toLocalIsoDate(sevenDaysStart);
  const nowRef = new Date();
  const monthStartIso = toLocalIsoDate(new Date(nowRef.getFullYear(), nowRef.getMonth(), 1));

  const activePresetId =
    !fromDate && !toDate
      ? "all"
      : fromDate === todayIso && toDate === todayIso
      ? "today"
      : fromDate === sevenDaysIso && toDate === todayIso
      ? "7d"
      : fromDate === monthStartIso && toDate === todayIso
      ? "month"
      : "";

  const kpiCards = [
    {
      label: "Today's Sales",
      icon: TrendingUp,
      value: formatCurrency(kpis.today_sales ?? 0, false),
      delta: kpis.sales_growth_percentage ?? 0,
      footer: `Yesterday ${formatCompactCurrency(kpis.yesterday_sales ?? 0)} • Week ${formatCompactCurrency(
        kpis.this_week_sales ?? 0
      )}`,
      onClick: null,
    },
    {
      label: "Month Revenue",
      icon: CalendarDays,
      value: formatCurrency(kpis.this_month_sales ?? 0, false),
      delta: kpis.monthly_growth_percentage ?? 0,
      footer: `Last mo ${formatCompactCurrency(kpis.last_month_sales ?? 0)} • YTD ${formatCompactCurrency(
        kpis.this_year_sales ?? 0
      )}`,
      onClick: null,
    },
    {
      label: "Average Bill Value",
      icon: Receipt,
      value: formatCurrency(kpis.average_bill_value ?? 0, false),
      rightMeta: `${formatQty(kpis.total_invoices ?? 0)} bills`,
      footer: `${formatQty(kpis.held_bills_count ?? 0)} held carts in queue`,
      onClick: () => navigate(`${ROUTES.BILLING}?view=hold`),
    },
    {
      label: "Net Sales & Due",
      icon: IndianRupee,
      value: formatCurrency(kpis.net_sales_amount ?? 0, false),
      rightMeta: `${formatQty(kpis.pending_sales_invoices ?? 0)} due`,
      rightTone: Number(kpis.pending_sales_amount || 0) > 0 ? "text-amber-600" : "text-emerald-600",
      footer: `Due ${formatCompactCurrency(kpis.pending_sales_amount ?? 0)} • Returns ${formatCompactCurrency(
        kpis.sales_return_amount ?? 0
      )}`,
      onClick: () => navigate(ROUTES.SALES_PAYMENTS),
    },
  ];

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title={`Welcome, ${userName}`}
        subtitle="Real-time revenue analytics, category demand, collections & store counter pulse."
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isRefreshing}
              onClick={handleRefreshAll}
            />
            <Button
              variant="outline"
              size="sm"
              icon={ShoppingBag}
              onClick={() => navigate(ROUTES.PRODUCTS)}
            >
              Add Product
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => navigate(ROUTES.BILLING)}
            >
              New POS Bill
            </Button>
          </div>
        }
      />

      {/* Sleek Filter Pill Strip */}
      <div className="rounded-3xl border border-base-300/80 bg-base-100 px-4 py-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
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
            placeholder="Filter Date Window"
          />

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setCompanyFilter("");
                setBranchFilter("");
                setFromDate("");
                setToDate("");
                setTrendDays(30);
              }}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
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

      {overviewError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
          <span>Unable to reach dashboard analytics API. Verify backend status and retry.</span>
          <Button type="button" variant="outline" size="xs" onClick={handleRefreshAll}>
            Retry
          </Button>
        </div>
      )}

      {/* Minimalist 4-Card KPI Strip (Reference Image 2 typography) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((c, idx) => {
          const IconComp = c.icon;
          const clickable = Boolean(c.onClick);
          return (
            <div
              key={idx}
              onClick={c.onClick || undefined}
              className={`bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] p-5 flex flex-col justify-between transition-all ${
                clickable ? "hover:border-primary/40 cursor-pointer" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-base-content/65">
                <span className="inline-flex items-center gap-1.5">
                  <IconComp className="w-3.5 h-3.5 text-base-content/50" />
                  {c.label}
                </span>
                {clickable && <ChevronRight className="w-3.5 h-3.5 text-base-content/40" />}
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="text-2xl sm:text-3xl font-bold tracking-tight text-base-content font-display tabular-nums">
                  {c.value}
                </span>
                {c.delta !== undefined ? (
                  <DeltaIndicator value={c.delta} />
                ) : (
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      c.rightTone || "text-base-content/60"
                    }`}
                  >
                    {c.rightMeta}
                  </span>
                )}
              </div>

              <div className="mt-2.5 text-[11px] font-medium text-base-content/55 truncate tabular-nums">
                {c.footer}
              </div>
            </div>
          );
        })}
      </div>

      {/* Hero Full-Width Revenue Chart (Reference Image 1 Emerald Mint Style) */}
      <DailySalesTrendChart
        data={charts.daily_sales_trend || []}
        days={trendDays}
        onDaysChange={setTrendDays}
        periodGrowthPct={kpis.monthly_growth_percentage}
        loading={overviewBusy}
      />

      {/* 2x2 Bento Grid (Reference Image 2 Balanced Cards) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-6">
          <MonthlyComparisonChart
            comparison={charts.monthly_sales_comparison || {}}
            year={comparisonYear}
            onYearChange={setComparisonYear}
            loading={overviewBusy}
          />
        </div>
        <div className="xl:col-span-6">
          <InvoiceVolumeChart
            data={charts.daily_sales_trend || []}
            averageBillValue={kpis.average_bill_value ?? 0}
            totalInvoices={kpis.total_invoices ?? 0}
            days={trendDays}
            loading={overviewBusy}
          />
        </div>
        <div className="xl:col-span-6">
          <PaymentMethodChart
            paymentData={charts.sales_by_payment_method || {}}
            loading={overviewBusy}
          />
        </div>
        <div className="xl:col-span-6">
          <CategorySalesCard
            categoryData={charts.sales_by_category || {}}
            includeEmpty={includeEmptyCategories}
            onToggleIncludeEmpty={setIncludeEmptyCategories}
            loading={overviewBusy}
          />
        </div>
      </div>

      {/* Live Operational Pulse: Recent Invoices & Low Stock + Counter Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] overflow-hidden">
          <div className="px-6 py-4 border-b border-base-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-base-content font-display">
                Recent POS Bills &amp; Invoices
              </h2>
              <p className="text-xs text-base-content/55 mt-0.5">
                Live counter bills — click any bill to view or print 3&quot; / 4&quot; receipt
              </p>
            </div>
            <Link
              to={ROUTES.SALES_ALL}
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
            >
              View All Bills <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentBills.length === 0 ? (
            <div className="p-10 text-center text-xs text-base-content/55">
              No sales bills recorded matching the current filter.{" "}
              <Link to={ROUTES.BILLING} className="text-primary font-bold hover:underline">
                Create first POS bill
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-base-200/35 border-b border-base-200 text-[11px] uppercase tracking-wider font-bold text-base-content/50">
                  <tr>
                    <th className="px-5 py-3 text-left">Bill / Invoice #</th>
                    <th className="px-4 py-3 text-left">Customer</th>
                    <th className="px-4 py-3 text-left hidden md:table-cell">Type</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-5 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200/80">
                  {recentBills.map((bill) => (
                    <tr
                      key={bill.id}
                      onClick={() => setReceiptTarget(bill)}
                      className="hover:bg-base-200/40 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className={POS_CODE_BADGE_CLASS}>{bill.sale_number}</span>
                        {bill.invoice_number && (
                          <div className="font-mono text-[10px] font-semibold text-indigo-600 mt-0.5">
                            {bill.invoice_number}
                          </div>
                        )}
                        <div className="text-[10px] text-base-content/50 mt-0.5">
                          {formatDateTime(bill.sale_date)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-base-content text-xs sm:text-sm truncate max-w-[180px]">
                          {bill.customer_name_snapshot || "Walk-in Customer"}
                        </div>
                        <div className="text-[11px] text-base-content/55 tabular-nums">
                          {bill.item_count} SKUs • {formatQty(bill.total_quantity)} pcs
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <SaleTypeBadge saleType={bill.sale_type} />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <div className="font-bold text-base-content">
                          {formatCurrency(bill.grand_total)}
                        </div>
                        {Number(bill.due_amount || 0) > 0 && (
                          <div className="text-[10px] font-bold text-rose-600">
                            Due: {formatCurrency(bill.due_amount)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <PosStatusBadge status={bill.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReceiptTarget(bill);
                          }}
                          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/65 cursor-pointer"
                          title="Inspect & Print Bill"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-5">
          {/* Low Stock Alerts */}
          <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 border border-rose-500/20">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-base-content font-display">
                    Low Stock Alerts
                  </h3>
                  <p className="text-[11px] text-base-content/55">
                    Variants with &le; 5 qty remaining
                  </p>
                </div>
              </div>
              <Link
                to={ROUTES.STOCK_LOW}
                className="text-[11px] font-bold text-primary hover:underline shrink-0"
              >
                View All
              </Link>
            </div>

            {lowStockRows.length === 0 ? (
              <div className="py-5 text-center text-xs text-emerald-700 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl font-semibold">
                All stocked variants are above threshold.
              </div>
            ) : (
              <div className="space-y-2 mt-3">
                {lowStockRows.map((item, idx) => (
                  <div
                    key={item.id || `${item.stock_location_id}-${item.variant_id}-${idx}`}
                    className="p-2.5 rounded-2xl bg-base-200/35 border border-base-200/80 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-base-content truncate">
                        {item.product_name || "Product"}
                      </p>
                      <p className="text-[10px] text-base-content/55 truncate">
                        {item.variant_name || item.sku || `Variant #${item.variant_id}`} •{" "}
                        {item.location_name || "Warehouse"}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold tabular-nums shrink-0 px-2 py-0.5 rounded-lg ${
                        Number(item.available_quantity || 0) <= 0
                          ? "bg-rose-500/12 text-rose-600"
                          : "bg-amber-500/12 text-amber-700"
                      }`}
                    >
                      {formatQty(item.available_quantity ?? 0)} {item.unit_code || "left"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <Link
              to={ROUTES.STOCK}
              className="mt-4 block text-center py-2 text-xs font-bold text-primary hover:bg-primary/10 rounded-xl border border-primary/20 transition"
            >
              Manage Stock &amp; Reorder
            </Link>
          </div>

          {/* Quick Operations */}
          <div className="bg-gradient-to-br from-violet-700 via-indigo-700 to-indigo-800 text-white rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-white/80" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                Counter Shortcuts
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "POS Billing", icon: Receipt, to: ROUTES.BILLING },
                { label: "Sales Returns", icon: RotateCcw, to: ROUTES.SALES_RETURNS },
                { label: "Exchanges", icon: Repeat, to: ROUTES.SALES_EXCHANGES },
                { label: "Due Desk", icon: Wallet, to: ROUTES.SALES_PAYMENTS },
                { label: "Held Bills", icon: PauseCircle, to: `${ROUTES.BILLING}?view=hold` },
                { label: "Stock Overview", icon: Boxes, to: ROUTES.STOCK },
              ].map((sc) => {
                const IconComp = sc.icon;
                return (
                  <button
                    key={sc.to}
                    type="button"
                    onClick={() => navigate(sc.to)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/12 hover:bg-white/22 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <IconComp className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{sc.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <SaleReceiptModal
        key={receiptTarget?.id || "dash-receipt-idle"}
        isOpen={Boolean(receiptTarget)}
        saleId={receiptTarget?.id}
        initialSale={receiptTarget}
        onClose={() => setReceiptTarget(null)}
      />
    </div>
  );
}
