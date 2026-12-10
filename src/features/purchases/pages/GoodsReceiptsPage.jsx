import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  PackageCheck,
  Plus,
  RefreshCw,
  Building,
  ArrowUpDown,
  Warehouse,
  Eye,
  Pencil,
  CheckCircle2,
  FileText,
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
import { getGoodsReceiptById } from "../services/goodsReceiptService.js";
import {
  useGoodsReceipts,
  useCreateGoodsReceipt,
  useUpdateGoodsReceipt,
  usePostGoodsReceipt,
  useCancelGoodsReceipt,
  useDeleteGoodsReceipt,
} from "../hooks/useGoodsReceipts.js";
import { useCreatePurchaseInvoice } from "../hooks/usePurchaseInvoices.js";
import { useAllStockLocations } from "../hooks/usePurchaseLookups.js";
import PurchaseSearchBar from "../components/PurchaseSearchBar.jsx";
import PurchaseStatusBadge from "../components/PurchaseStatusBadge.jsx";
import GoodsReceiptModal from "../components/GoodsReceiptModal.jsx";
import PurchaseInvoiceModal from "../components/PurchaseInvoiceModal.jsx";
import PurchaseConfirmActionModal from "../components/PurchaseConfirmActionModal.jsx";
import {
  GOODS_RECEIPT_STATUSES,
  PURCHASE_CODE_BADGE_CLASS,
  extractEntity,
  extractList,
  extractMeta,
  extractPurchaseError,
  formatDate,
  formatSupplierOption,
} from "../utils/purchaseHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function GoodsReceiptsPage() {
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
  const [locationFilter, setLocationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("receipt_date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [billGrnSource, setBillGrnSource] = useState(null);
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

  const { data: locResp } = useAllStockLocations(
    activeCompanyScope ? { company_id: activeCompanyScope } : {}
  );
  const locationOptions = useMemo(
    () => [
      { value: "", label: "All Locations" },
      ...extractList(locResp, ["stock_locations"]).map((l) => ({
        value: String(l.id),
        label: `${l.location_name} (${l.location_code || ""})`,
      })),
    ],
    [locResp]
  );

  const queryParams = {
    page,
    limit,
    sort_by: sortBy,
    sort_order: sortOrder,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
    ...(supplierFilter ? { supplier_id: Number(supplierFilter) } : {}),
    ...(locationFilter ? { stock_location_id: Number(locationFilter) } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(fromDate ? { from_date: fromDate } : {}),
    ...(toDate ? { to_date: toDate } : {}),
  };

  const { data: listResp, isLoading, isFetching, refetch } = useGoodsReceipts(queryParams);
  const grns = useMemo(() => extractList(listResp, ["goods_receipts"]), [listResp]);
  const meta = useMemo(
    () => extractMeta(listResp, page, limit, grns.length),
    [listResp, page, limit, grns.length]
  );

  const createGrn = useCreateGoodsReceipt();
  const updateGrn = useUpdateGoodsReceipt();
  const postGrn = usePostGoodsReceipt();
  const cancelGrn = useCancelGoodsReceipt();
  const deleteGrn = useDeleteGoodsReceipt();
  const createInvoice = useCreatePurchaseInvoice();

  const handleOpenEdit = async (grn) => {
    try {
      const fullRes = await getGoodsReceiptById(grn.id);
      setFormModal({ open: true, data: extractEntity(fullRes) || grn });
    } catch {
      setFormModal({ open: true, data: grn });
    }
  };

  const handleOpenBillFromGrn = async (grn) => {
    try {
      const fullRes = await getGoodsReceiptById(grn.id);
      setBillGrnSource(extractEntity(fullRes) || grn);
    } catch {
      setBillGrnSource(grn);
    }
  };

  const handleSaveGrn = async (payload, done) => {
    try {
      if (formModal.data?.id) {
        const res = await updateGrn.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success(res?.message || "Goods Receipt updated");
      } else {
        const res = await createGrn.mutateAsync(payload);
        toast.success(res?.message || "Goods Receipt created");
      }
      setFormModal({ open: false, data: null });
      done?.();
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to save Goods Receipt"));
    }
  };

  const handleSaveBill = async (payload, done) => {
    try {
      const res = await createInvoice.mutateAsync(payload);
      const created = extractEntity(res);
      toast.success(res?.message || "Purchase Invoice created from GRN");
      setBillGrnSource(null);
      done?.();
      if (created?.id) navigate(`/purchases/invoices/${created.id}`);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Failed to create invoice"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    const { type, grn } = confirmAction;
    try {
      if (type === "post") await postGrn.mutateAsync(grn.id);
      else if (type === "cancel") await cancelGrn.mutateAsync(grn.id);
      else if (type === "delete") await deleteGrn.mutateAsync(grn.id);
      toast.success(`GRN ${grn.grn_number} updated`);
      setConfirmAction(null);
    } catch (err) {
      toast.error(extractPurchaseError(err, "Action failed"));
    }
  };

  const hasFilters = Boolean(
    search || companyFilter || supplierFilter || locationFilter || statusFilter || fromDate || toDate
  );

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Goods Receipts (GRN)"
        subtitle="Inspect supplier inward consignments, split accepted/rejected qty & post directly to stock"
        icon={PackageCheck}
        accent="emerald"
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
              onClick={() => navigate(ROUTES.PURCHASE_ORDERS)}
            >
              Purchase Orders
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              New Goods Receipt
            </Button>
          </div>
        }
      />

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
            placeholder="Search by GRN number, challan ref or supplier... (Press /)"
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
              { value: GOODS_RECEIPT_STATUSES.DRAFT, label: "Draft" },
              { value: GOODS_RECEIPT_STATUSES.POSTED, label: "Posted to Stock" },
              { value: GOODS_RECEIPT_STATUSES.CANCELLED, label: "Cancelled" },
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

          <MasterFilterDropdown
            label="Location"
            icon={Warehouse}
            value={locationFilter}
            onChange={(val) => {
              setLocationFilter(val);
              setPage(1);
            }}
            options={locationOptions}
          />

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setSupplierFilter("");
                setLocationFilter("");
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
            placeholder="Receipt Date Range"
          />

          <MasterFilterDropdown
            label="Sort"
            icon={ArrowUpDown}
            value={sortBy}
            onChange={(val) => setSortBy(val || "receipt_date")}
            options={[
              { value: "receipt_date", label: "Receipt Date" },
              { value: "grn_number", label: "GRN Number" },
              { value: "status", label: "Status" },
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
                setLocationFilter("");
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
          Loading goods receipts...
        </div>
      ) : grns.length === 0 ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center space-y-3">
          <PackageCheck className="w-10 h-10 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No goods receipts found</p>
          <Button variant="clip-six" size="sm" icon={Plus} onClick={() => setFormModal({ open: true, data: null })}>
            Record Goods Receipt
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead className="bg-base-200/50 text-[11px] uppercase tracking-wider text-base-content/60">
                <tr>
                  <th>GRN #</th>
                  <th>Supplier</th>
                  <th>Warehouse / Location</th>
                  <th>Linked PO</th>
                  <th>Receipt Date</th>
                  <th className="text-center">Items</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {grns.map((grn) => {
                  const isDraft = grn.status === "draft";
                  const isPosted = grn.status === "posted";
                  return (
                    <tr key={grn.id} className="hover:bg-base-200/35 border-b border-base-200/60">
                      <td>
                        <button
                          type="button"
                          onClick={() => navigate(`/purchases/goods-receipts/${grn.id}`)}
                          className={`${PURCHASE_CODE_BADGE_CLASS} cursor-pointer`}
                        >
                          {grn.grn_number}
                        </button>
                        {grn.supplier_delivery_reference && (
                          <div className="text-[11px] text-base-content/55 mt-1">
                            Challan: {grn.supplier_delivery_reference}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="font-bold text-sm text-base-content">
                          {grn.supplier_name}
                        </div>
                        <div className="text-[11px] font-mono text-base-content/55">
                          {grn.supplier_code}
                        </div>
                      </td>
                      <td>
                        <div className="font-semibold text-xs text-base-content">
                          {grn.location_name || "Main"}
                        </div>
                        <div className="text-[11px] font-mono text-base-content/55">
                          {grn.location_code} {grn.branch_name ? `• ${grn.branch_name}` : ""}
                        </div>
                      </td>
                      <td>
                        {grn.order_no ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/purchases/orders/${grn.purchase_order_id}`)}
                            className="font-mono text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                          >
                            {grn.order_no}
                          </button>
                        ) : (
                          <span className="text-xs text-base-content/45">Direct Receipt</span>
                        )}
                      </td>
                      <td className="text-xs font-semibold">{formatDate(grn.receipt_date)}</td>
                      <td className="text-center font-bold text-xs">{grn.item_count ?? 0}</td>
                      <td>
                        <PurchaseStatusBadge status={grn.status} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/purchases/goods-receipts/${grn.id}`)}
                            className="btn btn-ghost btn-xs btn-circle"
                            title="Inspect GRN"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isDraft && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(grn)}
                                className="btn btn-ghost btn-xs btn-circle text-indigo-600"
                                title="Edit Draft"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "post", grn })}
                                className="btn btn-ghost btn-xs btn-circle text-emerald-600"
                                title="Post to Stock"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "cancel", grn })}
                                className="btn btn-ghost btn-xs btn-circle text-amber-600"
                                title="Cancel GRN"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmAction({ type: "delete", grn })}
                                className="btn btn-ghost btn-xs btn-circle text-rose-500"
                                title="Delete Draft"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {isPosted && (
                            <button
                              type="button"
                              onClick={() => handleOpenBillFromGrn(grn)}
                              className="btn btn-ghost btn-xs btn-circle text-violet-600"
                              title="Create Purchase Invoice"
                            >
                              <FileText className="w-3.5 h-3.5" />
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

      <GoodsReceiptModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        onClose={() => setFormModal({ open: false, data: null })}
        saving={createGrn.isPending || updateGrn.isPending}
        onSubmit={handleSaveGrn}
      />

      <PurchaseInvoiceModal
        isOpen={Boolean(billGrnSource)}
        sourceGoodsReceipt={billGrnSource}
        onClose={() => setBillGrnSource(null)}
        saving={createInvoice.isPending}
        onSubmit={handleSaveBill}
      />

      <PurchaseConfirmActionModal
        isOpen={Boolean(confirmAction)}
        highlightCode={confirmAction?.grn?.grn_number}
        title={
          confirmAction?.type === "post"
            ? "Post GRN to Inventory"
            : confirmAction?.type === "cancel"
            ? "Cancel Goods Receipt"
            : "Delete Draft GRN"
        }
        tone={
          confirmAction?.type === "post"
            ? "stock"
            : confirmAction?.type === "cancel"
            ? "warning"
            : "danger"
        }
        confirmLabel={
          confirmAction?.type === "post"
            ? "Post to Stock"
            : confirmAction?.type === "cancel"
            ? "Cancel GRN"
            : "Delete Draft"
        }
        description={
          confirmAction?.type === "post"
            ? `Posting ${confirmAction?.grn?.grn_number} will increment sellable stock balances in ${
                confirmAction?.grn?.location_name || "the selected warehouse"
              } atomically.`
            : confirmAction?.type === "cancel"
            ? `Cancel draft GRN ${confirmAction?.grn?.grn_number}?`
            : `Permanently delete unposted GRN ${confirmAction?.grn?.grn_number}?`
        }
        loading={postGrn.isPending || cancelGrn.isPending || deleteGrn.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
