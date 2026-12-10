import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Banknote,
  Plus,
  RefreshCw,
  Building,
  RotateCcw,
  ArrowUpDown,
  ChevronLeft,
  X,
  Wallet,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllSuppliers, useSupplierStats } from "../hooks/useSuppliers.js";
import {
  useSupplierTransactions,
  useReverseSupplierTransaction,
} from "../hooks/useSupplierTransactions.js";
import SupplierSearchBar from "../components/SupplierSearchBar.jsx";
import SupplierPaymentModal from "../components/SupplierPaymentModal.jsx";
import SupplierTransactionReverseModal from "../components/SupplierTransactionReverseModal.jsx";
import {
  extractList,
  extractSupplierError,
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
} from "../utils/supplierHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function SupplierPaymentsPage() {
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
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("transaction_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [payOpen, setPayOpen] = useState(false);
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
      transaction_type: "payment",
      search: search.trim() || undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (activeCompanyScope) p.company_id = activeCompanyScope;
    if (supplierFilter) p.supplier_id = Number(supplierFilter);
    if (fromDate) p.from_date = fromDate;
    if (toDate) p.to_date = `${toDate}T23:59:59.999Z`;
    return p;
  }, [page, limit, search, sortBy, sortOrder, activeCompanyScope, supplierFilter, fromDate, toDate]);

  const statsParams = useMemo(
    () => (activeCompanyScope ? { company_id: activeCompanyScope } : {}),
    [activeCompanyScope]
  );

  const { data: txResp, isLoading, isFetching, refetch } = useSupplierTransactions(queryParams);
  const { data: statsResp } = useSupplierStats(statsParams);
  const reverseMut = useReverseSupplierTransaction();

  const payments = useMemo(() => extractList(txResp, ["transactions"]), [txResp]);
  const meta = txResp?.meta || { page: 1, limit: 15, total: payments.length, totalPages: 1 };
  const stats = statsResp?.data || statsResp || {};

  const activeFiltersCount = [
    search.trim(),
    supplierFilter,
    canSelectCompany ? companyFilter : "",
    fromDate,
    toDate,
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setSearch("");
    setSupplierFilter("");
    if (canSelectCompany) setCompanyFilter("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const handleConfirmReverse = async (data) => {
    if (!reverseTarget) return;
    try {
      await reverseMut.mutateAsync({ id: reverseTarget.id, data });
      toast.success(`Reversed payment ${reverseTarget.transaction_no}.`);
      setReverseTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractSupplierError(err, "Failed to reverse payment."));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Suppliers", href: ROUTES.SUPPLIERS },
          { label: "Supplier Payments" },
        ]}
        title="Supplier Payments & Payout Vouchers"
        description="Record NEFT/RTGS/UPI/cash disbursements against textile mills and wholesalers with instant AP balance reduction."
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
            <div className="tooltip tooltip-bottom" data-tip="Refresh Payments">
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
              onClick={() => setPayOpen(true)}
            >
              Record Payment
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">
              Payment Vouchers
            </span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content">
            {meta.total ?? payments.length}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Recorded disbursements</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">
              Total Paid / Debits
            </span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-emerald-600 font-mono">
            {formatCompactCurrency(stats.total_debit ?? 0)}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Total debited in AP</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">
              Remaining Payable Due
            </span>
            <div className="w-9 h-9 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-rose-600 font-mono">
            {formatCompactCurrency(stats.total_payable ?? 0)}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">
            Net outstanding Cr balance
          </span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SupplierSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search payment voucher no, UTR / cheque no, or supplier..."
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
                { value: "transaction_date", label: "Payment Date" },
                { value: "transaction_no", label: "Voucher No" },
                { value: "debit_amount", label: "Amount Paid" },
                { value: "created_at", label: "Created Date" },
              ]}
              onChange={(v) => {
                setSortBy(v);
                setPage(1);
              }}
              icon={ArrowUpDown}
              minWidth="min-w-[135px]"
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
                <th className="py-3.5 px-4">Voucher No & Date</th>
                <th className="py-3.5 px-4">Supplier</th>
                <th className="py-3.5 px-4">Mode & Reference</th>
                <th className="py-3.5 px-4">Remarks</th>
                <th className="py-3.5 px-4 text-right">Amount Paid</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <span className="loading loading-spinner loading-md text-primary" />
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-base-content/50">
                    <Banknote className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="font-semibold">No supplier payments recorded yet</p>
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-base-200/45 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono font-bold text-xs text-primary">
                        {p.transaction_no}
                      </div>
                      <div className="text-[11px] text-base-content/55">
                        {formatDateTime(p.transaction_date || p.created_at)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate(`/suppliers/${p.supplier_id}`)}
                        className="font-bold text-base-content hover:text-primary text-left cursor-pointer block"
                      >
                        {p.supplier_name || `Supplier #${p.supplier_id}`}
                      </button>
                      <span className="font-mono text-[11px] text-base-content/55">
                        {p.supplier_code}
                        {p.branch_name ? ` • ${p.branch_name}` : ""}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300">
                        {p.reference_type || "payment"}
                      </span>
                      {p.reference_no && (
                        <div className="font-mono text-[11px] text-base-content/65 mt-0.5">
                          Ref: {p.reference_no}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-[260px]">
                      <span className="text-xs text-base-content/75 line-clamp-2">
                        {p.description || "—"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {formatCurrency(p.debit_amount)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="tooltip tooltip-left" data-tip="Reverse Payment">
                        <button
                          type="button"
                          onClick={() => setReverseTarget(p)}
                          className="p-1.5 rounded-xl hover:bg-amber-500/15 text-base-content/55 hover:text-amber-600 cursor-pointer"
                          aria-label="Reverse payment"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && payments.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || payments.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <SupplierPaymentModal
        isOpen={payOpen}
        defaultCompanyId={companyFilter}
        defaultSupplierId={supplierFilter}
        onClose={() => setPayOpen(false)}
        onSuccess={() => refetch()}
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

