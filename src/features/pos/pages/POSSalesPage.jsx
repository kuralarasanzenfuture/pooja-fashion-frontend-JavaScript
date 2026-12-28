import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  Receipt,
  Plus,
  RefreshCw,
  Building,
  ArrowUpDown,
  Eye,
  Play,
  PauseCircle,
  CheckCircle2,
  Wallet,
  XCircle,
  RotateCcw,
  Monitor,
  CreditCard,
  Repeat,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllPosRegisters, usePosRegisterStats } from "../hooks/usePosRegisters.js";
import { useOpenPosSessions } from "../hooks/usePosSessions.js";
import {
  useSales,
  useSaleStats,
  useHoldSale,
  useResumeHeldSale,
  usePostSale,
  useAddSalePayments,
  useCancelSale,
} from "../hooks/useSales.js";
import { useCreateSalesReturn } from "../hooks/useSalesReturns.js";
import { useCreateSalesExchange } from "../hooks/useSalesExchanges.js";
import PosSearchBar from "../components/PosSearchBar.jsx";
import PosStatusBadge, { SaleTypeBadge } from "../components/PosStatusBadge.jsx";
import SaleReceiptModal from "../components/SaleReceiptModal.jsx";
import SalePaymentModal from "../components/SalePaymentModal.jsx";
import SalesReturnModal from "../components/SalesReturnModal.jsx";
import SalesExchangeModal from "../components/SalesExchangeModal.jsx";
import PosConfirmActionModal from "../components/PosConfirmActionModal.jsx";
import {
  POS_CODE_BADGE_CLASS,
  SALE_STATUSES,
  SALE_TYPES,
  extractEntity,
  extractList,
  extractMeta,
  extractPosError,
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatQty,
} from "../utils/posHelper.js";
import { ROUTES } from "../../../constants/routes.js";

const MODE_HEADER = {
  dashboard: {
    title: "POS & Sales Operations",
    subtitle: "Monitor counter revenue, cash collections, customer dues, held carts & billing history",
    icon: TrendingUp,
    accent: "indigo",
  },
  all: {
    title: "Sales Bills & Tax Invoices",
    subtitle: "Inspect POS receipts & GST invoices, print customer copies, collect dues or trigger returns",
    icon: Receipt,
    accent: "indigo",
  },
  hold: {
    title: "Held POS Bills Queue",
    subtitle: "Parked customer carts ready to resume back into the billing counter or post immediately",
    icon: PauseCircle,
    accent: "amber",
  },
  draft: {
    title: "Draft Bills & Estimates",
    subtitle: "Unposted draft quotations and pending counter bills before inventory deduction",
    icon: Receipt,
    accent: "sky",
  },
  payments: {
    title: "Sales Due & Collection Desk",
    subtitle: "Collect balance payments via Cash, UPI, Card or Bank Transfer against customer invoices",
    icon: Wallet,
    accent: "emerald",
  },
  cancelled: {
    title: "Cancelled Sales Ledger",
    subtitle: "Voided POS bills & invoices with stock reversal and audit reasons",
    icon: XCircle,
    accent: "rose",
  },
};

