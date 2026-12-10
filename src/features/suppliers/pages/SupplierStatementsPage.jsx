import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ExternalLink } from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllSuppliers } from "../hooks/useSuppliers.js";
import { useCreateSupplierTransaction } from "../hooks/useSupplierTransactions.js";
import SupplierStatementPanel from "../components/SupplierStatementPanel.jsx";
import SupplierTransactionModal from "../components/SupplierTransactionModal.jsx";
import SupplierPaymentModal from "../components/SupplierPaymentModal.jsx";
import {
  extractList,
  extractSupplierError,
  formatCurrency,
} from "../utils/supplierHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function SupplierStatementsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [companyId, setCompanyId] = useState("");
  const supplierId = searchParams.get("supplierId") || "";

  const [txOpen, setTxOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const effectiveCompanyId = canSelectCompany
    ? companyId
      ? Number(companyId)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: supResp } = useAllSuppliers({
    ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
  });
  const suppliers = useMemo(() => extractList(supResp, ["suppliers"]), [supResp]);
  const selectedSupplier = useMemo(
    () => suppliers.find((s) => String(s.id) === String(supplierId)) || null,
    [suppliers, supplierId]
  );

  const createTxMut = useCreateSupplierTransaction();

  const handlePickSupplier = (nextId) => {
    if (nextId) setSearchParams({ supplierId: nextId }, { replace: true });
    else setSearchParams({}, { replace: true });
  };

  const handleCreateTx = async (payload) => {
    try {
      await createTxMut.mutateAsync(payload);
      toast.success("Supplier ledger entry posted.");
      return true;
    } catch (err) {
      toast.error(extractSupplierError(err));
      return false;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Suppliers", href: ROUTES.SUPPLIERS },
          { label: "Payables Statement" },
        ]}
        title="Supplier AP Statement of Account"
        description="View chronological supplier purchase bills, payments, returns, brought-forward opening balance, and CSV export."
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
            {supplierId && (
              <Button
                variant="outline"
                size="sm"
                icon={ExternalLink}
                onClick={() => navigate(`/suppliers/${supplierId}`)}
              >
                Open 360° Profile
              </Button>
            )}
          </div>
        }
      />

      {/* Supplier Selector Bar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
        {canSelectCompany && (
          <CompanySelect
            label="Filter by Company"
            value={companyId}
            onChange={(val) => {
              setCompanyId(val);
              handlePickSupplier("");
            }}
          />
        )}

        <div className={!canSelectCompany ? "md:col-span-2" : ""}>
          <FormSelect
            label="Select Supplier Account *"
            value={supplierId}
            options={suppliers.map((s) => ({
              value: String(s.id),
              label: s.display_name || s.supplier_name,
              sub: [
                s.supplier_code,
                s.phone || s.alternate_phone ? `Ph: ${s.phone || s.alternate_phone}` : null,
                `Payable: ${formatCurrency(s.outstanding_balance ?? 0)}`,
              ]
                .filter(Boolean)
                .join(" • "),
            }))}
            onChange={handlePickSupplier}
            placeholder="Search supplier by name, code or phone..."
            searchPlaceholder="Search name, code or phone..."
            searchable={true}
            badge={`${suppliers.length} suppliers`}
          />
        </div>
      </div>

      <SupplierStatementPanel
        supplierId={supplierId}
        onPostTransaction={() => setTxOpen(true)}
        onPaySupplier={() => setPayOpen(true)}
      />

      {supplierId && (
        <>
          <SupplierTransactionModal
            isOpen={txOpen}
            defaultCompanyId={selectedSupplier?.company_id || effectiveCompanyId}
            defaultSupplierId={supplierId}
            saving={createTxMut.isPending}
            onClose={() => setTxOpen(false)}
            onSubmit={handleCreateTx}
          />
          <SupplierPaymentModal
            isOpen={payOpen}
            defaultCompanyId={selectedSupplier?.company_id || effectiveCompanyId}
            defaultSupplierId={supplierId}
            onClose={() => setPayOpen(false)}
          />
        </>
      )}
    </div>
  );
}

