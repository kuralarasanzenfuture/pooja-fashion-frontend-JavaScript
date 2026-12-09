import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, Eye } from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllCustomers } from "../hooks/useCustomers.js";
import CustomerStatementPanel from "../components/CustomerStatementPanel.jsx";
import CustomerTransactionModal from "../components/CustomerTransactionModal.jsx";
import CustomerReceiptModal from "../components/CustomerReceiptModal.jsx";
import { extractList, formatCurrency } from "../utils/customerHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function CustomerStatementsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [companyId, setCompanyId] = useState("");
  const [localCustomerId, setLocalCustomerId] = useState("");
  const customerId = searchParams.get("customerId") || localCustomerId;
  const [txOpen, setTxOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const effectiveCompanyId = canSelectCompany ? companyId : userCompanyId;
  const { data: custResp } = useAllCustomers({
    ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
  });
  const customers = useMemo(() => extractList(custResp, ["customers"]), [custResp]);
  const selectedCustomer = customers.find((c) => String(c.id) === String(customerId)) || null;

  const handlePickCustomer = (val) => {
    setLocalCustomerId(val);
    if (val) {
      setSearchParams({ customerId: val }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Customers", href: ROUTES.CUSTOMERS },
          { label: "Account Statements" },
        ]}
        title="Customer Account Statements (Khata)"
        description="Chronological running-balance ledger statement with brought-forward opening balance, CSV export, and print support."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ChevronLeft}
              onClick={() => navigate(ROUTES.CUSTOMERS)}
            >
              Customers
            </Button>
            {customerId && (
              <Button
                variant="outline"
                size="sm"
                icon={Eye}
                onClick={() => navigate(`/customers/${customerId}`)}
              >
                Open 360° Profile
              </Button>
            )}
          </div>
        }
      />

      {/* Selector Card */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
        {canSelectCompany && (
          <CompanySelect
            value={companyId}
            onChange={(val) => {
              setCompanyId(val ? String(val) : "");
              handlePickCustomer("");
            }}
            label="Filter Company (Optional)"
            placeholder="-- All Companies --"
          />
        )}

        <div className={!canSelectCompany ? "md:col-span-2" : ""}>
          <FormSelect
            label="Select Customer Account *"
            value={customerId}
            options={customers.map((c) => ({
              value: String(c.id),
              label: `${c.display_name} (${c.customer_code})`,
              sub: `Outstanding: ${formatCurrency(c.outstanding_balance ?? 0)}`,
            }))}
            onChange={handlePickCustomer}
            placeholder="Search customer by name or code..."
            searchable={true}
            badge={`${customers.length} customers`}
          />
        </div>
      </div>

      <CustomerStatementPanel
        customerId={customerId}
        onPostTransaction={() => setTxOpen(true)}
        onCollectReceipt={() => setReceiptOpen(true)}
      />

      {customerId && (
        <>
          <CustomerTransactionModal
            isOpen={txOpen}
            defaultCompanyId={selectedCustomer?.company_id || effectiveCompanyId}
            defaultCustomerId={customerId}
            onClose={() => setTxOpen(false)}
          />
          <CustomerReceiptModal
            isOpen={receiptOpen}
            defaultCompanyId={selectedCustomer?.company_id || effectiveCompanyId}
            defaultCustomerId={customerId}
            onClose={() => setReceiptOpen(false)}
          />
        </>
      )}
    </div>
  );
}

