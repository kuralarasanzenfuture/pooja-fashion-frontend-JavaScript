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
import { useAllSuppliers } from "../hooks/useSuppliers.js";
import {
  useSupplierTransactions,
  useCreateSupplierTransaction,
  useReverseSupplierTransaction,
} from "../hooks/useSupplierTransactions.js";
import SupplierSearchBar from "../components/SupplierSearchBar.jsx";
import SupplierTransactionModal from "../components/SupplierTransactionModal.jsx";
import SupplierTransactionReverseModal from "../components/SupplierTransactionReverseModal.jsx";
import {
  SUPPLIER_TX_META,
  extractList,
  extractSupplierError,
  formatCurrency,
  formatDateTime,
} from "../utils/supplierHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function SupplierTransactionsPage({ historyMode = false }) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [companyFilter, setCompanyFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const defaultTypeFilter = historyMode ? "purchase" : "";
  const [typeFilter, setTypeFilter] = useState(defaultTypeFilter);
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

  const { data: supResp } = useAllSuppliers({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const suppliers = useMemo(() => extractList(supResp, ["suppliers"]), [supResp]);
  const supplierOptions = useMemo(
    () => [
      { value: "", label: "All Suppliers" },
      ...suppliers.map((s) => ({
        value: String(s.id),
        label: s.display_name || s.supplier_name,
        badge: s.supplier_code,
      })),
    ],
    [suppliers]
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
    if (supplierFilter) p.supplier_id = Number(supplierFilter);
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
    supplierFilter,
    typeFilter,
    fromDate,
    toDate,
  ]);

  const { data: txResp, isLoading, isFetching, refetch } = useSupplierTransactions(queryParams);
  const createMut = useCreateSupplierTransaction();
  const reverseMut = useReverseSupplierTransaction();

  const transactions = useMemo(() => extractList(txResp, ["transactions"]), [txResp]);
  const meta = txResp?.meta || { page: 1, limit: 15, total: transactions.length, totalPages: 1 };

  const activeFiltersCount = [
    search.trim(),
    supplierFilter,
    canSelectCompany ? companyFilter : "",
    typeFilter !== defaultTypeFilter ? typeFilter : "",
    fromDate,
    toDate,
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setSupplierFilter("");
    if (canSelectCompany) setCompanyFilter("");
    setTypeFilter(defaultTypeFilter);
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const handleCreate = async (payload) => {
    try {
      await createMut.mutateAsync(payload);
      toast.success("Supplier ledger transaction posted.");
      refetch();
      return true;
    } catch (err) {
      toast.error(extractSupplierError(err, "Failed to post ledger entry."));
      return false;
    }
  };

  const handleConfirmReverse = async (data) => {
    if (!reverseTarget) return;
    try {
      await reverseMut.mutateAsync({ id: reverseTarget.id, data });
      toast.success(`Reversed entry ${reverseTarget.transaction_no}.`);
      setReverseTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractSupplierError(err, "Failed to reverse transaction."));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Suppliers", href: ROUTES.SUPPLIERS },
          { label: historyMode ? "Purchase History" : "Supplier Transactions" },
        ]}
        title={historyMode ? "Supplier Purchase History" : "Supplier Ledger & Journals"}
        description={
          historyMode
            ? "Purchase bills, weaver inward credits, and debit/credit notes recorded across suppliers."
            : "Audit-safe chronological ledger of purchases, payments, purchase returns, and debit/credit adjustments."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ChevronLeft}
              onClick={() => navigate(ROUTES.SUPPLIERS)}
            >
              Suppliers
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
          <SupplierSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by txn no, ref bill no, supplier, or narration..."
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
                ...Object.entries(SUPPLIER_TX_META).map(([k, v]) => ({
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
              label="Supplier"
              value={supplierFilter}
              options={supplierOptions}
              onChange={(v) => {
                setSupplierFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[165px]"
              searchable={true}
            />

            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                value={companyFilter}
                options={companyOptions}
                onChange={(v) => {
                  setCompanyFilter(v);
                  setSupplierFilter("");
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
                { value: "credit_amount", label: "Credit Amount" },
                { value: "debit_amount", label: "Debit Amount" },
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
                <th className="py-3.5 px-4">Date & Voucher</th>
                <th className="py-3.5 px-4">Supplier</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Reference & Narration</th>
                <th className="py-3.5 px-4 text-right">Credit (Payable +)</th>
                <th className="py-3.5 px-4 text-right">Debit (Paid -)</th>
                <th className="py-3.5 px-4 text-right">Action</th>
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
                    {historyMode ? (
                      <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    ) : (
                      <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    )}
                    <p className="font-semibold">No ledger transactions found</p>
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const typeMeta = SUPPLIER_TX_META[tx.transaction_type] || {
                    label: tx.transaction_type,
                    badge: "bg-base-200 text-base-content",
                  };
                  const isReversal = tx.reference_type === "transaction_reversal";
                  return (
                    <tr key={tx.id} className="hover:bg-base-200/45 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-xs text-primary">
                          {tx.transaction_no}
                        </div>
                        <div className="text-[11px] text-base-content/55">
                          {formatDateTime(tx.transaction_date || tx.created_at)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/suppliers/${tx.supplier_id}`)}
                          className="font-bold text-base-content hover:text-primary text-left cursor-pointer block"
                        >
                          {tx.supplier_name || `Supplier #${tx.supplier_id}`}
                        </button>
                        <span className="font-mono text-[11px] text-base-content/55">
                          {tx.supplier_code}
                          {tx.branch_name ? ` • ${tx.branch_name}` : ""}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeMeta.badge}`}
                        >
                          {typeMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-[260px]">
                        {tx.reference_no && (
                          <span className="font-mono text-[11px] font-bold text-base-content block">
                            Ref: {tx.reference_no}
                          </span>
                        )}
                        <span className="text-xs text-base-content/70 line-clamp-2">
                          {tx.description || "—"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                        {Number(tx.credit_amount || 0) > 0
                          ? formatCurrency(tx.credit_amount)
                          : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {Number(tx.debit_amount || 0) > 0 ? formatCurrency(tx.debit_amount) : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {!isReversal && (
                          <div className="tooltip tooltip-left" data-tip="Post Reversal">
                            <button
                              type="button"
                              onClick={() => setReverseTarget(tx)}
                              className="p-1.5 rounded-xl hover:bg-amber-500/15 text-base-content/55 hover:text-amber-600 cursor-pointer"
                              aria-label="Reverse entry"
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

      <SupplierTransactionModal
        isOpen={createOpen}
        defaultCompanyId={companyFilter}
        defaultSupplierId={supplierFilter}
        saving={createMut.isPending}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
      />

      <SupplierTransactionReverseModal
        isOpen={Boolean(reverseTarget)}
        transaction={reverseTarget}
        reversing={reverseMut.isPending}
        onClose={() => setReverseTarget(null)}
        onConfirm={handleConfirmReverse}
      />
    </div>
  );
}