export default function POSSalesPage({ presetMode = "dashboard" }) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const headerCfg = MODE_HEADER[presetMode] || MODE_HEADER.all;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [companyFilter, setCompanyFilter] = useState("");
  const [registerFilter, setRegisterFilter] = useState("");
  const [saleTypeFilter, setSaleTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState(
    presetMode === "hold"
      ? SALE_STATUSES.HELD
      : presetMode === "draft"
      ? SALE_STATUSES.DRAFT
      : presetMode === "cancelled"
      ? SALE_STATUSES.CANCELLED
      : ""
  );
  const [onlyDue, setOnlyDue] = useState(presetMode === "payments");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("sale_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [receiptTarget, setReceiptTarget] = useState(null);
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [returnSourceSale, setReturnSourceSale] = useState(null);
  const [exchangeSourceSale, setExchangeSourceSale] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type, sale }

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
    () => [
      { value: "", label: "All Companies" },
      ...extractList(companiesResp, ["companies"]).map((c) => ({
        value: String(c.id),
        label:
          c.companyName ||
          c.company_name ||
          c.displayName ||
          c.legalName ||
          c.name ||
          `Company #${c.id}`,
        badge: c.companyCode || c.company_code || undefined,
      })),
    ],
    [companiesResp]
  );

  const { data: regResp } = useAllPosRegisters({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const registerOptions = useMemo(
    () => [
      { value: "", label: "All Counters" },
      ...extractList(regResp).map((r) => ({
        value: String(r.id),
        label: `${r.register_name} (${r.register_code})`,
      })),
    ],
    [regResp]
  );

  const { data: openSesResp } = useOpenPosSessions({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const firstOpenSession = useMemo(
    () => extractList(openSesResp, ["sessions"])[0] || null,
    [openSesResp]
  );

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(registerFilter ? { pos_register_id: Number(registerFilter) } : {}),
      ...(saleTypeFilter ? { sale_type: saleTypeFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(fromDate ? { from_date: `${fromDate}T00:00:00.000Z` } : {}),
      ...(toDate ? { to_date: `${toDate}T23:59:59.999Z` } : {}),
      sort_by: sortBy,
      sort_order: sortOrder,
    }),
    [
      page,
      limit,
      search,
      activeCompanyScope,
      registerFilter,
      saleTypeFilter,
      statusFilter,
      fromDate,
      toDate,
      sortBy,
      sortOrder,
    ]
  );

  const { data: listResp, isFetching, refetch } = useSales(queryParams);
  const { data: statsResp, refetch: refetchStats } = useSaleStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const { data: regStatsResp } = usePosRegisterStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });

  const rawRows = useMemo(() => extractList(listResp, ["sales"]), [listResp]);
  const rows = useMemo(
    () => (onlyDue ? rawRows.filter((r) => Number(r.due_amount || 0) > 0 && r.status !== "cancelled") : rawRows),
    [rawRows, onlyDue]
  );
  const meta = extractMeta(listResp, page, limit, rows.length);
  const stats = extractEntity(statsResp) || {};
  const regStats = extractEntity(regStatsResp) || {};

  const holdMutation = useHoldSale();
  const resumeMutation = useResumeHeldSale();
  const postMutation = usePostSale();
  const addPaymentsMutation = useAddSalePayments();
  const cancelMutation = useCancelSale();
  const createReturnMutation = useCreateSalesReturn();
  const createExchangeMutation = useCreateSalesExchange();

  const handleResumeInPos = async (sale) => {
    try {
      if (sale.status === SALE_STATUSES.HELD) {
        await resumeMutation.mutateAsync(sale.id);
      }
      navigate(`${ROUTES.BILLING}?view=new&resumeId=${sale.id}`);
    } catch (err) {
      toast.error(extractPosError(err, "Could not resume held bill"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, sale } = confirmAction;
    try {
      if (type === "hold") {
        await holdMutation.mutateAsync(sale.id);
        toast.success(`${sale.sale_number} moved to Held Bills`);
      } else if (type === "post") {
        await postMutation.mutateAsync({
          id: sale.id,
          data: {
            ...(firstOpenSession?.id ? { pos_session_id: Number(firstOpenSession.id) } : {}),
          },
        });
        toast.success(`${sale.sale_number} finalized & stock deducted`);
      } else if (type === "cancel") {
        await cancelMutation.mutateAsync({ id: sale.id, data: {} });
        toast.success(`${sale.sale_number} cancelled`);
      }
      setConfirmAction(null);
      refetchStats();
    } catch (err) {
      toast.error(extractPosError(err, "Bill action failed"));
    }
  };

  const handleSavePayment = async ({ id, data }, done) => {
    try {
      await addPaymentsMutation.mutateAsync({ id, data });
      toast.success("Payment collected & bill balance updated");
      setPaymentTarget(null);
      done?.();
      refetchStats();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to collect payment"));
    }
  };

  const handleSaveReturn = async (payload, done) => {
    try {
      await createReturnMutation.mutateAsync(payload);
      toast.success("Sales return recorded");
      setReturnSourceSale(null);
      done?.();
      refetchStats();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to process return"));
    }
  };

  const handleSaveExchange = async (payload, done) => {
    try {
      await createExchangeMutation.mutateAsync(payload);
      toast.success("Sales exchange recorded");
      setExchangeSourceSale(null);
      done?.();
      refetchStats();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to process exchange"));
    }
  };

  const hasFilters = Boolean(
    search || companyFilter || registerFilter || saleTypeFilter || statusFilter || fromDate || toDate || onlyDue
  );

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title={headerCfg.title}
        subtitle={headerCfg.subtitle}
        icon={headerCfg.icon}
        accent={headerCfg.accent}
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => {
                refetch();
                refetchStats();
              }}
            />
            <Button
              variant="outline"
              size="sm"
              icon={Monitor}
              onClick={() => navigate(ROUTES.POS_SESSIONS)}
            >
              Counters & Shifts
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
              New POS Sale
            </Button>
          </div>
        }
      />

      {/* Quick Operations Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { label: "Fast POS Counter", path: `${ROUTES.BILLING}?view=new`, icon: Receipt },
          { label: "All Bills", path: `${ROUTES.BILLING}?view=invoices`, key: "all", icon: TrendingUp },
          {
            label: `Held Queue (${stats.held_count ?? 0})`,
            path: `${ROUTES.BILLING}?view=hold`,
            key: "hold",
            icon: PauseCircle,
          },
          {
            label: `Drafts (${stats.draft_count ?? 0})`,
            path: `${ROUTES.BILLING}?view=quotations`,
            key: "draft",
            icon: Receipt,
          },
          { label: "Due Collection", path: ROUTES.SALES_PAYMENTS, key: "payments", icon: Wallet },
          { label: "Returns", path: ROUTES.SALES_RETURNS, icon: RotateCcw },
          { label: "Exchanges", path: ROUTES.SALES_EXCHANGES, icon: Repeat },
        ].map((chip) => {
          const active = chip.key && chip.key === presetMode;
          const IconComp = chip.icon;
          return (
            <button
              key={chip.path}
              type="button"
              onClick={() => navigate(chip.path)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition-all ${
                active
                  ? "bg-primary text-primary-content border-primary shadow-sm"
                  : "bg-base-100 text-base-content/75 border-base-300 hover:border-indigo-400/60"
              }`}
            >
              <IconComp className="w-3.5 h-3.5" />
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Billed Volume
          </span>
          <div className="text-2xl font-black text-primary mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_billed_amount ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">
            {stats.posted_count ?? 0} posted • {stats.total_sales ?? 0} total bills
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Collected Amount
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_collected_amount ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">Received across all tenders</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Customer Balance Due
          </span>
          <div className="text-2xl font-black text-rose-600 mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_due_amount ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">Pending credit receivables</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Counters & Held Carts
          </span>
          <div className="text-2xl font-black text-indigo-600 mt-1 tabular-nums">
            {regStats.open_sessions_count ?? 0} Open / {stats.held_count ?? 0} Held
          </div>
          <span className="text-xs text-base-content/50">
            {stats.partially_returned_count ?? 0} partial ret • {stats.returned_count ?? 0} returned
          </span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PosSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            onClear={() => {
              setSearch("");
              setPage(1);
            }}
            placeholder="Search bill #, invoice #, customer name or phone... (Press /)"
            className="w-full lg:max-w-xl"
          />

          <label className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-base-200/60 border border-base-300 cursor-pointer text-xs font-bold">
            <input
              type="checkbox"
              checked={onlyDue}
              onChange={(e) => setOnlyDue(e.target.checked)}
              className="checkbox checkbox-primary checkbox-xs"
            />
            <span>Due Bills Only</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200">
          <MasterFilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Statuses" },
              { value: SALE_STATUSES.POSTED, label: "Posted" },
              { value: SALE_STATUSES.HELD, label: "On Hold" },
              { value: SALE_STATUSES.DRAFT, label: "Draft" },
              { value: SALE_STATUSES.PARTIALLY_RETURNED, label: "Partially Returned" },
              { value: SALE_STATUSES.RETURNED, label: "Returned" },
              { value: SALE_STATUSES.CANCELLED, label: "Cancelled" },
            ]}
          />

          <MasterFilterDropdown
            label="Bill Type"
            value={saleTypeFilter}
            onChange={(val) => {
              setSaleTypeFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Types" },
              { value: SALE_TYPES.POS, label: "POS Receipt" },
              { value: SALE_TYPES.INVOICE, label: "Tax Invoice" },
            ]}
          />

          <MasterFilterDropdown
            label="Counter"
            icon={Monitor}
            value={registerFilter}
            onChange={(val) => {
              setRegisterFilter(val);
              setPage(1);
            }}
            options={registerOptions}
            searchable
          />

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setRegisterFilter("");
                setPage(1);
              }}
              options={companyOptions}
            />
          )}

          <DateRangePicker
            fromDate={fromDate}
            toDate={toDate}
            onChange={({ fromDate: nextFrom, toDate: nextTo }) => {
              setFromDate(nextFrom);
              setToDate(nextTo);
              setPage(1);
            }}
            placeholder="Sale Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "sale_date")}
            options={[
              { value: "sale_date", label: "Sale Date" },
              { value: "sale_number", label: "Sale No" },
              { value: "grand_total", label: "Grand Total" },
              { value: "due_amount", label: "Due Amount" },
              { value: "status", label: "Status" },
            ]}
          />

          <button
            type="button"
            onClick={() => setSortOrder((p) => (p === "asc" ? "desc" : "asc"))}
            className="px-3 py-1.5 rounded-xl border border-base-300 bg-base-100 text-xs font-bold hover:bg-base-200 cursor-pointer"
          >
            {sortOrder === "asc" ? "↑ ASC" : "↓ DESC"}
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCompanyFilter("");
                setRegisterFilter("");
                setSaleTypeFilter("");
                setStatusFilter("");
                setOnlyDue(false);
                setFromDate("");
                setToDate("");
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Receipt className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No sales records found</h4>
          <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
            Launch the Fast POS Terminal to scan barcodes, create GST bills, hold carts or settle split payments.
          </p>
          <Button
            className="mt-4"
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => navigate(`${ROUTES.BILLING}?view=new`)}
          >
            Open POS Terminal
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Sale # / Invoice #</th>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Type & Counter</th>
                  <th className="px-4 py-3 text-right">Qty / Total</th>
                  <th className="px-4 py-3 text-right">Paid / Due</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Bill Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((s) => {
                  const isDraft = s.status === SALE_STATUSES.DRAFT;
                  const isHeld = s.status === SALE_STATUSES.HELD;
                  const isPostedOrPartial =
                    s.status === SALE_STATUSES.POSTED ||
                    s.status === SALE_STATUSES.PARTIALLY_RETURNED;
                  const canCollect = isPostedOrPartial && Number(s.due_amount || 0) > 0;
                  const canCancel =
                    s.status === SALE_STATUSES.DRAFT ||
                    s.status === SALE_STATUSES.HELD ||
                    s.status === SALE_STATUSES.POSTED;

                  return (
                    <tr key={s.id} className="hover:bg-base-200/35 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={POS_CODE_BADGE_CLASS}>{s.sale_number}</span>
                        {s.invoice_number && (
                          <div className="font-mono text-[11px] font-semibold text-indigo-600 mt-0.5">
                            {s.invoice_number}
                          </div>
                        )}
                        <div className="text-[11px] text-base-content/55 mt-0.5">
                          {formatDateTime(s.sale_date)}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-bold text-base-content">
                          {s.customer_name_snapshot || "Walk-in Customer"}
                        </div>
                        <div className="text-xs text-base-content/55">
                          {s.customer_phone_snapshot || "Walk-in"}
                          {s.customer_code ? ` • ${s.customer_code}` : ""}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-xs">
                        <div className="mb-1">
                          <SaleTypeBadge saleType={s.sale_type} />
                        </div>
                        <div className="text-base-content/60">
                          {s.register_name || s.location_name || "Counter"}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        <div className="font-black text-base-content">
                          {formatCurrency(s.grand_total)}
                        </div>
                        <div className="text-xs text-base-content/55">
                          {s.item_count} SKUs ({formatQty(s.total_quantity)})
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums text-xs">
                        <div className="font-bold text-emerald-600">
                          Paid: {formatCurrency(s.paid_amount)}
                        </div>
                        {Number(s.due_amount || 0) > 0 && (
                          <div className="font-extrabold text-rose-600 mt-0.5">
                            Due: {formatCurrency(s.due_amount)}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <PosStatusBadge status={s.status} />
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="tooltip tooltip-left" data-tip="View & Print Bill">
                            <button
                              type="button"
                              onClick={() => setReceiptTarget(s)}
                              className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer"
                              aria-label="View & Print Bill"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>

                          {(isHeld || isDraft) && (
                            <div
                              className="tooltip tooltip-left tooltip-primary"
                              data-tip="Load into POS Terminal"
                            >
                              <button
                                type="button"
                                onClick={() => handleResumeInPos(s)}
                                className="px-2.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-700 hover:bg-indigo-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                aria-label="Load into POS Terminal"
                              >
                                <Play className="w-3.5 h-3.5" />
                                Resume
                              </button>
                            </div>
                          )}

                          {isDraft && (
                            <>
                              <div className="tooltip tooltip-left" data-tip="Park as Held Bill">
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "hold", sale: s })}
                                  className="p-2 rounded-xl hover:bg-amber-500/10 text-amber-600 cursor-pointer"
                                  aria-label="Park as Held Bill"
                                >
                                  <PauseCircle className="w-4 h-4" />
                                </button>
                              </div>
                              <div
                                className="tooltip tooltip-left tooltip-primary"
                                data-tip="Finalize & Post Bill"
                              >
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: "post", sale: s })}
                                  className="p-2 rounded-xl hover:bg-emerald-500/10 text-emerald-600 cursor-pointer"
                                  aria-label="Finalize & Post Bill"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                              </div>
                            </>
                          )}

                          {canCollect && (
                            <div
                              className="tooltip tooltip-left tooltip-primary"
                              data-tip="Collect Due Payment"
                            >
                              <button
                                type="button"
                                onClick={() => setPaymentTarget(s)}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                aria-label="Collect Due Payment"
                              >
                                <Wallet className="w-3.5 h-3.5" />
                                Pay
                              </button>
                            </div>
                          )}

                          {isPostedOrPartial && (
                            <>
                              <div className="tooltip tooltip-left" data-tip="Process Item Return">
                                <button
                                  type="button"
                                  onClick={() => setReturnSourceSale(s)}
                                  className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-600 cursor-pointer"
                                  aria-label="Process Item Return"
                                >
                                  <RotateCcw className="w-4 h-4" />
                                </button>
                              </div>
                              <div className="tooltip tooltip-left" data-tip="Exchange Items">
                                <button
                                  type="button"
                                  onClick={() => setExchangeSourceSale(s)}
                                  className="p-2 rounded-xl hover:bg-indigo-500/10 text-indigo-600 cursor-pointer"
                                  aria-label="Exchange Items"
                                >
                                  <Repeat className="w-4 h-4" />
                                </button>
                              </div>
                            </>
                          )}

                          {canCancel && (
                            <div
                              className="tooltip tooltip-left tooltip-error"
                              data-tip="Cancel / Void Sale"
                            >
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "cancel", sale: s })}
                                className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                                aria-label="Cancel Sale"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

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

      <SaleReceiptModal
        key={receiptTarget?.id || "closed"}
        isOpen={Boolean(receiptTarget)}
        saleId={receiptTarget?.id}
        initialSale={receiptTarget}
        onClose={() => setReceiptTarget(null)}
        onAddPayment={(sale) => setPaymentTarget(sale)}
        onCreateReturn={(sale) => setReturnSourceSale(sale)}
        onCreateExchange={(sale) => setExchangeSourceSale(sale)}
      />

      <SalePaymentModal
        isOpen={Boolean(paymentTarget)}
        sale={paymentTarget}
        activeSessionId={firstOpenSession?.id ? String(firstOpenSession.id) : ""}
        saving={addPaymentsMutation.isPending}
        onClose={() => setPaymentTarget(null)}
        onSubmit={handleSavePayment}
      />

      <SalesReturnModal
        isOpen={Boolean(returnSourceSale)}
        sourceSale={returnSourceSale}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createReturnMutation.isPending}
        onClose={() => setReturnSourceSale(null)}
        onSubmit={handleSaveReturn}
      />

      <SalesExchangeModal
        isOpen={Boolean(exchangeSourceSale)}
        sourceSale={exchangeSourceSale}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createExchangeMutation.isPending}
        onClose={() => setExchangeSourceSale(null)}
        onSubmit={handleSaveExchange}
      />

      <PosConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === "hold"
            ? "Park Bill on Hold"
            : confirmAction?.type === "post"
            ? "Finalize & Post Sale"
            : "Cancel / Void Sale Bill"
        }
        description={
          confirmAction?.type === "hold"
            ? `Park ${confirmAction?.sale?.sale_number} in Held Bills?`
            : confirmAction?.type === "post"
            ? `Post ${confirmAction?.sale?.sale_number}, deduct inventory & update customer ledger?`
            : `Void ${confirmAction?.sale?.sale_number}? If already posted, inventory and customer ledger balances reverse automatically.`
        }
        highlightCode={confirmAction?.sale?.sale_number}
        confirmLabel={
          confirmAction?.type === "hold"
            ? "Park Bill"
            : confirmAction?.type === "post"
            ? "Post Sale"
            : "Void Sale"
        }
        tone={confirmAction?.type === "cancel" ? "danger" : "success"}
        loading={
          holdMutation.isPending || postMutation.isPending || cancelMutation.isPending
        }
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
