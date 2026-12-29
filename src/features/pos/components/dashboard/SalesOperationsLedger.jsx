import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Receipt,
  Plus,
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
  Repeat,
  X,
  Download,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../../common/components/ui/date/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useAllPosRegisters } from "../../hooks/usePosRegisters.js";
import { useOpenPosSessions } from "../../hooks/usePosSessions.js";
import {
  useSales,
  useHoldSale,
  useResumeHeldSale,
  usePostSale,
  useAddSalePayments,
  useCancelSale,
} from "../../hooks/useSales.js";
import { useCreateSalesReturn } from "../../hooks/useSalesReturns.js";
import { useCreateSalesExchange } from "../../hooks/useSalesExchanges.js";
import PosSearchBar from "../PosSearchBar.jsx";
import PosStatusBadge, { SaleTypeBadge } from "../PosStatusBadge.jsx";
import SaleReceiptModal from "../SaleReceiptModal.jsx";
import SalePaymentModal from "../SalePaymentModal.jsx";
import SalesReturnModal from "../SalesReturnModal.jsx";
import SalesExchangeModal from "../SalesExchangeModal.jsx";
import PosConfirmActionModal from "../PosConfirmActionModal.jsx";
import {
  POS_CODE_BADGE_CLASS,
  SALE_STATUSES,
  SALE_TYPES,
  extractList,
  extractMeta,
  extractPosError,
  formatCurrency,
  formatDateTime,
  formatQty,
} from "../../utils/posHelper.js";
import { ROUTES } from "../../../../constants/routes.js";

