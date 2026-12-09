import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  CreditCard,
  Plus,
  RefreshCw,
  CheckCircle2,
  FileClock,
  Wallet,
  Building,
  ArrowUpDown,
  ChevronLeft,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllCustomers } from "../hooks/useCustomers.js";
import {
  useCustomerReceipts,
  useCustomerReceiptStats,
} from "../hooks/useCustomerReceipts.js";
import CustomerReceiptModal from "../components/CustomerReceiptModal.jsx";
import CustomerReceiptDetailsModal from "../components/CustomerReceiptDetailsModal.jsx";
import CustomerSearchBar from "../components/CustomerSearchBar.jsx";
import {
  PAYMENT_METHOD_LABELS,
  RECEIPT_STATUS_META,
  extractList,
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
} from "../utils/customerHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function CustomerReceiptsPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [companyFilter, setCompanyFilter] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("receipt_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [createOpen, setCreateOpen] = useState(false);
  const [inspectId, setInspectId] = useState(null);

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);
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

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: custResp } = useAllCustomers({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const customers = useMemo(() => extractList(custResp, ["customers"]), [custResp]);
  const customerOptions = useMemo(
    () => [
      { value: "", label: "All Customers" },
      ...customers.map((c) => ({
        value: String(c.id),
        label: c.display_name,
        badge: c.customer_code,
      })),
    ],
    [customers]
  );

  const queryParams = useMemo(() => {
    const p = {
      page,
      limit,
      search: search.trim() || undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (activeCompanyScope) p.company_id = activeCompanyScope;
    if (customerFilter) p.customer_id = Number(customerFilter);
    if (methodFilter) p.payment_method = methodFilter;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [page, limit, search, sortBy, sortOrder, activeCompanyScope, customerFilter, methodFilter, statusFilter]);

  const statsParams = useMemo(
    () => (activeCompanyScope ? { company_id: activeCompanyScope } : {}),
    [activeCompanyScope]
  );

  const { data: receiptsResp, isLoading, isFetching, refetch } = useCustomerReceipts(queryParams);
  const { data: statsResp } = useCustomerReceiptStats(statsParams);

  const receipts = useMemo(() => extractList(receiptsResp, ["receipts"]), [receiptsResp]);
  const meta = receiptsResp?.meta || { page: 1, limit: 15, total: receipts.length, totalPages: 1 };
  const stats = statsResp?.data || statsResp || {};

  const activeFiltersCount = [
    search.trim(),
    statusFilter,
    methodFilter,
    customerFilter,
    canSelectCompany ? companyFilter : "",
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setMethodFilter("");
    setCustomerFilter("");
    if (canSelectCompany) setCompanyFilter("");
    setPage(1);
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Customers", href: ROUTES.CUSTOMERS },
          { label: "Payments & Receipts" },
        ]}
        title="Customer Payments & Receipts"
        description="Collect customer payments, post draft vouchers to ledger, and allocate amounts across sales invoices."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ChevronLeft}
              onClick={() => navigate(ROUTES.CUSTOMERS)}
            >
              Customers
            </Button>
            <div className="tooltip tooltip-bottom" data-tip="Refresh Receipts">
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
              icon={Plus}
              onClick={() => setCreateOpen(true)}
            >
              Collect Payment
            </Button>
          </div>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">Total Receipts</span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content">
            {stats.total_receipts ?? meta.total ?? receipts.length}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">
            {stats.cancelled_count ?? 0} cancelled
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">Posted</span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-emerald-600">
            {stats.posted_count ?? 0}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Credited in khata</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">Draft Vouchers</span>
            <div className="w-9 h-9 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <FileClock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-amber-600">
            {stats.draft_count ?? 0}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Pending posting</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">Total Collected</span>
            <div className="w-9 h-9 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content font-mono">
            {formatCompactCurrency(stats.total_posted_amount ?? 0)}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Net posted receipts</span>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CustomerSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search receipt no, UTR, cheque no, or customer..."
            className="w-full lg:max-w-xl"
          />

          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="self-end sm:self-center inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-bold px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 cursor-pointer transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset ({activeFiltersCount})</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-base-200/80">
          <div className="flex flex-wrap items-center gap-2">
            <MasterFilterDropdown
              label="Status"
              value={statusFilter}
              options={[
                { value: "", label: "All Statuses" },
                { value: "posted", label: "Posted", dotColor: "bg-emerald-500" },
                { value: "draft", label: "Draft", dotColor: "bg-amber-500" },
                { value: "cancelled", label: "Cancelled", dotColor: "bg-rose-500" },
              ]}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[125px]"
            />

            <MasterFilterDropdown
              label="Method"
              value={methodFilter}
              options={[
                { value: "", label: "All Methods" },
                ...Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => ({
                  value: k,
                  label: v,
                })),
              ]}
              onChange={(v) => {
                setMethodFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[130px]"
            />

            <MasterFilterDropdown
              label="Customer"
              value={customerFilter}
              options={customerOptions}
              onChange={(v) => {
                setCustomerFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[155px]"
              searchable={true}
            />

            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                value={companyFilter}
                options={companyOptions}
                onChange={(v) => {
                  setCompanyFilter(v);
                  setCustomerFilter("");
                  setPage(1);
                }}
                icon={Building}
                minWidth="min-w-[140px]"
                searchable={true}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <MasterFilterDropdown
              label="Sort"
              value={sortBy}
              options={[
                { value: "receipt_date", label: "Receipt Date" },
                { value: "receipt_no", label: "Receipt No" },
                { value: "amount", label: "Amount" },
                { value: "created_at", label: "Created Date" },
              ]}
              onChange={(v) => {
                setSortBy(v);
                setPage(1);
              }}
              icon={ArrowUpDown}
              minWidth="min-w-[130px]"
            />

            <button
              type="button"
              onClick={() => {
                setSortOrder((p) => (p === "asc" ? "desc" : "asc"));
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl text-xs font-semibold border border-base-300 bg-base-100 hover:bg-base-200 cursor-pointer"
            >
              {sortOrder === "asc" ? "↑ ASC" : "↓ DESC"}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <th className="py-3.5 px-4">Receipt No & Date</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Method & Ref</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4 text-right hidden md:table-cell">Allocated / Unalloc</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <span className="loading loading-spinner loading-md text-primary" />
                  </td>
                </tr>
              ) : receipts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-base-content/50">
                    No customer receipts found.
                  </td>
                </tr>
              ) : (
                receipts.map((r) => {
                  const st = RECEIPT_STATUS_META[r.status] || RECEIPT_STATUS_META.posted;
                  return (
                    <tr key={r.id} className="hover:bg-base-200/45 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setInspectId(r.id)}
                          className="font-mono font-bold text-primary hover:underline cursor-pointer block"
                        >
                          {r.receipt_no}
                        </button>
                        <span className="text-[11px] text-base-content/55">
                          {formatDateTime(r.receipt_date)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${r.customer_id}?tab=receipts`)}
                          className="font-bold text-base-content hover:text-primary text-left cursor-pointer"
                        >
                          {r.customer_name || `Customer #${r.customer_id}`}
                        </button>
                        {r.customer_code && (
                          <span className="block text-[11px] font-mono text-base-content/50">
                            {r.customer_code}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-base-content">
                          {PAYMENT_METHOD_LABELS[r.payment_method] || r.payment_method}
                        </span>
                        {(r.reference_no || r.cheque_no) && (
                          <span className="block text-[11px] font-mono text-base-content/55">
                            {r.cheque_no ? `Chq: ${r.cheque_no}` : `Ref: ${r.reference_no}`}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-black text-base-content whitespace-nowrap">
                        {formatCurrency(r.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-right hidden md:table-cell font-mono text-xs whitespace-nowrap">
                        <span className="text-emerald-600 font-semibold block">
                          Alloc: {formatCurrency(r.allocated_amount, false)}
                        </span>
                        <span className="text-[11px] text-amber-600">
                          Open: {formatCurrency(r.unallocated_amount, false)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setInspectId(r.id)}
                        >
                          Inspect / Allocate
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && receipts.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || receipts.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <CustomerReceiptModal
        isOpen={createOpen}
        defaultCompanyId={companyFilter}
        defaultCustomerId={customerFilter}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => refetch()}
      />

      <CustomerReceiptDetailsModal
        isOpen={Boolean(inspectId)}
        receiptId={inspectId}
        onClose={() => setInspectId(null)}
      />
    </div>
  );
}

