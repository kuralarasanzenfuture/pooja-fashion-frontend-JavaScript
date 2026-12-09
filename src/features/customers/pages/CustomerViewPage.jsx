import { useState, useMemo } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Edit2,
  Trash2,
  RefreshCw,
  MapPin,
  UserCheck,
  FileText,
  FileSpreadsheet,
  CreditCard,
  Building,
  Phone,
  Mail,
  ShieldAlert,
  Plus,
  Copy,
  Check,
  AlertCircle,
  Eye,
  Receipt,
  Calendar,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs, AnimatedTabContent } from "../../../common/components/tabs/index.js";
import { toast } from "../../../common/components/toast/index.js";
import {
  useCustomerSummary,
  useUpdateCustomer,
  useUpdateCustomerStatus,
  useDeleteCustomer,
} from "../hooks/useCustomers.js";
import { useCustomerBalance } from "../hooks/useCustomerTransactions.js";
import { useCustomerReceiptsByCustomer } from "../hooks/useCustomerReceipts.js";
import CustomerThumb from "../components/CustomerThumb.jsx";
import CustomerGroupBadge from "../components/CustomerGroupBadge.jsx";
import CustomerFormModal from "../components/CustomerFormModal.jsx";
import CustomerStatusModal from "../components/CustomerStatusModal.jsx";
import CustomerDeleteModal from "../components/CustomerDeleteModal.jsx";
import CustomerAddressesTab from "../components/CustomerAddressesTab.jsx";
import CustomerContactsTab from "../components/CustomerContactsTab.jsx";
import CustomerDocumentsTab from "../components/CustomerDocumentsTab.jsx";
import CustomerStatementPanel from "../components/CustomerStatementPanel.jsx";
import CustomerTransactionModal from "../components/CustomerTransactionModal.jsx";
import CustomerReceiptModal from "../components/CustomerReceiptModal.jsx";
import CustomerReceiptDetailsModal from "../components/CustomerReceiptDetailsModal.jsx";
import {
  CUSTOMER_STATUS_META,
  CUSTOMER_CODE_BADGE_CLASS,
  CUSTOMER_TYPE_LABELS,
  GST_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  RECEIPT_STATUS_META,
  extractList,
  extractCustomerError,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "../utils/customerHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function CustomerViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get("tab") || "overview";
  const [copiedKey, setCopiedKey] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [inspectReceiptId, setInspectReceiptId] = useState(null);

  const {
    data: summaryResp,
    isLoading,
    isError,
    error,
    refetch,
  } = useCustomerSummary(id);
  const { data: balanceResp, refetch: refetchBalance } = useCustomerBalance(id, {}, {
    enabled: Boolean(id),
  });
  const { data: custReceiptsResp, refetch: refetchReceipts } = useCustomerReceiptsByCustomer(
    id,
    {},
    { enabled: Boolean(id) }
  );

  const updateMut = useUpdateCustomer();
  const statusMut = useUpdateCustomerStatus();
  const deleteMut = useDeleteCustomer();

  const customer = summaryResp?.data || summaryResp || null;
  const balance = balanceResp?.data || balanceResp || null;
  const receipts = useMemo(
    () => extractList(custReceiptsResp, ["receipts"]),
    [custReceiptsResp]
  );

  const handleTabChange = (tabId) => {
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const handleCopy = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleEditSubmit = async ({ payload }) => {
    try {
      await updateMut.mutateAsync({ id: customer.id, data: payload });
      toast.success("Customer profile updated.");
      refetch();
      return true;
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to update customer."));
      return false;
    }
  };

  const handleStatusConfirm = async (status) => {
    try {
      await statusMut.mutateAsync({ id: customer.id, status });
      toast.success(`Customer status updated to ${status}.`);
      setStatusOpen(false);
      refetch();
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to update status."));
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      await deleteMut.mutateAsync(customer.id);
      toast.success(`Customer "${customer.display_name}" deleted.`);
      navigate(ROUTES.CUSTOMERS, { replace: true });
    } catch (err) {
      toast.error(extractCustomerError(err, "Cannot delete customer with linked records."));
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[450px] flex flex-col items-center justify-center gap-3">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="text-xs font-semibold text-base-content/60">Loading customer 360° profile...</p>
      </div>
    );
  }

  if (isError || !customer) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-base-content">Customer Not Found</h2>
        <p className="text-xs text-base-content/60 max-w-md">
          {extractCustomerError(error, "The requested customer record could not be loaded.")}
        </p>
        <Button
          variant="outline"
          size="sm"
          icon={ArrowLeft}
          onClick={() => navigate(ROUTES.CUSTOMERS)}
        >
          Back to Customers
        </Button>
      </div>
    );
  }

  const st = CUSTOMER_STATUS_META[customer.status] || CUSTOMER_STATUS_META.active;
  const outstanding = Number(balance?.outstanding_balance ?? customer.outstanding_balance ?? 0);
  const creditLimit = Number(customer.credit_limit || 0);
  const utilizationPct =
    creditLimit > 0 ? Math.min(100, Math.max(0, (outstanding / creditLimit) * 100)) : 0;

  const addresses = Array.isArray(customer.addresses) ? customer.addresses : [];
  const contacts = Array.isArray(customer.contacts) ? customer.contacts : [];
  const documents = Array.isArray(customer.documents) ? customer.documents : [];

  const tabs = [
    { id: "overview", label: "Overview", icon: Eye },
    { id: "addresses", label: `Addresses (${addresses.length})`, icon: MapPin },
    { id: "contacts", label: `Contacts (${contacts.length})`, icon: UserCheck },
    { id: "documents", label: `Documents (${documents.length})`, icon: FileText },
    { id: "statement", label: "Ledger & Statement", icon: FileSpreadsheet },
    { id: "receipts", label: `Receipts (${receipts.length})`, icon: CreditCard },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* Top Action Header */}
      <div className="rounded-3xl bg-base-100 border border-base-300 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-base-200">
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => navigate(ROUTES.CUSTOMERS)}
            >
              Customers
            </Button>
            <span className="text-xs text-base-content/50 hidden sm:inline">
              / <span className="font-mono font-bold text-primary">{customer.customer_code}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-bottom" data-tip="Refresh Profile">
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => {
                  refetch();
                  refetchBalance();
                  refetchReceipts();
                }}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={ShieldAlert}
              onClick={() => setStatusOpen(true)}
            >
              Status
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Plus}
              onClick={() => setTxModalOpen(true)}
            >
              Post Entry
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={CreditCard}
              onClick={() => setReceiptModalOpen(true)}
            >
              Collect Payment
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Edit2}
              onClick={() => setEditOpen(true)}
            >
              Edit
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={Trash2}
              onClick={() => setDeleteOpen(true)}
            />
          </div>
        </div>

        {/* Hero Identity + Live Balance Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <CustomerThumb
              name={customer.display_name}
              customerType={customer.customer_type}
              size="lg"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-base-content tracking-tight">
                  {customer.display_name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${st.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                  {st.label}
                </span>
                {customer.group_name && (
                  <CustomerGroupBadge name={customer.group_name} size="sm" />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-base-content/70">
                <button
                  type="button"
                  onClick={() => handleCopy(customer.customer_code, "code")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg font-mono font-bold hover:brightness-95 transition-all cursor-pointer ${CUSTOMER_CODE_BADGE_CLASS}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-primary/70 shrink-0" />
                  <span>{customer.customer_code}</span>
                  {copiedKey === "code" ? (
                    <Check className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Copy className="w-3 h-3 opacity-60" />
                  )}
                </button>
                <span>{CUSTOMER_TYPE_LABELS[customer.customer_type] || customer.customer_type}</span>
                {customer.company_name && (
                  <span className="inline-flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-base-content/40" /> {customer.company_name}
                  </span>
                )}
                {customer.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-base-content/40" /> {customer.phone}
                  </span>
                )}
                {customer.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-base-content/40" /> {customer.email}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0 lg:min-w-[380px]">
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/55 block">
                Outstanding
              </span>
              <span
                className={`text-sm sm:text-base font-black font-mono mt-0.5 block ${
                  outstanding > 0
                    ? "text-rose-600"
                    : outstanding < 0
                    ? "text-emerald-600"
                    : "text-base-content"
                }`}
              >
                {formatCurrency(Math.abs(outstanding))}{" "}
                <span className="text-[10px]">{outstanding > 0 ? "Dr" : outstanding < 0 ? "Cr" : ""}</span>
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/55 block">
                Credit Limit
              </span>
              <span className="text-sm sm:text-base font-black font-mono text-base-content mt-0.5 block">
                {formatCurrency(creditLimit, false)}
              </span>
              <span className="text-[10px] text-base-content/50">
                {customer.credit_days > 0 ? `Net ${customer.credit_days}d` : "Cash"}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/55 block">
                Total Receipts
              </span>
              <span className="text-sm sm:text-base font-black font-mono text-emerald-600 mt-0.5 block">
                {formatCurrency(balance?.total_credit ?? customer.total_credit ?? 0, false)}
              </span>
              <span className="text-[10px] text-base-content/50">
                {balance?.transaction_count ?? 0} txns
              </span>
            </div>
          </div>
        </div>

        {creditLimit > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-semibold text-base-content/65">
              <span>Credit Utilization ({utilizationPct.toFixed(0)}%)</span>
              <span>
                Available Credit:{" "}
                <strong className="font-mono text-base-content">
                  {formatCurrency(Math.max(0, creditLimit - outstanding))}
                </strong>
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-base-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  utilizationPct >= 90
                    ? "bg-rose-500"
                    : utilizationPct >= 65
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${utilizationPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Section Tabs */}
        <div className="pt-2 overflow-x-auto no-scrollbar">
          <SlidingTabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={handleTabChange}
            variant="underline"
            size="sm"
          />
        </div>
      </div>

      {/* Tab Panel Body */}
      <AnimatedTabContent activeTab={activeTab}>
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-3xl bg-base-100 border border-base-300 p-6 space-y-5">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-primary flex items-center gap-2">
                <Receipt className="w-4 h-4" /> Profile & Compliance Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">Display / Ledger Name</span>
                  <span className="font-bold text-sm text-base-content">{customer.display_name}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">Business / Legal Name</span>
                  <span className="font-bold text-sm text-base-content">
                    {customer.business_name || "—"}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">GST Registration Type</span>
                  <span className="font-semibold text-base-content">
                    {GST_TYPE_LABELS[customer.gst_registration_type] ||
                      customer.gst_registration_type}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">GSTIN / PAN</span>
                  <span className="font-mono font-bold text-base-content">
                    {customer.gstin || "No GSTIN"} • {customer.pan_number || "No PAN"}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">Phone / Alternate</span>
                  <span className="font-semibold text-base-content">
                    {customer.phone || "—"}
                    {customer.alternate_phone ? ` / ${customer.alternate_phone}` : ""}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">Special Dates</span>
                  <span className="font-semibold text-base-content flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    DOB: {formatDate(customer.date_of_birth)} • Anniv:{" "}
                    {formatDate(customer.anniversary_date)}
                  </span>
                </div>
              </div>

              {customer.notes && (
                <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 text-xs">
                  <span className="font-bold text-base-content/70 block mb-1">Remarks / Notes</span>
                  <p className="text-base-content/85 whitespace-pre-line">{customer.notes}</p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl bg-base-100 border border-base-300 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-base-content/70">
                    Addresses ({addresses.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleTabChange("addresses")}
                    className="text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
                {addresses.slice(0, 2).map((a) => (
                  <div key={a.id} className="p-3 rounded-2xl bg-base-200/40 border border-base-300 text-xs">
                    <p className="font-bold text-base-content">{a.address_line1}</p>
                    <p className="text-base-content/60">
                      {a.city}, {a.state} {a.postal_code || ""}
                    </p>
                  </div>
                ))}
                {addresses.length === 0 && (
                  <p className="text-xs text-base-content/50">No addresses added yet.</p>
                )}
              </div>

              <div className="rounded-3xl bg-base-100 border border-base-300 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-base-content/70">
                    Key Contacts ({contacts.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleTabChange("contacts")}
                    className="text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
                {contacts.slice(0, 2).map((ct) => (
                  <div key={ct.id} className="p-3 rounded-2xl bg-base-200/40 border border-base-300 text-xs">
                    <p className="font-bold text-base-content">{ct.contact_name}</p>
                    <p className="text-base-content/60">
                      {ct.designation || "Contact"} • {ct.phone || ct.email || "—"}
                    </p>
                  </div>
                ))}
                {contacts.length === 0 && (
                  <p className="text-xs text-base-content/50">No secondary contacts added yet.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "addresses" && (
          <div className="rounded-3xl bg-base-100 border border-base-300 p-6">
            <CustomerAddressesTab
              customerId={customer.id}
              customerName={customer.display_name}
            />
          </div>
        )}

        {activeTab === "contacts" && (
          <div className="rounded-3xl bg-base-100 border border-base-300 p-6">
            <CustomerContactsTab
              customerId={customer.id}
              customerName={customer.display_name}
            />
          </div>
        )}

        {activeTab === "documents" && (
          <div className="rounded-3xl bg-base-100 border border-base-300 p-6">
            <CustomerDocumentsTab
              customerId={customer.id}
              companyId={customer.company_id}
              customerName={customer.display_name}
            />
          </div>
        )}

        {activeTab === "statement" && (
          <div className="rounded-3xl bg-base-100 border border-base-300 p-6">
            <CustomerStatementPanel
              customerId={customer.id}
              onPostTransaction={() => setTxModalOpen(true)}
              onCollectReceipt={() => setReceiptModalOpen(true)}
            />
          </div>
        )}

        {activeTab === "receipts" && (
          <div className="rounded-3xl bg-base-100 border border-base-300 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-base-content">
                  Customer Payment Receipts
                </h3>
                <p className="text-xs text-base-content/60">
                  Payment history and sales invoice allocations for {customer.display_name}.
                </p>
              </div>
              <Button
                variant="clip-six"
                size="sm"
                icon={Plus}
                onClick={() => setReceiptModalOpen(true)}
              >
                Collect Payment
              </Button>
            </div>

            <div className="overflow-x-auto border border-base-200 rounded-2xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-base-200/50 border-b border-base-200 text-[11px] font-bold uppercase text-base-content/60">
                    <th className="py-3 px-4">Receipt No</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Allocated</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {receipts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-base-content/50">
                        No payment receipts collected for this customer yet.
                      </td>
                    </tr>
                  ) : (
                    receipts.map((r) => {
                      const rst = RECEIPT_STATUS_META[r.status] || RECEIPT_STATUS_META.posted;
                      return (
                        <tr key={r.id} className="hover:bg-base-200/40">
                          <td className="py-3 px-4 font-mono font-bold text-primary">
                            {r.receipt_no}
                          </td>
                          <td className="py-3 px-4 text-xs text-base-content/75">
                            {formatDateTime(r.receipt_date)}
                          </td>
                          <td className="py-3 px-4">
                            {PAYMENT_METHOD_LABELS[r.payment_method] || r.payment_method}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-black">
                            {formatCurrency(r.amount)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-emerald-600 font-semibold">
                            {formatCurrency(r.allocated_amount)}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${rst.badge}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${rst.dot}`} />
                              {rst.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => setInspectReceiptId(r.id)}
                            >
                              Manage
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
        )}
      </AnimatedTabContent>

      <CustomerFormModal
        isOpen={editOpen}
        initialData={customer}
        saving={updateMut.isPending}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEditSubmit}
      />

      <CustomerStatusModal
        isOpen={statusOpen}
        customer={customer}
        isUpdating={statusMut.isPending}
        onClose={() => setStatusOpen(false)}
        onConfirm={handleStatusConfirm}
      />

      <CustomerDeleteModal
        isOpen={deleteOpen}
        customer={customer}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
      />

      <CustomerTransactionModal
        isOpen={txModalOpen}
        defaultCompanyId={customer.company_id}
        defaultCustomerId={customer.id}
        onClose={() => setTxModalOpen(false)}
        onSuccess={() => {
          refetch();
          refetchBalance();
        }}
      />

      <CustomerReceiptModal
        isOpen={receiptModalOpen}
        defaultCompanyId={customer.company_id}
        defaultCustomerId={customer.id}
        onClose={() => setReceiptModalOpen(false)}
        onSuccess={() => {
          refetch();
          refetchBalance();
          refetchReceipts();
        }}
      />

      <CustomerReceiptDetailsModal
        isOpen={Boolean(inspectReceiptId)}
        receiptId={inspectReceiptId}
        onClose={() => setInspectReceiptId(null)}
      />
    </div>
  );
}

