import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Wallet,
  RefreshCw,
  Building,
  ChevronLeft,
  Banknote,
  FileSpreadsheet,
  AlertCircle,
  TrendingUp,
  CheckCircle2,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useSupplierStats } from "../hooks/useSuppliers.js";
import { useSupplierOutstandingReport } from "../hooks/useSupplierTransactions.js";
import SupplierSearchBar from "../components/SupplierSearchBar.jsx";
import SupplierGroupBadge from "../components/SupplierGroupBadge.jsx";
import SupplierPaymentModal from "../components/SupplierPaymentModal.jsx";
import {
  SUPPLIER_STATUS_META,
  extractList,
  formatCompactCurrency,
  formatCurrency,
} from "../utils/supplierHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function SupplierDuePage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [companyFilter, setCompanyFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [onlyPayable, setOnlyPayable] = useState(true);

  const [payTarget, setPayTarget] = useState(null);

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

  const queryParams = useMemo(() => {
    const p = {
      page,
      limit,
      status: statusFilter || undefined,
      only_payable: onlyPayable,
      search: search.trim() || undefined,
    };
    if (activeCompanyScope) p.company_id = activeCompanyScope;
    return p;
  }, [page, limit, statusFilter, onlyPayable, search, activeCompanyScope]);

  const statsParams = useMemo(
    () => (activeCompanyScope ? { company_id: activeCompanyScope } : {}),
    [activeCompanyScope]
  );

  const {
    data: reportResp,
    isLoading,
    isFetching,
    refetch,
  } = useSupplierOutstandingReport(queryParams);
  const { data: statsResp } = useSupplierStats(statsParams);

  const rows = useMemo(() => extractList(reportResp, ["report", "suppliers"]), [reportResp]);
  const meta = reportResp?.meta || { page: 1, limit: 15, total: rows.length, totalPages: 1 };
  const stats = statsResp?.data || statsResp || {};

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Suppliers", href: ROUTES.SUPPLIERS },
          { label: "Supplier Payables & Due" },
        ]}
        title="Supplier Payables & Credit Exposure"
        description="Real-time accounts payable aging view computed directly from supplier transactions (Credits minus Debits)."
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
            <div className="tooltip tooltip-bottom" data-tip="Refresh Balances">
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
              icon={Banknote}
              onClick={() => setPayTarget({})}
            >
              Pay Supplier
            </Button>
          </div>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">
              Net Payable Due
            </span>
            <div className="w-9 h-9 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-rose-600 font-mono">
            {formatCompactCurrency(stats.total_payable ?? 0)}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Payable AP balance</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">
              Total Purchases (Cr)
            </span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content font-mono">
            {formatCompactCurrency(stats.total_credit ?? 0)}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Total ledger credits</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">
              Total Paid (Dr)
            </span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-emerald-600 font-mono">
            {formatCompactCurrency(stats.total_debit ?? 0)}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">Total ledger debits</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-base-content/60">
              Suppliers Shown
            </span>
            <div className="w-9 h-9 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-black text-base-content">
            {meta.total ?? rows.length}
          </div>
          <span className="text-[11px] text-base-content/50 mt-1 block">
            {onlyPayable ? "Payable balance > ₹0" : "All matching vendors"}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:flex-wrap items-stretch lg:items-center justify-between gap-3">
          <SupplierSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search supplier by name, code, or phone..."
            className="w-full flex-1 lg:max-w-lg"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-base-300 bg-base-200/40 text-xs font-bold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyPayable}
                onChange={(e) => {
                  setOnlyPayable(e.target.checked);
                  setPage(1);
                }}
                className="checkbox checkbox-primary checkbox-xs"
              />
              <span>Only Payable Due</span>
            </label>

            <MasterFilterDropdown
              label="Status"
              value={statusFilter}
              options={[
                { value: "active", label: "Active", dotColor: "bg-emerald-500" },
                { value: "inactive", label: "Inactive", dotColor: "bg-amber-500" },
                { value: "blocked", label: "Blocked", dotColor: "bg-rose-500" },
              ]}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              minWidth="min-w-[125px]"
            />

            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                value={companyFilter}
                options={companyOptions}
                onChange={(v) => {
                  setCompanyFilter(v);
                  setPage(1);
                }}
                icon={Building}
                minWidth="min-w-[145px]"
                searchable={true}
              />
            )}
          </div>
        </div>
      </div>

      {/* Report Table */}
      <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <th className="py-3.5 px-4">Supplier</th>
                <th className="py-3.5 px-4">Tier & Status</th>
                <th className="py-3.5 px-4 hidden md:table-cell">Credit Line Utilization</th>
                <th className="py-3.5 px-4 text-right">Purchases (Cr)</th>
                <th className="py-3.5 px-4 text-right">Paid (Dr)</th>
                <th className="py-3.5 px-4 text-right">Outstanding Payable</th>
                <th className="py-3.5 px-4 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <span className="loading loading-spinner loading-md text-primary" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-base-content/50">
                    <Wallet className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="font-semibold">No supplier payables matching filters</p>
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const st = SUPPLIER_STATUS_META[r.status] || SUPPLIER_STATUS_META.active;
                  const bal = Number(r.outstanding_payable || 0);
                  const lim = Number(r.credit_limit || 0);
                  const pct = lim > 0 ? Math.min(100, Math.max(0, (bal / lim) * 100)) : 0;
                  return (
                    <tr key={r.id} className="hover:bg-base-200/45 transition-colors">
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/suppliers/${r.id}`)}
                          className="font-bold text-base-content hover:text-primary text-left cursor-pointer block"
                        >
                          {r.display_name || r.supplier_name}
                        </button>
                        <span className="text-[11px] font-mono text-base-content/55">
                          {r.supplier_code} {r.phone ? `• ${r.phone}` : ""}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                        {r.group_name && (
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <SupplierGroupBadge name={r.group_name} code={r.group_code} />
                            <span className="text-[10px] font-mono font-semibold text-base-content/55">
                              ({r.credit_days}d)
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell min-w-[180px]">
                        {lim > 0 ? (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="font-mono font-bold">
                                {formatCurrency(lim, false)}
                              </span>
                              <span className="text-base-content/60">
                                Avl: {formatCurrency(r.available_credit, false)}
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-base-200 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 90
                                    ? "bg-rose-500"
                                    : pct >= 65
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-base-content/45">No credit cap</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-base-content/80 whitespace-nowrap">
                        {formatCurrency(r.total_credit)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-emerald-600 whitespace-nowrap">
                        {formatCurrency(r.total_debit)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-black whitespace-nowrap">
                        <span
                          className={
                            bal > 0 ? "text-rose-600" : bal < 0 ? "text-emerald-600" : ""
                          }
                        >
                          {formatCurrency(Math.abs(bal))}{" "}
                          {bal > 0 ? "Cr" : bal < 0 ? "Adv" : ""}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="xs"
                            icon={FileSpreadsheet}
                            onClick={() => navigate(`/suppliers/statements?supplierId=${r.id}`)}
                          >
                            Statement
                          </Button>
                          <Button
                            variant="clip-six"
                            size="xs"
                            icon={Banknote}
                            onClick={() =>
                              setPayTarget({
                                supplier_id: r.id,
                                company_id: r.company_id,
                              })
                            }
                          >
                            Pay
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && rows.length > 0 && (
        <Pagination
          currentPage={Number(meta.page) || page}
          totalPages={Number(meta.totalPages) || 1}
          totalItems={Number(meta.total) || rows.length}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(sz);
            setPage(1);
          }}
        />
      )}

      <SupplierPaymentModal
        isOpen={Boolean(payTarget)}
        defaultCompanyId={payTarget?.company_id || companyFilter}
        defaultSupplierId={payTarget?.supplier_id || ""}
        onClose={() => setPayTarget(null)}
        onSuccess={() => refetch()}
      />
    </div>
  );
}

