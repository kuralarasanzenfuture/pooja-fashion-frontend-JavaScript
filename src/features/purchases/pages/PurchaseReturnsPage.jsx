import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  RotateCcw,
  Plus,
  RefreshCw,
  Building,
  ArrowUpDown,
  Pencil,
  CheckCircle2,
  XCircle,
  Trash2,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllSuppliers } from "../../suppliers/hooks/useSuppliers.js";
import { getPurchaseReturnById } from "../services/purchaseReturnService.js";
import {
  usePurchaseReturns,
  useCreatePurchaseReturn,
  useUpdatePurchaseReturn,
  usePostPurchaseReturn,
  useCancelPurchaseReturn,
  useDeletePurchaseReturn,
} from "../hooks/usePurchaseReturns.js";
import PurchaseSearchBar from "../components/PurchaseSearchBar.jsx";
import PurchaseStatusBadge, { ReturnSettlementBadge } from "../components/PurchaseStatusBadge.jsx";
import PurchaseReturnModal from "../components/PurchaseReturnModal.jsx";
import PurchaseConfirmActionModal from "../components/PurchaseConfirmActionModal.jsx";
import {
  PURCHASE_CODE_BADGE_CLASS,
  PURCHASE_RETURN_STATUSES,
  RETURN_SETTLEMENT_LABELS,
  extractEntity,
  extractList,
  extractMeta,
  extractPurchaseError,
  formatCurrency,
  formatDate,
  formatSupplierOption,
} from "../utils/purchaseHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function PurchaseReturnsPage() {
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
  const [settlementFilter, setSettlementFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("return_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [modalState, setModalState] = useState({ open: false, data: null });
  const [confirmAction, setConfirmAction] = useState(null);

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
        label: c.companyName || c.company_name || `Company #${c.id}`,
      })),
    ],
    [companiesResp]
  );

  const { data: supResp } = useAllSuppliers(
    activeCompanyScope ? { company_id: activeCompanyScope } : {}
  );
  const supplierOptions = useMemo(
    () => [
      { value: "", label: "All Suppliers" },
      ...extractList(supResp, ["suppliers"]).map((s) => formatSupplierOption(s)),
    ],
    [supResp]
  );

  const queryParams = {
    page,
    limit,
    sort_by: sortBy,
    sort_order: sortOrder,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
    ...(supplierFilter ? { supplier_id: Number(supplierFilter) } : {}),
    ...(settlementFilter ? { settlement_type: settlementFilter } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(fromDate ? { from_date: fromDate } : {}),
    ...(toDate ? { to_date: toDate } : {}),
  };

  const { data: listResp, isLoading, isFetching, refetch } = usePurchaseReturns(queryParams);
  const returns = useMemo(() => extractList(listResp, ["purchase_returns"]), [listResp]);
  const meta = useMemo(
    () => extractMeta(listResp, page, limit, returns.length),
    [listResp, page, limit, returns.length]
  );

  const createRet = useCreatePurchaseReturn();
  const updateRet = useUpdatePurchaseReturn();
  const postRet = usePostPurchaseReturn();
  const cancelRet = useCancelPurchaseReturn();
  const deleteRet = useDeletePurchaseReturn();

  const handleOpenEdit = async (ret) => {
    try {
      const fullRes = await getPurchaseReturnById(ret.id);
      setModalState({ open: true, data: extractEntity(fullRes) || ret });
    } catch {
      setModalState({ open: true, data: ret });
    }
  };

  const handleSaveReturn = async (payload, done) => {
    try {
      if (modalState.data?.id) {
        const res = await updateRet.mutateAsync({ id: modalState.data.id, data: payload });
        toast.success(res?.message || "Purchase Return updated");
      } else {
        const res = await createRet.mutateAsync(payload);
        toast.success(res?.message || "Purchase Return created");
      }
      setModalState({ open: false, data: null });
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to save Purchase Return"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, ret } = confirmAction;
    try {
      if (type === "post") await postRet.mutateAsync({ id: ret.id, data: { deduct_stock: true } });
      else if (type === "cancel") await cancelRet.mutateAsync(ret.id);
      else if (type === "delete") await deleteRet.mutateAsync(ret.id);
      toast.success(`Return ${ret.return_number} updated`);
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Action failed"));
    }
  };

  const hasFilters = Boolean(
    search || companyFilter || supplierFilter || settlementFilter || statusFilter || fromDate || toDate
  );

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Purchase Returns & Debit Notes"
        subtitle="Return supplier goods, deduct inventory stock & adjust payable balances"
        icon={RotateCcw}
        accent="rose"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.PURCHASE_INVOICES)}
            >
              Invoices
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setModalState({ open: true, data: null })}
            >
              New Purchase Return
            </Button>
          </div>
        }
      />

      {/* Two-Row Filter Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PurchaseSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            onClear={() => {
              setSearch("");
              setPage(1);
            }}
            placeholder="Search by return #, credit note #, invoice #, or supplier... (Press /)"
            className="w-full lg:max-w-xl"
          />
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
              { value: PURCHASE_RETURN_STATUSES.POSTED, label: "Posted" },
              { value: PURCHASE_RETURN_STATUSES.DRAFT, label: "Draft" },
              { value: PURCHASE_RETURN_STATUSES.CANCELLED, label: "Cancelled" },
            ]}
          />

          <MasterFilterDropdown
            label="Settlement"
            value={settlementFilter}
            onChange={(val) => {
              setSettlementFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Types" },
              ...Object.entries(RETURN_SETTLEMENT_LABELS).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />

          <MasterFilterDropdown
            label="Supplier"
            value={supplierFilter}
            onChange={(val) => {
              setSupplierFilter(val);
              setPage(1);
            }}
            options={supplierOptions}
            searchable
          />

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setSupplierFilter("");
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
            placeholder="Return Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "return_date")}
            options={[
              { value: "return_date", label: "Return Date" },
              { value: "return_number", label: "Return #" },
              { value: "grand_total", label: "Grand Total" },
              { value: "status", label: "Status" },
            ]}
          />

          <button
            type="button"
            onClick={() => setSortOrder((p) => (p === "asc" ? "desc" : "asc"))}
            className="btn btn-xs btn-outline rounded-xl font-bold"
          >
            {sortOrder === "asc" ? "ASC" : "DESC"}
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCompanyFilter("");
                setSupplierFilter("");
                setSettlementFilter("");
                setStatusFilter("");
                setFromDate("");
                setToDate("");
                setPage(1);
              }}
              className="btn btn-xs btn-ghost text-rose-500 gap-1"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center text-sm text-base-content/55">
          Loading purchase returns...
        </div>
      ) : returns.length === 0 ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center space-y-3">
          <RotateCcw className="w-10 h-10 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No purchase returns recorded</p>
          <Button
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setModalState({ open: true, data: null })}
          >
            Create Purchase Return
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
                <tr>
                  <th>Return #</th>
                  <th>Supplier & Invoice</th>
                  <th>Return Date & Reason</th>
                  <th>Settlement</th>
                  <th className="text-right">Grand Total</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {returns.map((ret) => {
                  const isDraft = ret.status === "draft";
                  return (
                    <tr key={ret.id} className="hover:bg-base-200/35 border-b border-base-200/60">
                      <td>
                        <span className={PURCHASE_CODE_BADGE_CLASS}>{ret.return_number}</span>
                        {ret.supplier_credit_note_number && (
                          <div className="text-[11px] text-base-content/55 mt-1">
                            CN: {ret.supplier_credit_note_number}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="font-bold text-sm text-base-content">
                          {ret.supplier_name}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/purchases/invoices/${ret.purchase_invoice_id}`)}
                          className="text-[11px] font-mono text-primary hover:underline cursor-pointer"
                        >
                          Inv: {ret.invoice_number} ({ret.supplier_invoice_number || ""})
                        </button>
                      </td>
                      <td>
                        <div className="text-xs font-semibold">{formatDate(ret.return_date)}</div>
                        <div className="text-[11px] text-base-content/60 max-w-xs truncate">
                          {ret.reason || "—"}
                        </div>
                      </td>
                      <td>
                        <ReturnSettlementBadge settlementType={ret.settlement_type} />
                      </td>
                      <td className="text-right font-black text-sm text-amber-600 tabular-nums">
                        {formatCurrency(ret.grand_total)}
                      </td>
                      <td>
                        <PurchaseStatusBadge status={ret.status} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          {isDraft && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(ret)}
                                className="btn btn-ghost btn-xs btn-circle text-indigo-600"
                                title="Edit Draft Return"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "post", ret })}
                                className="btn btn-ghost btn-xs btn-circle text-emerald-600"
                                title="Post Return (Deduct Stock & Post Ledger)"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "cancel", ret })}
                                className="btn btn-ghost btn-xs btn-circle text-amber-600"
                                title="Cancel Return"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "delete", ret })}
                                className="btn btn-ghost btn-xs btn-circle text-rose-500"
                                title="Delete Draft"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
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

      <PurchaseReturnModal
        isOpen={modalState.open}
        initialData={modalState.data}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        onClose={() => setModalState({ open: false, data: null })}
        saving={createRet.isPending || updateRet.isPending}
        onSubmit={handleSaveReturn}
      />

      <PurchaseConfirmActionModal
        isOpen={Boolean(confirmAction)}
        highlightCode={confirmAction?.ret?.return_number}
        title={
          confirmAction?.type === "post"
            ? "Post Purchase Return"
            : confirmAction?.type === "cancel"
            ? "Cancel Purchase Return"
            : "Delete Draft Return"
        }
        tone={
          confirmAction?.type === "post"
            ? "post"
            : confirmAction?.type === "cancel"
            ? "warning"
            : "danger"
        }
        confirmLabel={
          confirmAction?.type === "post"
            ? "Post Return"
            : confirmAction?.type === "cancel"
            ? "Cancel Return"
            : "Delete Draft"
        }
        description={
          confirmAction?.type === "post"
            ? `Post return ${confirmAction?.ret?.return_number} (${formatCurrency(
                confirmAction?.ret?.grand_total
              )})? Returned items will be deducted from stock and credited to the invoice & supplier ledger.`
            : confirmAction?.type === "cancel"
            ? `Cancel draft return ${confirmAction?.ret?.return_number}?`
            : `Delete draft return ${confirmAction?.ret?.return_number}?`
        }
        loading={postRet.isPending || cancelRet.isPending || deleteRet.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
