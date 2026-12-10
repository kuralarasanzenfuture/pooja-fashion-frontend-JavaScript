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
  Landmark,
  FileSpreadsheet,
  Banknote,
  Building,
  Phone,
  Mail,
  Globe,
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
  useSupplierSummary,
  useUpdateSupplierStatus,
  useDeleteSupplier,
} from "../hooks/useSuppliers.js";
import {
  useSupplierBalance,
  useCreateSupplierTransaction,
} from "../hooks/useSupplierTransactions.js";
import SupplierThumb from "../components/SupplierThumb.jsx";
import SupplierGroupBadge from "../components/SupplierGroupBadge.jsx";
import SupplierStatusModal from "../components/SupplierStatusModal.jsx";
import SupplierDeleteModal from "../components/SupplierDeleteModal.jsx";
import SupplierAddressesTab from "../components/SupplierAddressesTab.jsx";
import SupplierContactsTab from "../components/SupplierContactsTab.jsx";
import SupplierBankAccountsTab from "../components/SupplierBankAccountsTab.jsx";
import SupplierDocumentsTab from "../components/SupplierDocumentsTab.jsx";
import SupplierStatementPanel from "../components/SupplierStatementPanel.jsx";
import SupplierTransactionModal from "../components/SupplierTransactionModal.jsx";
import SupplierPaymentModal from "../components/SupplierPaymentModal.jsx";
import {
  SUPPLIER_STATUS_META,
  SUPPLIER_CODE_BADGE_CLASS,
  SUPPLIER_TYPE_LABELS,
  SUPPLIER_GST_LABELS,
  extractSupplierError,
  formatCurrency,
  formatDate,
} from "../utils/supplierHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function SupplierViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const [copiedKey, setCopiedKey] = useState(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);

  const { data: sumResp, isLoading, isError, error, refetch } = useSupplierSummary(id);
  const { data: balResp, refetch: refetchBal } = useSupplierBalance(id, {}, { enabled: Boolean(id) });

  const statusMut = useUpdateSupplierStatus();
  const deleteMut = useDeleteSupplier();
  const createTxMut = useCreateSupplierTransaction();

  const supplier = sumResp?.data || sumResp || null;
  const balance = balResp?.data || balResp || null;

  const addressesCount = Array.isArray(supplier?.addresses) ? supplier.addresses.length : 0;
  const contactsCount = Array.isArray(supplier?.contacts) ? supplier.contacts.length : 0;
  const banksCount = Array.isArray(supplier?.bank_accounts) ? supplier.bank_accounts.length : 0;
  const docsCount = Array.isArray(supplier?.documents) ? supplier.documents.length : 0;

  const tabs = useMemo(
    () => [
      { id: "overview", label: "Overview", icon: Eye },
      { id: "addresses", label: `Addresses (${addressesCount})`, icon: MapPin },
      { id: "contacts", label: `Contacts (${contactsCount})`, icon: UserCheck },
      { id: "banks", label: `Bank Accounts (${banksCount})`, icon: Landmark },
      { id: "documents", label: `Documents (${docsCount})`, icon: FileText },
      { id: "ledger", label: "Ledger & Statement", icon: FileSpreadsheet },
    ],
    [addressesCount, contactsCount, banksCount, docsCount]
  );

  const handleTabChange = (nextTab) => {
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const handleCopy = (val, key) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleConfirmStatus = async (status) => {
    try {
      await statusMut.mutateAsync({ id, status });
      toast.success(`Supplier status updated to ${status}.`);
      setStatusModalOpen(false);
      refetch();
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  const handleConfirmDelete = async () => {
    try {
      await deleteMut.mutateAsync(id);
      toast.success("Supplier deleted.");
      navigate(ROUTES.SUPPLIERS);
    } catch (err) {
      toast.error(extractSupplierError(err, "Cannot delete supplier with ledger history."));
    }
  };

  const handleCreateTx = async (payload) => {
    try {
      await createTxMut.mutateAsync(payload);
      toast.success("Supplier ledger entry posted.");
      refetch();
      refetchBal();
      return true;
    } catch (err) {
      toast.error(extractSupplierError(err));
      return false;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center gap-3">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="text-xs font-semibold text-base-content/60">
          Loading Supplier 360° Profile...
        </p>
      </div>
    );
  }

  if (isError || !supplier) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-base-content">Supplier Not Found</h2>
        <p className="text-xs text-base-content/60 max-w-md">
          {extractSupplierError(error, "The requested supplier profile could not be loaded.")}
        </p>
        <Button variant="outline" size="sm" icon={ArrowLeft} onClick={() => navigate(ROUTES.SUPPLIERS)}>
          Back to Suppliers
        </Button>
      </div>
    );
  }

  const st = SUPPLIER_STATUS_META[supplier.status] || SUPPLIER_STATUS_META.active;
  const outstanding = Number(balance?.outstanding_payable ?? supplier.outstanding_balance ?? 0);
  const creditLimit = Number(supplier.credit_limit || 0);
  const utilizationPct =
    creditLimit > 0 ? Math.min(100, Math.max(0, (outstanding / creditLimit) * 100)) : 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Sticky Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate(ROUTES.SUPPLIERS)}
          >
            Suppliers
          </Button>
          <span className="text-xs text-base-content/40">/</span>
          <span className="font-mono text-xs font-bold text-primary">{supplier.supplier_code}</span>
        </div>

        <div className="flex flex-wrap items-center sm:justify-end gap-2">
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={() => refetch()} />
          <Button
            variant="outline"
            size="sm"
            icon={ShieldAlert}
            onClick={() => setStatusModalOpen(true)}
          >
            Status
          </Button>
          <Button variant="outline" size="sm" icon={Plus} onClick={() => setTxModalOpen(true)}>
            Post Entry
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Banknote}
            onClick={() => setPayModalOpen(true)}
          >
            Pay Supplier
          </Button>
          <Button
            variant="clip-six"
            size="sm"
            icon={Edit2}
            onClick={() => navigate(`/suppliers/edit/${supplier.id}`)}
          >
            Edit
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            onClick={() => setDeleteModalOpen(true)}
          />
        </div>
      </div>

      {/* Hero Profile Card */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <SupplierThumb
              name={supplier.display_name || supplier.supplier_name}
              supplierType={supplier.supplier_type}
              size="lg"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-base-content tracking-tight">
                  {supplier.display_name || supplier.supplier_name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${st.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                  {st.label}
                </span>
                {supplier.group_name && (
                  <SupplierGroupBadge
                    name={supplier.group_name}
                    code={supplier.group_code}
                    size="sm"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-base-content/70">
                <button
                  type="button"
                  onClick={() => handleCopy(supplier.supplier_code, "code")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg font-mono font-bold hover:brightness-95 transition-all cursor-pointer ${SUPPLIER_CODE_BADGE_CLASS}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-primary/70 shrink-0" />
                  <span>{supplier.supplier_code}</span>
                  {copiedKey === "code" ? (
                    <Check className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Copy className="w-3 h-3 opacity-60" />
                  )}
                </button>
                <span>{SUPPLIER_TYPE_LABELS[supplier.supplier_type] || supplier.supplier_type}</span>
                {supplier.company_name && (
                  <span className="inline-flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-base-content/40" /> {supplier.company_name}
                  </span>
                )}
                {supplier.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-base-content/40" /> {supplier.phone}
                  </span>
                )}
                {supplier.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-base-content/40" /> {supplier.email}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0 lg:min-w-[380px]">
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/55 block">
                Net Payable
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
                <span className="text-[10px]">
                  {outstanding > 0 ? "Cr" : outstanding < 0 ? "Adv" : ""}
                </span>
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
                {supplier.credit_days > 0 ? `Net ${supplier.credit_days}d` : "Cash"}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/55 block">
                Total Paid (Dr)
              </span>
              <span className="text-sm sm:text-base font-black font-mono text-emerald-600 mt-0.5 block">
                {formatCurrency(balance?.total_debit ?? supplier.total_debit ?? 0, false)}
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
              <span>Payable Exposure ({utilizationPct.toFixed(0)}%)</span>
              <span>
                Remaining Credit Line:{" "}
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
                <Receipt className="w-4 h-4" /> Firm Identity & Compliance Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">Legal / Mill Name</span>
                  <span className="font-bold text-sm text-base-content">
                    {supplier.supplier_name}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">Display / Ledger Name</span>
                  <span className="font-bold text-sm text-base-content">
                    {supplier.display_name || supplier.supplier_name}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">GST Registration Type</span>
                  <span className="font-semibold text-base-content">
                    {SUPPLIER_GST_LABELS[supplier.gst_registration_type] ||
                      supplier.gst_registration_type}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">GSTIN / PAN</span>
                  <span className="font-mono font-bold text-base-content">
                    {supplier.gstin || "No GSTIN"} • {supplier.pan_number || "No PAN"}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">Phone / Alternate</span>
                  <span className="font-semibold text-base-content">
                    {supplier.phone || "—"}
                    {supplier.alternate_phone ? ` / ${supplier.alternate_phone}` : ""}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
                  <span className="text-base-content/55 block">Primary Contact & Website</span>
                  <div className="font-semibold text-base-content">
                    {supplier.contact_person || "—"}
                    {supplier.website && (
                      <a
                        href={
                          supplier.website.startsWith("http")
                            ? supplier.website
                            : `https://${supplier.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 ml-2 text-primary hover:underline"
                      >
                        <Globe className="w-3 h-3" /> Web
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {supplier.notes && (
                <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-xs">
                  <span className="font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block mb-1">
                    Internal Sourcing Notes
                  </span>
                  <p className="text-base-content/80">{supplier.notes}</p>
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-base-100 border border-base-300 p-6 space-y-4">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-primary flex items-center gap-2">
                <Calendar className="w-4 h-4" /> Payables & Credit Policy
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-base-200">
                  <span className="text-base-content/60">Opening Balance</span>
                  <span className="font-mono font-bold">
                    {formatCurrency(supplier.opening_balance)}{" "}
                    <span className="uppercase">{supplier.opening_balance_type}</span>
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-base-200">
                  <span className="text-base-content/60">Total Billed / Credited (Cr)</span>
                  <span className="font-mono font-bold text-rose-600">
                    {formatCurrency(balance?.total_credit ?? supplier.total_credit ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-base-200">
                  <span className="text-base-content/60">Total Settled / Paid (Dr)</span>
                  <span className="font-mono font-bold text-emerald-600">
                    {formatCurrency(balance?.total_debit ?? supplier.total_debit ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-base-200">
                  <span className="text-base-content/60">Saved Settlement Banks</span>
                  <button
                    type="button"
                    onClick={() => handleTabChange("banks")}
                    className="font-bold text-primary hover:underline cursor-pointer"
                  >
                    {banksCount} account(s)
                  </button>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-base-content/60">Onboarded On</span>
                  <span className="font-medium">{formatDate(supplier.created_at)}</span>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <Button
                  variant="clip-six"
                  size="sm"
                  icon={Banknote}
                  className="w-full"
                  onClick={() => setPayModalOpen(true)}
                >
                  Pay Supplier Now
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={FileSpreadsheet}
                  className="w-full"
                  onClick={() => handleTabChange("ledger")}
                >
                  Open Chronological Ledger
                </Button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "addresses" && <SupplierAddressesTab supplierId={id} />}
        {activeTab === "contacts" && <SupplierContactsTab supplierId={id} />}
        {activeTab === "banks" && (
          <SupplierBankAccountsTab
            supplierId={id}
            supplierName={supplier.display_name || supplier.supplier_name}
          />
        )}
        {activeTab === "documents" && (
          <SupplierDocumentsTab supplierId={id} companyId={supplier.company_id} />
        )}
        {activeTab === "ledger" && (
          <SupplierStatementPanel
            supplierId={id}
            onPostTransaction={() => setTxModalOpen(true)}
            onPaySupplier={() => setPayModalOpen(true)}
          />
        )}
      </AnimatedTabContent>

      <SupplierStatusModal
        isOpen={statusModalOpen}
        supplier={supplier}
        isUpdating={statusMut.isPending}
        onClose={() => setStatusModalOpen(false)}
        onConfirm={handleConfirmStatus}
      />

      <SupplierDeleteModal
        isOpen={deleteModalOpen}
        supplier={supplier}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <SupplierTransactionModal
        isOpen={txModalOpen}
        defaultCompanyId={supplier.company_id}
        defaultSupplierId={supplier.id}
        saving={createTxMut.isPending}
        onClose={() => setTxModalOpen(false)}
        onSubmit={handleCreateTx}
      />

      <SupplierPaymentModal
        isOpen={payModalOpen}
        defaultCompanyId={supplier.company_id}
        defaultSupplierId={supplier.id}
        onClose={() => setPayModalOpen(false)}
        onSuccess={() => {
          refetch();
          refetchBal();
        }}
      />
    </div>
  );
}

