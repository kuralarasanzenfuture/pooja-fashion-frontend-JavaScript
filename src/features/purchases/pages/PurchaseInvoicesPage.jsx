import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Plus,
  RefreshCw,
  Building,
  ArrowUpDown,
  Eye,
  Pencil,
  CheckCircle2,
  Banknote,
  RotateCcw,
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
import { getPurchaseInvoiceById } from "../services/purchaseInvoiceService.js";
import {
  usePurchaseInvoices,
  useCreatePurchaseInvoice,
  useUpdatePurchaseInvoice,
  usePostPurchaseInvoice,
  useCancelPurchaseInvoice,
  useDeletePurchaseInvoice,
} from "../hooks/usePurchaseInvoices.js";
import { useCreatePurchasePayment } from "../hooks/usePurchasePayments.js";
import { useCreatePurchaseReturn } from "../hooks/usePurchaseReturns.js";
import PurchaseSearchBar from "../components/PurchaseSearchBar.jsx";
import PurchaseStatusBadge from "../components/PurchaseStatusBadge.jsx";
import PurchaseInvoiceModal from "../components/PurchaseInvoiceModal.jsx";
import PurchasePaymentModal from "../components/PurchasePaymentModal.jsx";
import PurchaseReturnModal from "../components/PurchaseReturnModal.jsx";
import PurchaseConfirmActionModal from "../components/PurchaseConfirmActionModal.jsx";
import {
  PURCHASE_CODE_BADGE_CLASS,
  PURCHASE_INVOICE_STATUSES,
  extractEntity,
  extractList,
  extractMeta,
  extractPurchaseError,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatSupplierOption,
} from "../utils/purchaseHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function PurchaseInvoicesPage() {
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
  const [statusFilter, setStatusFilter] = useState("");
  const [onlyUnpaid, setOnlyUnpaid] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("invoice_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [paySourceInvoice, setPaySourceInvoice] = useState(null);
  const [returnSourceInvoice, setReturnSourceInvoice] = useState(null);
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
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(onlyUnpaid === "true" ? { only_unpaid: true } : {}),
    ...(fromDate ? { from_date: fromDate } : {}),
    ...(toDate ? { to_date: toDate } : {}),
  };

  const { data: listResp, isLoading, isFetching, refetch } = usePurchaseInvoices(queryParams);
  const invoices = useMemo(() => extractList(listResp, ["purchase_invoices"]), [listResp]);
  const meta = useMemo(
    () => extractMeta(listResp, page, limit, invoices.length),
    [listResp, page, limit, invoices.length]
  );

  const pageSummary = useMemo(() => {
    const valid = invoices.filter((i) => i.status !== "cancelled");
    return {
      billed: valid.reduce((s, i) => s + Number(i.grand_total || 0), 0),
      paid: valid.reduce((s, i) => s + Number(i.paid_amount || 0), 0),
      returned: valid.reduce((s, i) => s + Number(i.returned_amount || 0), 0),
      due: valid.reduce((s, i) => s + Number(i.balance_due || 0), 0),
    };
  }, [invoices]);

  const createInv = useCreatePurchaseInvoice();
  const updateInv = useUpdatePurchaseInvoice();
  const postInv = usePostPurchaseInvoice();
  const cancelInv = useCancelPurchaseInvoice();
  const deleteInv = useDeletePurchaseInvoice();
  const createPay = useCreatePurchasePayment();
  const createReturn = useCreatePurchaseReturn();

  const handleOpenEdit = async (inv) => {
    try {
      const fullRes = await getPurchaseInvoiceById(inv.id);
      setFormModal({ open: true, data: extractEntity(fullRes) || inv });
    } catch {
      setFormModal({ open: true, data: inv });
    }
  };

  const handleOpenReturn = async (inv) => {
    try {
      const fullRes = await getPurchaseInvoiceById(inv.id);
      setReturnSourceInvoice(extractEntity(fullRes) || inv);
    } catch {
      setReturnSourceInvoice(inv);
    }
  };

  const handleSaveInv = async (payload, done) => {
    try {
      if (formModal.data?.id) {
        const res = await updateInv.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(res?.message || "Purchase Invoice updated");
      } else {
        const res = await createInv.mutateAsync(payload);
        toast.success(res?.message || "Purchase Invoice saved");
      }
      setFormModal({ open: false, data: null });
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to save Purchase Invoice"));
    }
  };

  const handleSavePay = async (payload, done) => {
    try {
      const res = await createPay.mutateAsync(payload);
      toast.success(res?.message || "Payment recorded & allocated");
      setPaySourceInvoice(null);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to record payment"));
    }
  };

  const handleSaveReturn = async (payload, done) => {
    try {
      const res = await createReturn.mutateAsync(payload);
      toast.success(res?.message || "Purchase Return created");
      setReturnSourceInvoice(null);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create Purchase Return"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, inv } = confirmAction;
    try {
      if (type === "post") await postInv.mutateAsync(inv.id);
      else if (type === "cancel") await cancelInv.mutateAsync(inv.id);
      else if (type === "delete") await deleteInv.mutateAsync(inv.id);
      toast.success(`Invoice ${inv.invoice_number} updated`);
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Action failed"));
    }
  };

  const hasFilters = Boolean(
    search || companyFilter || supplierFilter || statusFilter || onlyUnpaid || fromDate || toDate
  );

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Purchase Invoices"
        subtitle="Book GST tax bills, monitor live balance_due, settle payments & record returns"
        icon={FileText}
        accent="violet"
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
              icon={Banknote}
              onClick={() => navigate(ROUTES.PURCHASE_PAYMENTS)}
            >
              Payments
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              New Purchase Invoice
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Filtered Bills ({meta.total})
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">
            {formatCompactCurrency(pageSummary.billed)}
          </div>
          <span className="text-xs text-base-content/50">Current page total</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Paid So Far
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {formatCompactCurrency(pageSummary.paid)}
          </div>
          <span className="text-xs text-base-content/50">Via allocated payments</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Returns Credited
          </span>
          <div className="text-2xl font-black text-amber-600 mt-1 tabular-nums">
            {formatCompactCurrency(pageSummary.returned)}
          </div>
          <span className="text-xs text-base-content/50">Purchase return notes</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Live Balance Due
          </span>
          <div className="text-2xl font-black text-rose-600 mt-1 tabular-nums">
            {formatCompactCurrency(pageSummary.due)}
          </div>
          <span className="text-xs text-base-content/50">Payable pending settlement</span>
        </div>
      </div>

      {/* Two-Row Toolbar */}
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
            placeholder="Search by voucher #, supplier invoice #, or supplier... (Press /)"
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
              { value: PURCHASE_INVOICE_STATUSES.DRAFT, label: "Draft" },
              { value: PURCHASE_INVOICE_STATUSES.POSTED, label: "Posted" },
              { value: PURCHASE_INVOICE_STATUSES.PARTIALLY_PAID, label: "Partially Paid" },
              { value: PURCHASE_INVOICE_STATUSES.PAID, label: "Paid" },
              { value: PURCHASE_INVOICE_STATUSES.CANCELLED, label: "Cancelled" },
            ]}
          />

          <MasterFilterDropdown
            label="Payable"
            value={onlyUnpaid}
            onChange={(val) => {
              setOnlyUnpaid(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Bills" },
              { value: "true", label: "Unpaid / Partial Only" },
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
            placeholder="Invoice Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "invoice_date")}
            options={[
              { value: "invoice_date", label: "Invoice Date" },
              { value: "due_date", label: "Due Date" },
              { value: "invoice_number", label: "Voucher #" },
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
                setStatusFilter("");
                setOnlyUnpaid("");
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

      {/* Invoices Table */}
      {isLoading ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center text-sm text-base-content/55">
          Loading purchase invoices...
        </div>
      ) : invoices.length === 0 ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center space-y-3">
          <FileText className="w-10 h-10 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No purchase invoices found</p>
          <Button variant="clip-six" size="sm" icon={Plus} onClick={() => setFormModal({ open: true, data: null })}>
            Record Purchase Invoice
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
                <tr>
                  <th>Voucher # / Vendor Bill</th>
                  <th>Supplier</th>
                  <th>Date / Due</th>
                  <th className="text-right">Grand Total</th>
                  <th className="text-right">Paid / Ret</th>
                  <th className="text-right">Balance Due</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const isDraft = inv.status === "draft";
                  const canPay =
                    (inv.status === "posted" || inv.status === "partially_paid") &&
                    Number(inv.balance_due || 0) > 0;
                  const canReturn =
                    inv.status === "posted" ||
                    inv.status === "partially_paid" ||
                    inv.status === "paid";
                  const canCancel = inv.status === "draft" || inv.status === "posted";

                  return (
                    <tr key={inv.id} className="hover:bg-base-200/35 border-b border-base-200/60">
                      <td>
                        <button
                          type="button"
                          onClick={() => navigate(`/purchases/invoices/${inv.id}`)}
                          className={`${PURCHASE_CODE_BADGE_CLASS} cursor-pointer`}
                        >
                          {inv.invoice_number}
                        </button>
                        <div className="text-[11px] font-semibold text-base-content/65 mt-1">
                          Bill: {inv.supplier_invoice_number}
                        </div>
                      </td>
                      <td>
                        <div className="font-bold text-sm text-base-content">
                          {inv.supplier_name}
                        </div>
                        <div className="text-[11px] font-mono text-base-content/55">
                          {inv.supplier_code}
                          {inv.grn_number ? ` • ${inv.grn_number}` : ""}
                        </div>
                      </td>
                      <td>
                        <div className="text-xs font-semibold">{formatDate(inv.invoice_date)}</div>
                        {inv.due_date && (
                          <div className="text-[11px] text-base-content/55">
                            Due: {formatDate(inv.due_date)}
                          </div>
                        )}
                      </td>
                      <td className="text-right font-black text-sm tabular-nums">
                        {formatCurrency(inv.grand_total)}
                      </td>
                      <td className="text-right text-xs tabular-nums">
                        <div className="text-emerald-600 font-bold">
                          {formatCurrency(inv.paid_amount)}
                        </div>
                        {Number(inv.returned_amount || 0) > 0 && (
                          <div className="text-amber-600 text-[10px]">
                            Ret: {formatCurrency(inv.returned_amount)}
                          </div>
                        )}
                      </td>
                      <td className="text-right font-black text-sm tabular-nums text-rose-600">
                        {formatCurrency(inv.balance_due)}
                      </td>
                      <td>
                        <PurchaseStatusBadge status={inv.status} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/purchases/invoices/${inv.id}`)}
                            className="btn btn-ghost btn-xs btn-circle"
                            title="View GST Breakdown & Allocations"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isDraft && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(inv)}
                                className="btn btn-ghost btn-xs btn-circle text-indigo-600"
                                title="Edit Draft"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "post", inv })}
                                className="btn btn-ghost btn-xs btn-circle text-emerald-600"
                                title="Post to Supplier Ledger"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {canPay && (
                            <button
                              type="button"
                              onClick={() => setPaySourceInvoice(inv)}
                              className="btn btn-ghost btn-xs btn-circle text-emerald-600"
                              title="Record Payment"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canReturn && (
                            <button
                              type="button"
                              onClick={() => handleOpenReturn(inv)}
                              className="btn btn-ghost btn-xs btn-circle text-amber-600"
                              title="Issue Purchase Return"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "cancel", inv })}
                              className="btn btn-ghost btn-xs btn-circle text-amber-600"
                              title="Cancel Invoice"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isDraft && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "delete", inv })}
                              className="btn btn-ghost btn-xs btn-circle text-rose-500"
                              title="Delete Draft"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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

      <PurchaseInvoiceModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        onClose={() => setFormModal({ open: false, data: null })}
        saving={createInv.isPending || updateInv.isPending}
        onSubmit={handleSaveInv}
      />

      <PurchasePaymentModal
        isOpen={Boolean(paySourceInvoice)}
        sourceInvoice={paySourceInvoice}
        onClose={() => setPaySourceInvoice(null)}
        saving={createPay.isPending}
        onSubmit={handleSavePay}
      />

      <PurchaseReturnModal
        isOpen={Boolean(returnSourceInvoice)}
        sourceInvoice={returnSourceInvoice}
        onClose={() => setReturnSourceInvoice(null)}
        saving={createReturn.isPending}
        onSubmit={handleSaveReturn}
      />

      <PurchaseConfirmActionModal
        isOpen={Boolean(confirmAction)}
        highlightCode={confirmAction?.inv?.invoice_number}
        title={
          confirmAction?.type === "post"
            ? "Post Invoice to AP Ledger"
            : confirmAction?.type === "cancel"
            ? "Cancel Purchase Invoice"
            : "Delete Draft Invoice"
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
            ? "Post Invoice"
            : confirmAction?.type === "cancel"
            ? "Cancel Invoice"
            : "Delete Draft"
        }
        description={
          confirmAction?.type === "post"
            ? `Posting ${confirmAction?.inv?.invoice_number} (${formatCurrency(
                confirmAction?.inv?.grand_total
              )}) adds a purchase payable credit entry to ${confirmAction?.inv?.supplier_name}'s ledger.`
            : confirmAction?.type === "cancel"
            ? `Cancel ${confirmAction?.inv?.invoice_number}? If already posted, a reversal ledger entry will be recorded.`
            : `Permanently delete draft invoice ${confirmAction?.inv?.invoice_number}?`
        }
        loading={postInv.isPending || cancelInv.isPending || deleteInv.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