function getInitials(name = "") {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "WK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function downloadCsv(rows = []) {
  const escapeCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const headers = [
    "Sale Number",
    "Invoice Number",
    "Date",
    "Customer",
    "Phone",
    "Type",
    "Counter",
    "SKUs",
    "Quantity",
    "Grand Total",
    "Paid Amount",
    "Due Amount",
    "Status",
  ];
  const lines = [
    headers.join(","),
    ...rows.map((s) =>
      [
        s.sale_number,
        s.invoice_number || "",
        formatDateTime(s.sale_date),
        s.customer_name_snapshot || "Walk-in Customer",
        s.customer_phone_snapshot || "",
        s.sale_type || "",
        s.register_name || s.location_name || "",
        s.item_count ?? 0,
        s.total_quantity ?? 0,
        s.grand_total ?? 0,
        s.paid_amount ?? 0,
        s.due_amount ?? 0,
        s.status || "",
      ]
        .map(escapeCell)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sales-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Shared filterable Recent Sales & Operations Ledger with full POS modal workflows
 * (Receipt Print, Resume Hold, Collect Payment, Return, Exchange, Cancel) and CSV export.
 */
export default function SalesOperationsLedger({
  title = "Recent Sales & Counter Ledger",
  subtitle = "Search bills, inspect payment settlement, resume holds & trigger returns or exchanges",
  defaultStatusFilter = "",
  controlledStatusFilter,
  onControlledStatusChange,
  defaultOnlyDue = false,
  externalCompanyScope,
  hideCompanyFilter = false,
  externalFromDate,
  externalToDate,
  defaultLimit = 15,
  onMutated,
}) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId &&
    !hideCompanyFilter;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(defaultLimit);
  const [companyFilter, setCompanyFilter] = useState("");
  const [registerFilter, setRegisterFilter] = useState("");
  const [saleTypeFilter, setSaleTypeFilter] = useState("");
  const [localStatusFilter, setLocalStatusFilter] = useState(defaultStatusFilter);
  const [onlyDue, setOnlyDue] = useState(defaultOnlyDue);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("sale_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [receiptTarget, setReceiptTarget] = useState(null);
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [returnSourceSale, setReturnSourceSale] = useState(null);
  const [exchangeSourceSale, setExchangeSourceSale] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const statusFilter =
    controlledStatusFilter !== undefined ? controlledStatusFilter : localStatusFilter;
  const setStatusFilter = (val) => {
    if (onControlledStatusChange) {
      onControlledStatusChange(val);
    } else {
      setLocalStatusFilter(val);
    }
  };

  const activeCompanyScope =
    externalCompanyScope !== undefined
      ? externalCompanyScope
      : canSelectCompany
      ? companyFilter
        ? Number(companyFilter)
        : undefined
      : userCompanyId
      ? Number(userCompanyId)
      : undefined;

  const effectiveFromDate = fromDate || externalFromDate || "";
  const effectiveToDate = toDate || externalToDate || "";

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
      ...(effectiveFromDate ? { from_date: `${effectiveFromDate}T00:00:00.000Z` } : {}),
      ...(effectiveToDate ? { to_date: `${effectiveToDate}T23:59:59.999Z` } : {}),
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
      effectiveFromDate,
      effectiveToDate,
      sortBy,
      sortOrder,
    ]
  );

  const { data: listResp } = useSales(queryParams);
  const rawRows = useMemo(() => extractList(listResp, ["sales"]), [listResp]);
  const rows = useMemo(
    () =>
      onlyDue
        ? rawRows.filter((r) => Number(r.due_amount || 0) > 0 && r.status !== "cancelled")
        : rawRows,
    [rawRows, onlyDue]
  );
  const meta = extractMeta(listResp, page, limit, rows.length);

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
      onMutated?.();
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
      onMutated?.();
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
      onMutated?.();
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
      onMutated?.();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to process exchange"));
    }
  };

  const hasFilters = Boolean(
    search || companyFilter || registerFilter || saleTypeFilter || statusFilter || fromDate || toDate || onlyDue
  );

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-base-300/90 bg-base-100 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] overflow-hidden">
        {/* Top Ledger Header & Filter Bar */}
        <div className="p-4 sm:p-5 border-b border-base-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-base-content font-display">{title}</h3>
              {subtitle && <p className="text-xs text-base-content/55 mt-0.5">{subtitle}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-base-200/60 border border-base-300 cursor-pointer text-xs font-bold">
                <input
                  type="checkbox"
                  checked={onlyDue}
                  onChange={(e) => setOnlyDue(e.target.checked)}
                  className="checkbox checkbox-primary checkbox-xs"
                />
                <span>Due Bills Only</span>
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Download}
                disabled={rows.length === 0}
                onClick={() => {
                  downloadCsv(rows);
                  toast.success("Exported visible sales to CSV");
                }}
              >
                Export CSV
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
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
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200/80">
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

        {/* Transactions Table */}
        {rows.length === 0 ? (
          <div className="p-12 text-center">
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
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/45 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
                <tr>
                  <th className="px-4 py-3 text-left">Sale # / Invoice #</th>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Type &amp; Counter</th>
                  <th className="px-4 py-3 text-right">Qty / Total</th>
                  <th className="px-4 py-3 text-right">Settlement</th>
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

                  const custName = s.customer_name_snapshot || "Walk-in Customer";
                  const totalNum = Number(s.grand_total || 0);
                  const paidNum = Number(s.paid_amount || 0);
                  const paidPct = totalNum > 0 ? Math.min(100, Math.round((paidNum / totalNum) * 100)) : 0;

                  return (
                    <tr key={s.id} className="hover:bg-base-200/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={POS_CODE_BADGE_CLASS}>{s.sale_number}</span>
                        {s.invoice_number && (
                          <div className="font-mono text-[11px] font-semibold text-indigo-600 mt-0.5">
                            {s.invoice_number}
                          </div>
                        )}
                        <div className="text-[11px] text-base-content/50 mt-0.5">
                          {formatDateTime(s.sale_date)}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-primary/10 text-primary border border-primary/20 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                            {getInitials(custName)}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-base-content truncate max-w-[170px]">
                              {custName}
                            </div>
                            <div className="text-xs text-base-content/55 truncate">
                              {s.customer_phone_snapshot || "Walk-in"}
                              {s.customer_code ? ` • ${s.customer_code}` : ""}
                            </div>
                          </div>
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
                        <div className="w-20 h-1 rounded-full bg-base-300 overflow-hidden ml-auto mt-1">
                          <div
                            className={`h-full rounded-full ${
                              paidPct >= 100 ? "bg-emerald-500" : "bg-amber-500"
                            }`}
                            style={{ width: `${paidPct}%` }}
                          />
                        </div>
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
        )}
      </div>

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
        loading={holdMutation.isPending || postMutation.isPending || cancelMutation.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
