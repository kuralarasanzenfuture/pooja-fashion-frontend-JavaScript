import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  PackageCheck,
  FileText,
  Banknote,
  RotateCcw,
  Plus,
  RefreshCw,
  ArrowRight,
  AlertTriangle,
  Wallet,
  Building,
  GitBranch,
  X,
  TrendingUp,
  CalendarDays,
  Users,
  ArrowUp,
  ArrowDown,
  ChevronRight,
} from "lucide-react";
import { selectCurrentUser } from "../../../redux/selectors/authSelectors.js";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs } from "../../../common/components/tabs/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { ROUTES } from "../../../constants/routes.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { buildCompanyFilterOptions, formatQty } from "../../pos/utils/posHelper.js";
import { useBranchesByCompany } from "../hooks/usePurchaseLookups.js";
import { usePurchaseDashboardOverview } from "../hooks/usePurchaseDashboard.js";
import { usePurchaseOrders, useCreatePurchaseOrder } from "../hooks/usePurchaseOrders.js";
import { useCreatePurchaseInvoice } from "../hooks/usePurchaseInvoices.js";
import { useCreatePurchasePayment } from "../hooks/usePurchasePayments.js";
import { useBulkAllocatePayment } from "../hooks/usePurchasePaymentAllocations.js";
import PurchaseStatusBadge from "../components/PurchaseStatusBadge.jsx";
import PurchaseTrendChart from "../components/PurchaseTrendChart.jsx";
import MostPurchasedProductsCard from "../components/MostPurchasedProductsCard.jsx";
import OverdueInvoicesCard from "../components/OverdueInvoicesCard.jsx";
import SupplierIntelligencePanel from "../components/SupplierIntelligencePanel.jsx";
import PurchaseOrderModal from "../components/PurchaseOrderModal.jsx";
import PurchaseInvoiceModal from "../components/PurchaseInvoiceModal.jsx";
import PurchasePaymentModal from "../components/PurchasePaymentModal.jsx";
import PaymentAllocateModal from "../components/PaymentAllocateModal.jsx";
import {
  extractEntity,
  extractList,
  extractPurchaseError,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
} from "../utils/purchaseHelper.js";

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
      className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums ${
        up ? "text-emerald-600" : "text-rose-500"
      }`}
    >
      {up ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
      {Math.abs(pct)}%
    </span>
  );
}

export default function PurchaseDashboardPage() {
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
  const [trendDays, setTrendDays] = useState(30);

  const [poModalOpen, setPoModalOpen] = useState(false);
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [payModalConfig, setPayModalConfig] = useState(null);
  const [allocTarget, setAllocTarget] = useState(null);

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
      days: trendDays,
      limit: 10,
      timezone: "Asia/Kolkata",
    }),
    [activeCompanyScope, branchFilter, fromDate, toDate, trendDays]
  );

  const {
    data: overviewResp,
    isFetching: overviewBusy,
    isError: overviewError,
    refetch: refetchOverview,
  } = usePurchaseDashboardOverview(overviewParams);

  const overview = useMemo(() => extractEntity(overviewResp) || {}, [overviewResp]);
  const kpis = useMemo(() => overview?.kpis || {}, [overview]);
  const charts = useMemo(() => overview?.charts || {}, [overview]);
  const stockReceived = useMemo(() => kpis?.stock_received || {}, [kpis]);
  const vendorReturns = useMemo(() => kpis?.vendor_returns || {}, [kpis]);
  const supplierStats = useMemo(() => kpis?.suppliers || {}, [kpis]);
  const advancesSummary = useMemo(() => kpis?.advances || {}, [kpis]);
  const paymentsSummary = useMemo(() => kpis?.payments || {}, [kpis]);
  const highestOutstanding = kpis?.highest_outstanding_supplier || null;

  const recentPoParams = useMemo(
    () => ({
      limit: 5,
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
    }),
    [activeCompanyScope, branchFilter]
  );
  const { data: recentPoResp, refetch: refetchPos } = usePurchaseOrders(recentPoParams);
  const recentPOs = useMemo(() => extractList(recentPoResp, ["purchase_orders"]), [recentPoResp]);

  const createPO = useCreatePurchaseOrder();
  const createInv = useCreatePurchaseInvoice();
  const createPay = useCreatePurchasePayment();
  const bulkAlloc = useBulkAllocatePayment();

  const handleRefreshAll = () => {
    refetchOverview();
    refetchPos();
    toast.success("Purchase overview updated.");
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

  const hasFilters = Boolean(companyFilter || branchFilter || fromDate || toDate);

  const handleSavePO = async (payload, done) => {
    try {
      const res = await createPO.mutateAsync(payload);
      toast.success(res?.message || "Purchase order created.");
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create purchase order."));
    }
  };

  const handleSaveInv = async (payload, done) => {
    try {
      const res = await createInv.mutateAsync(payload);
      toast.success(res?.message || "Purchase bill saved.");
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create purchase bill."));
    }
  };

  const handleSavePayment = async (payload, done) => {
    try {
      const res = await createPay.mutateAsync(payload);
      toast.success(res?.message || "Supplier payment recorded.");
      setPayModalConfig(null);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to record payment."));
    }
  };

  const handleBulkAllocate = async (payload, done) => {
    try {
      const res = await bulkAlloc.mutateAsync(payload);
      toast.success(res?.message || "Payment allocated to selected bills.");
      setAllocTarget(null);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Allocation failed."));
    }
  };

  const kpiCards = [
    {
      label: "Purchased today",
      icon: TrendingUp,
      value: formatCurrency(kpis.today_purchase ?? 0, false),
      delta: kpis.daily_growth_percentage ?? 0,
      footer: `Yesterday ${formatCompactCurrency(
        kpis.yesterday_purchase ?? 0
      )} · Week ${formatCompactCurrency(kpis.this_week_purchase ?? 0)}`,
      onClick: null,
    },
    {
      label: "This month & year",
      icon: CalendarDays,
      value: formatCurrency(kpis.this_month_purchase ?? 0, false),
      delta: kpis.monthly_growth_percentage ?? 0,
      footer: `Year ${formatCompactCurrency(
        kpis.this_year_purchase ?? 0
      )} · Last month ${formatCompactCurrency(kpis.last_month_purchase ?? 0)}`,
      onClick: () => navigate(ROUTES.PURCHASE_INVOICES),
    },
    {
      label: "Owed to suppliers",
      icon: Wallet,
      value: formatCurrency(kpis.total_money_owed ?? 0, false),
      rightMeta: `${formatQty(kpis.suppliers_with_outstanding_count ?? 0)} vendors`,
      rightTone: Number(kpis.total_money_owed || 0) > 0 ? "text-rose-600" : "text-emerald-600",
      footer: highestOutstanding
        ? `Highest: ${highestOutstanding.supplier_name} (${formatCompactCurrency(
            highestOutstanding.outstanding_balance
          )})`
        : "No open vendor payables",
      onClick: () => navigate(ROUTES.SUPPLIER_DUE),
    },
    {
      label: "Pending & overdue bills",
      icon: AlertTriangle,
      value: `${formatQty(kpis.pending_bills_count ?? 0)} pending`,
      rightMeta: `${formatQty(kpis.overdue_bills_count ?? 0)} overdue`,
      rightTone: Number(kpis.overdue_bills_count || 0) > 0 ? "text-rose-600" : "text-emerald-600",
      footer: `Due ${formatCompactCurrency(
        kpis.pending_bills_amount ?? 0
      )} · Overdue ${formatCompactCurrency(kpis.overdue_bills_amount ?? 0)}`,
      onClick: () => navigate(ROUTES.PURCHASE_INVOICES),
    },
  ];

  const pipelineStages = [
    {
      step: "01",
      title: "Purchase orders",
      subtitle: `${Number(kpis.open_orders || 0)} open · ${Number(
        kpis.partially_received_orders || 0
      )} partial`,
      to: ROUTES.PURCHASE_ORDERS,
    },
    {
      step: "02",
      title: "Goods receipts",
      subtitle: `${Number(stockReceived.draft_grn_count || 0)} draft · ${formatQty(
        stockReceived.total_accepted_qty || 0
      )} accepted`,
      to: ROUTES.PURCHASE_GOODS_RECEIPTS,
    },
    {
      step: "03",
      title: "Purchase bills",
      subtitle: `${Number(kpis.pending_bills_count || 0)} pending · ${Number(
        kpis.overdue_bills_count || 0
      )} overdue`,
      to: ROUTES.PURCHASE_INVOICES,
    },
    {
      step: "04",
      title: "Payments & returns",
      subtitle: `${formatCompactCurrency(
        paymentsSummary.total_paid_amount || 0
      )} paid · ${formatCompactCurrency(vendorReturns.total_returned_amount || 0)} returned`,
      to: ROUTES.PURCHASE_PAYMENTS,
    },
  ];

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Purchases"
        subtitle="Track purchase spend, supplier payables, overdue bills, stock receipts, and vendor accounts."
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={overviewBusy}
              onClick={handleRefreshAll}
            />
            <Button
              variant="outline"
              size="sm"
              icon={PackageCheck}
              onClick={() => navigate(ROUTES.PURCHASE_GOODS_RECEIPTS)}
            >
              GRN inward
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={FileText}
              onClick={() => setInvModalOpen(true)}
            >
              Quick bill
            </Button>
            <Button variant="clip-six" size="sm" icon={Plus} onClick={() => setPoModalOpen(true)}>
              New purchase order
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="rounded-xl border border-base-300/80 bg-base-100 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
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
            placeholder="Filter date window"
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
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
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
            { id: "all", label: "All" },
            { id: "today", label: "Today" },
            { id: "7d", label: "7 Days" },
            { id: "month", label: "Month" },
          ]}
        />
      </div>

      {overviewError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 text-xs font-medium flex items-center justify-between gap-3">
          <span>Unable to reach purchase analytics API. Check backend status and retry.</span>
          <Button type="button" variant="outline" size="xs" onClick={handleRefreshAll}>
            Retry
          </Button>
        </div>
      )}

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((c, idx) => {
          const IconComp = c.icon;
          const clickable = Boolean(c.onClick);
          return (
            <div
              key={idx}
              onClick={c.onClick || undefined}
              className={`bg-base-100 rounded-xl border border-base-300/80 p-4 flex flex-col justify-between transition-colors ${
                clickable ? "hover:border-base-content/25 cursor-pointer" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-base-content/60">
                <span className="inline-flex items-center gap-1.5">
                  <IconComp className="w-3.5 h-3.5 text-base-content/45" />
                  {c.label}
                </span>
                {clickable && <ChevronRight className="w-3.5 h-3.5 text-base-content/35" />}
              </div>

              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-semibold tracking-tight text-base-content tabular-nums">
                  {c.value}
                </span>
                {c.delta !== undefined ? (
                  <DeltaIndicator value={c.delta} />
                ) : (
                  <span className={`text-xs font-medium tabular-nums ${c.rightTone || ""}`}>
                    {c.rightMeta}
                  </span>
                )}
              </div>

              <div className="mt-2 text-xs text-base-content/50 truncate tabular-nums">
                {c.footer}
              </div>
            </div>
          );
        })}
      </div>

      {/* Operations Pulse Row: Stock Received, Vendor Returns, Supplier Base */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div
          onClick={() => navigate(ROUTES.PURCHASE_GOODS_RECEIPTS)}
          className="bg-base-100 rounded-xl border border-base-300/80 p-4 hover:border-base-content/25 cursor-pointer transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/65">
              <PackageCheck className="w-3.5 h-3.5 text-base-content/45" />
              Stock received (GRN)
            </span>
            <span className="text-xs text-base-content/50 tabular-nums">
              {formatQty(stockReceived.total_grn_count || 0)} posted
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div className="text-xl font-semibold text-base-content tabular-nums">
              {formatQty(stockReceived.total_accepted_qty || 0)}{" "}
              <span className="text-xs font-normal text-base-content/50">accepted units</span>
            </div>
            <div className="text-sm font-semibold text-emerald-600 tabular-nums">
              {formatCompactCurrency(stockReceived.total_received_value || 0)}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-base-200 grid grid-cols-3 gap-2 text-xs tabular-nums">
            <div>
              <div className="text-[11px] text-base-content/50">Received</div>
              <div className="font-medium text-base-content">
                {formatQty(stockReceived.total_received_qty || 0)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-base-content/50">Rejected</div>
              <div className="font-medium text-rose-600">
                {formatQty(stockReceived.total_rejected_qty || 0)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-base-content/50">This month</div>
              <div className="font-medium text-base-content">
                {formatQty(stockReceived.this_month_accepted_qty || 0)}
              </div>
            </div>
          </div>
        </div>

        <div
          onClick={() => navigate(ROUTES.PURCHASE_RETURNS)}
          className="bg-base-100 rounded-xl border border-base-300/80 p-4 hover:border-base-content/25 cursor-pointer transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/65">
              <RotateCcw className="w-3.5 h-3.5 text-base-content/45" />
              Returned to vendors
            </span>
            <span className="text-xs text-base-content/50 tabular-nums">
              {formatQty(vendorReturns.total_returns_count || 0)} notes
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div className="text-xl font-semibold text-rose-600 tabular-nums">
              {formatCurrency(vendorReturns.total_returned_amount || 0, false)}
            </div>
            <div className="text-xs text-base-content/55 tabular-nums">
              {formatQty(vendorReturns.total_returned_qty || 0)} units
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-base-200 grid grid-cols-3 gap-2 text-xs tabular-nums">
            <div>
              <div className="text-[11px] text-base-content/50">Credit adj</div>
              <div className="font-medium text-base-content">
                {formatCompactCurrency(vendorReturns.supplier_credit_amount || 0)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-base-content/50">Refunds</div>
              <div className="font-medium text-base-content">
                {formatCompactCurrency(vendorReturns.refund_amount || 0)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-base-content/50">This month</div>
              <div className="font-medium text-base-content">
                {formatCompactCurrency(vendorReturns.this_month_returned_amount || 0)}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-base-100 rounded-xl border border-base-300/80 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/65">
              <Users className="w-3.5 h-3.5 text-base-content/45" />
              Suppliers
            </span>
            <button
              type="button"
              onClick={() => navigate(ROUTES.SUPPLIERS)}
              className="text-xs font-medium text-primary hover:underline cursor-pointer"
            >
              Directory
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 tabular-nums">
            <div className="rounded-lg bg-base-200/45 px-3 py-2">
              <div className="text-[11px] text-base-content/50">Total</div>
              <div className="text-lg font-semibold text-base-content">
                {formatQty(supplierStats.total_suppliers || 0)}
              </div>
            </div>
            <div className="rounded-lg bg-base-200/45 px-3 py-2">
              <div className="text-[11px] text-base-content/50">Active</div>
              <div className="text-lg font-semibold text-emerald-600">
                {formatQty(supplierStats.active_suppliers || 0)}
              </div>
            </div>
            <div className="rounded-lg bg-base-200/45 px-3 py-2">
              <div className="text-[11px] text-base-content/50">New (mo)</div>
              <div className="text-lg font-semibold text-base-content">
                +{formatQty(supplierStats.new_suppliers_this_month || 0)}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-base-200 flex items-center justify-between gap-2 text-xs">
            <span className="text-base-content/60 truncate">
              {highestOutstanding ? (
                <>
                  Top due:{" "}
                  <strong className="font-medium text-base-content">
                    {highestOutstanding.supplier_name}
                  </strong>{" "}
                  <span className="font-semibold text-rose-600 tabular-nums">
                    ({formatCompactCurrency(highestOutstanding.outstanding_balance)})
                  </span>
                </>
              ) : (
                "No outstanding payables"
              )}
            </span>
            {highestOutstanding && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => setPayModalConfig({ supplierId: highestOutstanding.supplier_id })}
              >
                Pay
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Purchase Trend Chart */}
      <PurchaseTrendChart
        data={charts.daily_purchase_trend || []}
        days={trendDays}
        onDaysChange={setTrendDays}
        monthlyGrowthPct={kpis.monthly_growth_percentage}
        loading={overviewBusy}
      />

      {/* Top Purchased Products & Overdue Bills */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-6">
          <MostPurchasedProductsCard
            products={overview.most_purchased_products || []}
            loading={overviewBusy}
          />
        </div>
        <div className="xl:col-span-6">
          <OverdueInvoicesCard
            overdueInvoices={overview.overdue_invoices || []}
            overdueCount={kpis.overdue_bills_count || 0}
            overdueAmount={kpis.overdue_bills_amount || 0}
            pendingCount={kpis.pending_bills_count || 0}
            pendingAmount={kpis.pending_bills_amount || 0}
            loading={overviewBusy}
            onPayInvoice={(inv) => setPayModalConfig({ sourceInvoice: inv })}
          />
        </div>
      </div>

      {/* Supplier Intelligence 5-Tab Workspace */}
      <SupplierIntelligencePanel
        topSuppliers={overview.top_suppliers || []}
        supplierOutstanding={overview.supplier_outstanding || []}
        highestOutstanding={highestOutstanding}
        advancePayments={overview.supplier_advance_payments || []}
        advanceBalanceSuppliers={overview.supplier_advance_balances || []}
        advancesSummary={advancesSummary}
        paymentHistory={overview.supplier_payment_history || []}
        paymentsSummary={paymentsSummary}
        supplierReturns={overview.supplier_returns || []}
        returnsSummary={vendorReturns}
        onPaySupplier={(supplierId) => setPayModalConfig({ supplierId })}
        onAllocatePayment={(payment) => setAllocTarget(payment)}
      />

      {/* Procurement Workflow Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {pipelineStages.map((stage) => (
          <button
            key={stage.step}
            type="button"
            onClick={() => navigate(stage.to)}
            className="group text-left rounded-xl border border-base-300/80 bg-base-100 p-4 hover:border-base-content/25 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono text-[11px] text-base-content/45">{stage.step}</span>
              <ArrowRight className="w-3.5 h-3.5 text-base-content/40 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="text-sm font-semibold text-base-content">{stage.title}</div>
            <p className="text-xs text-base-content/55 mt-0.5">{stage.subtitle}</p>
          </button>
        ))}
      </div>

      {/* Recent POs & Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 rounded-xl border border-base-300/80 bg-base-100 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-base-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-base-content">Recent purchase orders</h3>
              <p className="text-xs text-base-content/50 mt-0.5">
                {kpis.total_orders || 0} total orders · Active value{" "}
                {formatCompactCurrency(kpis.active_order_value || 0)}
              </p>
            </div>
            <Button variant="ghost" size="xs" onClick={() => navigate(ROUTES.PURCHASE_ORDERS)}>
              View all
            </Button>
          </div>
          {recentPOs.length === 0 ? (
            <div className="p-8 text-center text-xs text-base-content/55">
              No purchase orders recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-base-200/70">
              {recentPOs.map((po) => (
                <div
                  key={po.id}
                  onClick={() => navigate(`/purchases/orders/${po.id}`)}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-base-200/35 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-medium text-base-content/80">
                        {po.order_no}
                      </span>
                      <PurchaseStatusBadge status={po.order_status} />
                    </div>
                    <p className="text-xs font-medium text-base-content mt-1 truncate">
                      {po.supplier_name || "Supplier"}
                    </p>
                    <p className="text-[11px] text-base-content/50">
                      {formatDate(po.order_date)} · {po.item_count || 0} items
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold text-base-content tabular-nums">
                      {formatCurrency(po.grand_total)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-4 rounded-xl border border-base-300/80 bg-base-100 p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="text-xs font-semibold text-base-content/75">Quick actions</div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "New PO", icon: ClipboardList, onClick: () => setPoModalOpen(true) },
                { label: "Record bill", icon: FileText, onClick: () => setInvModalOpen(true) },
                { label: "Pay supplier", icon: Banknote, onClick: () => setPayModalConfig({}) },
                {
                  label: "GRN inward",
                  icon: PackageCheck,
                  onClick: () => navigate(ROUTES.PURCHASE_GOODS_RECEIPTS),
                },
                {
                  label: "Returns",
                  icon: RotateCcw,
                  onClick: () => navigate(ROUTES.PURCHASE_RETURNS),
                },
                {
                  label: "Vendor ledger",
                  icon: Users,
                  onClick: () => navigate(ROUTES.PURCHASE_TRANSACTIONS),
                },
              ].map((sc) => {
                const IconComp = sc.icon;
                return (
                  <button
                    key={sc.label}
                    type="button"
                    onClick={sc.onClick}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-base-200 bg-base-200/35 hover:bg-base-200 text-base-content text-xs font-medium transition-colors cursor-pointer"
                  >
                    <IconComp className="w-3.5 h-3.5 text-base-content/55 shrink-0" />
                    <span className="truncate">{sc.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-base-200 bg-base-200/30 px-3 py-2.5 text-xs flex items-center justify-between gap-2 tabular-nums">
            <span className="text-base-content/60">Unallocated advances</span>
            <strong className="font-semibold text-base-content">
              {formatCurrency(advancesSummary.unallocated_payments_total || 0, false)}
            </strong>
          </div>
        </div>
      </div>

      {/* Modals */}
      <PurchaseOrderModal
        isOpen={poModalOpen}
        onClose={() => setPoModalOpen(false)}
        saving={createPO.isPending}
        onSubmit={handleSavePO}
      />

      <PurchaseInvoiceModal
        isOpen={invModalOpen}
        onClose={() => setInvModalOpen(false)}
        saving={createInv.isPending}
        onSubmit={handleSaveInv}
      />

      <PurchasePaymentModal
        isOpen={Boolean(payModalConfig)}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        defaultSupplierId={payModalConfig?.supplierId ? String(payModalConfig.supplierId) : ""}
        sourceInvoice={payModalConfig?.sourceInvoice || null}
        onClose={() => setPayModalConfig(null)}
        saving={createPay.isPending}
        onSubmit={handleSavePayment}
      />

      <PaymentAllocateModal
        isOpen={Boolean(allocTarget)}
        payment={allocTarget}
        saving={bulkAlloc.isPending}
        onClose={() => setAllocTarget(null)}
        onConfirm={handleBulkAllocate}
      />
    </div>
  );
}
