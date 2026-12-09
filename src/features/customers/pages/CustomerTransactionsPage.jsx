import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Plus,
  RefreshCw,
  Building,
  RotateCcw,
  ArrowUpDown,
  ChevronLeft,
  X,
  ShoppingBag,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllCustomers } from "../hooks/useCustomers.js";
import {
  useCustomerTransactions,
  useReverseCustomerTransaction,
} from "../hooks/useCustomerTransactions.js";
import CustomerTransactionModal from "../components/CustomerTransactionModal.jsx";
import CustomerTransactionReverseModal from "../components/CustomerTransactionReverseModal.jsx";
import CustomerSearchBar from "../components/CustomerSearchBar.jsx";
import {
  TRANSACTION_TYPE_META,
  extractList,
  extractCustomerError,
  formatCurrency,
  formatDateTime,
} from "../utils/customerHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function CustomerTransactionsPage({ historyMode = false }) {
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
  const [typeFilter, setTypeFilter] = useState(historyMode ? "sale" : "");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("transaction_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [createOpen, setCreateOpen] = useState(false);
  const [reverseTarget, setReverseTarget] = useState(null);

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
    if (typeFilter) p.transaction_type = typeFilter;
    if (fromDate) p.from_date = fromDate;
    if (toDate) p.to_date = `${toDate}T23:59:59.999Z`;
    return p;
  }, [
    page,
    limit,
    search,
    sortBy,
    sortOrder,
    activeCompanyScope,
    customerFilter,
    typeFilter,
    fromDate,
    toDate,
  ]);

  const { data: txResp, isLoading, isFetching, refetch } = useCustomerTransactions(queryParams);
  const reverseMut = useReverseCustomerTransaction();

  const transactions = useMemo(() => extractList(txResp, ["transactions"]), [txResp]);
  const meta = txResp?.meta || { page: 1, limit: 15, total: transactions.length, totalPages: 1 };

  const defaultTypeFilter = historyMode ? "sale" : "";
  const activeFiltersCount = [
    search.trim(),
    customerFilter,
    canSelectCompany ? companyFilter : "",
    typeFilter !== defaultTypeFilter ? typeFilter : "",
    fromDate,
    toDate,
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setCustomerFilter("");
    if (canSelectCompany) setCompanyFilter("");
    setTypeFilter(defaultTypeFilter);
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const handleConfirmReverse = async (data) => {
    if (!reverseTarget) return;
    try {
      await reverseMut.mutateAsync({ id: reverseTarget.id, data });
      toast.success(`Reversed entry ${reverseTarget.transaction_no}.`);
      setReverseTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to reverse transaction."));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Customers", href: ROUTES.CUSTOMERS },
          { label: historyMode ? "Purchase History" : "Ledger Transactions" },
        ]}
        title={historyMode ? "Customer Purchase & Activity History" : "Customer Ledger Transactions"}
        description={
          historyMode
            ? "Track customer sales invoices, returns, and bill payments recorded in the khata ledger."
            : "Immutable chronological debit and credit entries computing live customer receivable balances."
        }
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
            <div className="tooltip tooltip-bottom" data-tip="Refresh Ledger">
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
              Post Ledger Entry
            </Button>
          </div>
        }
      />

      {/* Filter Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CustomerSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by txn no, ref no, customer, or description..."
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
              label="Entry Type"
              value={typeFilter}
              options={[
                { value: "", label: "All Types" },
                ...Object.entries(TRANSACTION_TYPE_META).map(([k, v]) => ({
                  value: k,
                  label: v.label,
                })),
              ]}
              onChange={(v) => {
                setTypeFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[140px]"
            />

            <MasterFilterDropdown
              label="Customer"
              value={customerFilter}
              options={customerOptions}
              onChange={(v) => {
                setCustomerFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[160px]"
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
                minWidth="min-w-[145px]"
                searchable={true}
              />
            )}

            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl border border-base-300 bg-base-100 text-xs font-medium"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl border border-base-300 bg-base-100 text-xs font-medium"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <MasterFilterDropdown
              label="Sort"
              value={sortBy}
              options={[
                { value: "transaction_date", label: "Transaction Date" },
                { value: "transaction_no", label: "Transaction No" },
                { value: "debit_amount", label: "Debit Amount" },
                { value: "credit_amount", label: "Credit Amount" },
                { value: "created_at", label: "Created At" },
              ]}
              onChange={(v) => {
                setSortBy(v);
                setPage(1);
              }}
              icon={ArrowUpDown}
              minWidth="min-w-[140px]"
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
                <th className="py-3.5 px-4">Txn No & Date</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Type & Narration</th>
                <th className="py-3.5 px-4 hidden md:table-cell">Branch / Ref</th>
                <th className="py-3.5 px-4 text-right">Debit (+)</th>
                <th className="py-3.5 px-4 text-right">Credit (-)</th>
                <th className="py-3.5 px-4 text-right w-20">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <span className="loading loading-spinner loading-md text-primary" />
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-base-content/50">
                    <div className="flex flex-col items-center gap-2">
                      {historyMode ? (
                        <ShoppingBag className="w-8 h-8 text-base-content/30" />
                      ) : (
                        <BookOpen className="w-8 h-8 text-base-content/30" />
                      )}
                      <p className="font-semibold text-sm">
                        {historyMode
                          ? "No sales or purchase activity recorded yet"
                          : "No ledger transactions match the filters"}
                      </p>
                      <p className="text-xs text-base-content/45">
                        {historyMode
                          ? "Switch entry filter to All Types or post a ledger entry to inspect customer activity."
                          : "Post an opening balance, debit/credit note, or collect a customer payment receipt."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const cfg = TRANSACTION_TYPE_META[tx.transaction_type] || {
                    label: tx.transaction_type,
                    badge: "bg-base-200 text-base-content",
                  };
                  const isReversal = tx.reference_type === "customer_transaction_reversal";
                  return (
                    <tr key={tx.id} className="hover:bg-base-200/45 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-primary block">
                          {tx.transaction_no}
                        </span>
                        <span className="text-[11px] text-base-content/55">
                          {formatDateTime(tx.transaction_date)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${tx.customer_id}?tab=statement`)}
                          className="font-bold text-base-content hover:text-primary text-left cursor-pointer"
                        >
                          {tx.customer_name || `Customer #${tx.customer_id}`}
                        </button>
                        {tx.customer_code && (
                          <span className="block text-[11px] font-mono text-base-content/50">
                            {tx.customer_code}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${cfg.badge}`}
                        >
                          {cfg.label}
                        </span>
                        {tx.description && (
                          <p className="text-xs text-base-content/75 mt-1 max-w-xs truncate">
                            {tx.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell text-xs">
                        {tx.reference_no && (
                          <span className="font-mono text-base-content/80 block">
                            Ref: {tx.reference_no}
                          </span>
                        )}
                        {tx.branch_name && (
                          <span className="text-[11px] text-base-content/55">{tx.branch_name}</span>
                        )}
                        {!tx.reference_no && !tx.branch_name && "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 whitespace-nowrap">
                        {Number(tx.debit_amount) > 0 ? formatCurrency(tx.debit_amount) : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 whitespace-nowrap">
                        {Number(tx.credit_amount) > 0 ? formatCurrency(tx.credit_amount) : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {!isReversal && (
                          <div className="tooltip tooltip-left" data-tip="Post Reversal">
                            <button
                              type="button"
                              onClick={() => setReverseTarget(tx)}
                              className="p-1.5 rounded-xl hover:bg-amber-500/10 text-base-content/55 hover:text-amber-600 cursor-pointer"
                              aria-label="Reverse transaction"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && transactions.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || transactions.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <CustomerTransactionModal
        isOpen={createOpen}
        defaultCompanyId={companyFilter}
        defaultCustomerId={customerFilter}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => refetch()}
      />

      <CustomerTransactionReverseModal
        isOpen={Boolean(reverseTarget)}
        transaction={reverseTarget}
        isReversing={reverseMut.isPending}
        onClose={() => setReverseTarget(null)}
        onConfirm={handleConfirmReverse}
      />
    </div>
  );
}

