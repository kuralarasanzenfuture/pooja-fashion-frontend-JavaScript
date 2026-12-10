import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  Plus,
  RefreshCw,
  Building,
  ArrowUpDown,
  LayoutGrid,
  Table as TableIcon,
  Eye,
  Pencil,
  Send,
  CheckCircle2,
  PackageCheck,
  XCircle,
  Trash2,
  X,
  FileText,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllSuppliers } from "../../suppliers/hooks/useSuppliers.js";
import { getPurchaseOrderById } from "../services/purchaseOrderService.js";
import {
  usePurchaseOrders,
  usePurchaseOrderStats,
  useCreatePurchaseOrder,
  useUpdatePurchaseOrder,
  useSendPurchaseOrder,
  useApprovePurchaseOrder,
  useCancelPurchaseOrder,
  useDeletePurchaseOrder,
} from "../hooks/usePurchaseOrders.js";
import { useCreateGoodsReceipt } from "../hooks/useGoodsReceipts.js";
import PurchaseSearchBar from "../components/PurchaseSearchBar.jsx";
import PurchaseStatusBadge from "../components/PurchaseStatusBadge.jsx";
import PurchaseOrderModal from "../components/PurchaseOrderModal.jsx";
import GoodsReceiptModal from "../components/GoodsReceiptModal.jsx";
import PurchaseConfirmActionModal from "../components/PurchaseConfirmActionModal.jsx";
import {
  PURCHASE_CODE_BADGE_CLASS,
  PURCHASE_ORDER_STATUSES,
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

export default function PurchaseOrdersPage() {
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
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("order_date");
  const [sortOrder, setSortOrder] = useState("desc");
  const [viewMode, setViewMode] = useState("table");

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [grnSourcePO, setGrnSourcePO] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type, po }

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
    ...(statusFilter ? { order_status: statusFilter } : {}),
    ...(fromDate ? { from_date: fromDate } : {}),
    ...(toDate ? { to_date: toDate } : {}),
  };

  const { data: listResp, isLoading, isFetching, refetch } = usePurchaseOrders(queryParams);
  const orders = useMemo(() => extractList(listResp, ["purchase_orders"]), [listResp]);
  const meta = useMemo(
    () => extractMeta(listResp, page, limit, orders.length),
    [listResp, page, limit, orders.length]
  );

  const { data: statsResp } = usePurchaseOrderStats(
    activeCompanyScope ? { company_id: activeCompanyScope } : {}
  );
  const stats = useMemo(() => extractEntity(statsResp) || {}, [statsResp]);

  const createPO = useCreatePurchaseOrder();
  const updatePO = useUpdatePurchaseOrder();
  const sendPO = useSendPurchaseOrder();
  const approvePO = useApprovePurchaseOrder();
  const cancelPO = useCancelPurchaseOrder();
  const deletePO = useDeletePurchaseOrder();
  const createGrn = useCreateGoodsReceipt();

  const handleOpenEdit = async (po) => {
    try {
      const fullRes = await getPurchaseOrderById(po.id);
      setFormModal({ open: true, data: extractEntity(fullRes) || po });
    } catch {
      setFormModal({ open: true, data: po });
    }
  };

  const handleOpenReceiveGrn = async (po) => {
    try {
      const fullRes = await getPurchaseOrderById(po.id);
      setGrnSourcePO(extractEntity(fullRes) || po);
    } catch {
      setGrnSourcePO(po);
    }
  };

  const handleSavePO = async (payload, done) => {
    try {
      if (formModal.data?.id) {
        const res = await updatePO.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(res?.message || "Purchase Order updated");
      } else {
        const res = await createPO.mutateAsync(payload);
        toast.success(res?.message || "Purchase Order created");
      }
      setFormModal({ open: false, data: null });
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to save Purchase Order"));
    }
  };

  const handleSaveGrn = async (payload, done) => {
    try {
      const res = await createGrn.mutateAsync(payload);
      toast.success(res?.message || "Goods Receipt created");
      setGrnSourcePO(null);
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create Goods Receipt"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, po } = confirmAction;
    try {
      if (type === "send") await sendPO.mutateAsync(po.id);
      else if (type === "approve") await approvePO.mutateAsync(po.id);
      else if (type === "cancel") await cancelPO.mutateAsync(po.id);
      else if (type === "delete") await deletePO.mutateAsync(po.id);
      toast.success(`PO ${po.order_no} updated`);
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Action failed"));
    }
  };

  const confirmBusy =
    sendPO.isPending || approvePO.isPending || cancelPO.isPending || deletePO.isPending;

  const confirmCopy = useMemo(() => {
    if (!confirmAction) return {};
    const { type, po } = confirmAction;
    if (type === "send") {
      return {
        title: "Send Purchase Order",
        tone: "send",
        confirmLabel: "Send to Vendor",
        description: `Mark ${po.order_no} as sent to ${po.supplier_name || "supplier"}?`,
      };
    }
    if (type === "approve") {
      return {
        title: "Approve Purchase Order",
        tone: "success",
        confirmLabel: "Approve Order",
        description: `Approve ${po.order_no} for stock receiving (GRN) and vendor billing?`,
      };
    }
    if (type === "cancel") {
      return {
        title: "Cancel Purchase Order",
        tone: "warning",
        confirmLabel: "Cancel PO",
        description: `Cancel unreceived purchase order ${po.order_no}?`,
      };
    }
    return {
      title: "Delete Draft Purchase Order",
      tone: "danger",
      confirmLabel: "Delete Draft",
      description: `Permanently delete unlinked draft order ${po.order_no}?`,
    };
  }, [confirmAction]);

  const hasFilters = Boolean(search || companyFilter || supplierFilter || statusFilter || fromDate || toDate);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Purchase Orders"
        subtitle="Raise mill requisitions, approve vendor quotes & convert directly into stock GRNs"
        icon={ClipboardList}
        accent="indigo"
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
              icon={PackageCheck}
              onClick={() => navigate(ROUTES.PURCHASE_GOODS_RECEIPTS)}
            >
              Goods Receipts
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={FileText}
              onClick={() => navigate(ROUTES.PURCHASE_INVOICES)}
            >
              Invoices
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              New Purchase Order
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total POs
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{stats.total_orders ?? 0}</div>
          <span className="text-xs text-base-content/50">{stats.draft_orders ?? 0} drafts</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Open / Approved
          </span>
          <div className="text-2xl font-black text-indigo-600 mt-1 tabular-nums">
            {stats.open_orders ?? 0}
          </div>
          <span className="text-xs text-base-content/50">Awaiting stock arrival</span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Partial / Completed
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {(stats.partially_received_orders ?? 0) + (stats.completed_orders ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">
            {stats.partially_received_orders ?? 0} partial GRN
          </span>
        </div>
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Active PO Value
          </span>
          <div className="text-2xl font-black text-primary mt-1 tabular-nums">
            {formatCompactCurrency(stats.active_order_value || 0)}
          </div>
          <span className="text-xs text-base-content/50">Excludes cancelled orders</span>
        </div>
      </div>

      {/* Spacious Two-Row Toolbar */}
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
            placeholder="Search by PO number, supplier name or reference... (Press /)"
            className="w-full lg:max-w-xl"
          />

          <div className="join rounded-2xl border border-base-300 bg-base-200/50 p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                viewMode === "table" ? "bg-primary text-primary-content shadow-sm" : "text-base-content/65"
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                viewMode === "cards" ? "bg-primary text-primary-content shadow-sm" : "text-base-content/65"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
          </div>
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
              { value: PURCHASE_ORDER_STATUSES.DRAFT, label: "Draft" },
              { value: PURCHASE_ORDER_STATUSES.SENT, label: "Sent" },
              { value: PURCHASE_ORDER_STATUSES.APPROVED, label: "Approved" },
              { value: PURCHASE_ORDER_STATUSES.PARTIALLY_RECEIVED, label: "Partially Received" },
              { value: PURCHASE_ORDER_STATUSES.COMPLETED, label: "Completed" },
              { value: PURCHASE_ORDER_STATUSES.CANCELLED, label: "Cancelled" },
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
            placeholder="Order Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "order_date")}
            options={[
              { value: "order_date", label: "Order Date" },
              { value: "order_no", label: "PO Number" },
              { value: "grand_total", label: "Grand Total" },
              { value: "order_status", label: "Status" },
              { value: "created_at", label: "Created Time" },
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

      {/* Results View */}
      {isLoading ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center text-sm text-base-content/55">
          Loading purchase orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center space-y-3">
          <ClipboardList className="w-10 h-10 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No purchase orders match your filters</p>
          <Button variant="clip-six" size="sm" icon={Plus} onClick={() => setFormModal({ open: true, data: null })}>
            Create Purchase Order
          </Button>
        </div>
      ) : viewMode === "table" ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
                <tr>
                  <th>PO #</th>
                  <th>Supplier</th>
                  <th>Dates</th>
                  <th className="text-center">Items</th>
                  <th className="text-right">Grand Total</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((po) => {
                  const st = po.order_status;
                  const canEdit = st === "draft";
                  const canSend = st === "draft";
                  const canApprove = st === "draft" || st === "sent";
                  const canReceive = st === "approved" || st === "partially_received";
                  const canCancel = st === "draft" || st === "sent" || st === "approved";

                  return (
                    <tr key={po.id} className="hover:bg-base-200/35 border-b border-base-200/60">
                      <td>
                        <button
                          type="button"
                          onClick={() => navigate(`/purchases/orders/${po.id}`)}
                          className={`${PURCHASE_CODE_BADGE_CLASS} cursor-pointer hover:scale-[1.02] transition-transform`}
                        >
                          {po.order_no}
                        </button>
                        {po.supplier_reference && (
                          <div className="text-[11px] text-base-content/55 mt-1">
                            Ref: {po.supplier_reference}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="font-bold text-sm text-base-content">
                          {po.supplier_name || "Supplier"}
                        </div>
                        <div className="text-[11px] font-mono text-base-content/55">
                          {po.supplier_code} {po.branch_name ? `• ${po.branch_name}` : ""}
                        </div>
                      </td>
                      <td>
                        <div className="text-xs font-semibold text-base-content">
                          {formatDate(po.order_date)}
                        </div>
                        {po.expected_delivery_date && (
                          <div className="text-[11px] text-base-content/55">
                            ETA: {formatDate(po.expected_delivery_date)}
                          </div>
                        )}
                      </td>
                      <td className="text-center font-bold text-xs">{po.item_count ?? 0}</td>
                      <td className="text-right">
                        <div className="text-sm font-black text-base-content tabular-nums">
                          {formatCurrency(po.grand_total)}
                        </div>
                        <div className="text-[11px] text-base-content/50 tabular-nums">
                          Tax: {formatCurrency(po.tax_amount)}
                        </div>
                      </td>
                      <td>
                        <PurchaseStatusBadge status={st} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/purchases/orders/${po.id}`)}
                            className="btn btn-ghost btn-xs btn-circle"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(po)}
                              className="btn btn-ghost btn-xs btn-circle text-indigo-600"
                              title="Edit Draft"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canSend && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "send", po })}
                              className="btn btn-ghost btn-xs btn-circle text-sky-600"
                              title="Send to Vendor"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canApprove && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "approve", po })}
                              className="btn btn-ghost btn-xs btn-circle text-emerald-600"
                              title="Approve Order"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canReceive && (
                            <button
                              type="button"
                              onClick={() => handleOpenReceiveGrn(po)}
                              className="btn btn-ghost btn-xs btn-circle text-indigo-600"
                              title="Receive Stock (Create GRN)"
                            >
                              <PackageCheck className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "cancel", po })}
                              className="btn btn-ghost btn-xs btn-circle text-amber-600"
                              title="Cancel PO"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "delete", po })}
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {orders.map((po) => (
            <div
              key={po.id}
              className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={PURCHASE_CODE_BADGE_CLASS}>{po.order_no}</span>
                  <PurchaseStatusBadge status={po.order_status} />
                </div>
                <h4 className="text-base font-black text-base-content mt-3">
                  {po.supplier_name}
                </h4>
                <p className="text-xs text-base-content/55 mt-0.5">
                  Date: {formatDate(po.order_date)} • {po.item_count ?? 0} line items
                </p>
              </div>
              <div className="flex items-end justify-between pt-3 border-t border-base-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-base-content/50 block">
                    Total Order Value
                  </span>
                  <span className="text-lg font-black text-primary tabular-nums">
                    {formatCurrency(po.grand_total)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => navigate(`/purchases/orders/${po.id}`)}
                  >
                    Open 360°
                  </Button>
                  {(po.order_status === "approved" || po.order_status === "partially_received") && (
                    <Button
                      variant="clip-six"
                      size="xs"
                      onClick={() => handleOpenReceiveGrn(po)}
                    >
                      Receive GRN
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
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

      <PurchaseOrderModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        onClose={() => setFormModal({ open: false, data: null })}
        saving={createPO.isPending || updatePO.isPending}
        onSubmit={handleSavePO}
      />

      <GoodsReceiptModal
        isOpen={Boolean(grnSourcePO)}
        sourcePurchaseOrder={grnSourcePO}
        onClose={() => setGrnSourcePO(null)}
        saving={createGrn.isPending}
        onSubmit={handleSaveGrn}
      />

      <PurchaseConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        highlightCode={confirmAction?.po?.order_no}
        confirmLabel={confirmCopy.confirmLabel}
        tone={confirmCopy.tone}
        loading={confirmBusy}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
