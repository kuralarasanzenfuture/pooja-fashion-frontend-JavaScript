import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Printer,
  CheckCircle2,
  Receipt,
  FileText,
  Sparkles,
  ArrowRight,
  Zap,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { CompanySelect } from "../../company/components/index.js";
import { useCompanies, useCompany } from "../../company/hooks/useCompanies.js";
import { useCompanyAddressesByCompany } from "../../company/hooks/useCompanyAddresses.js";
import { useCompanyTaxDetailsByCompany } from "../../company/hooks/useCompanyTaxDetails.js";
import { useCompanyContactsByCompany } from "../../company/hooks/useCompanyContacts.js";
import ThermalReceiptPreview from "../components/ThermalReceiptPreview.jsx";
import {
  INVOICE_TEMPLATES,
  getInvoicePrintSettings,
  saveInvoicePrintSettings,
  resolveCompanyReceiptProfile,
  printThermalReceipt,
} from "../utils/receiptPrint.js";
import { extractList } from "../utils/posHelper.js";
import { ROUTES } from "../../../constants/routes.js";

const SAMPLE_PREVIEW_SALE = {
  id: 842,
  sale_number: "INV-POS1-0842",
  invoice_number: "INV-POS1-0842",
  sale_type: "invoice",
  sale_date: new Date().toISOString(),
  register_name: "Counter 1",
  register_code: "POS-01",
  customer_name_snapshot: "Walk-in Customer",
  customer_phone_snapshot: "+91 98765 43210",
  total_quantity: 3,
  subtotal: 5148,
  item_discount_amount: 300,
  bill_discount_amount: 0,
  taxable_amount: 4382.14,
  cgst_amount: 232.93,
  sgst_amount: 232.93,
  igst_amount: 0,
  round_off: 0,
  grand_total: 4848,
  paid_amount: 4848,
  due_amount: 0,
  items: [
    {
      id: 1,
      product_name_snapshot: "Men's Premium Oxford Shirt",
      variant_name_snapshot: "Navy • L",
      sku_snapshot: "PF-SH-1042",
      hsn_code: "6205",
      quantity: 1,
      unit_code: "PCS",
      unit_price: 1999,
      discount_amount: 200,
      taxable_amount: 1606.25,
      cgst_rate: 6,
      cgst_amount: 96.38,
      sgst_rate: 6,
      sgst_amount: 96.37,
      igst_rate: 0,
      igst_amount: 0,
      line_total: 1799,
    },
    {
      id: 2,
      product_name_snapshot: "Slim Fit Chino Trousers",
      variant_name_snapshot: "Charcoal • 32",
      sku_snapshot: "PF-TR-2088",
      hsn_code: "6203",
      quantity: 1,
      unit_code: "PCS",
      unit_price: 1499,
      discount_amount: 0,
      taxable_amount: 1338.39,
      cgst_rate: 6,
      cgst_amount: 80.3,
      sgst_rate: 6,
      sgst_amount: 80.31,
      igst_rate: 0,
      igst_amount: 0,
      line_total: 1499,
    },
    {
      id: 3,
      product_name_snapshot: "Linen Mandarin Collar Kurta",
      variant_name_snapshot: "Ivory • M",
      sku_snapshot: "PF-KT-3105",
      hsn_code: "6205",
      quantity: 1,
      unit_code: "PCS",
      unit_price: 1650,
      discount_amount: 100,
      taxable_amount: 1437.5,
      cgst_rate: 2.5,
      cgst_amount: 35.94,
      sgst_rate: 2.5,
      sgst_amount: 35.94,
      igst_rate: 0,
      igst_amount: 0,
      line_total: 1550,
    },
  ],
  payments: [
    {
      id: 1,
      method_name: "UPI",
      method_type: "upi",
      reference_number: "412890123456",
      amount: 2848,
    },
    {
      id: 2,
      method_name: "Cash",
      method_type: "cash",
      amount: 2000,
    },
  ],
};

export default function InvoiceTemplatesPage() {
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.auth?.user);
  const roleCode = String(authUser?.roleCode || authUser?.role || "").toUpperCase();
  const userCompanyId = authUser?.companyId || authUser?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [settings, setSettings] = useState(() => getInvoicePrintSettings());
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    userCompanyId ? String(userCompanyId) : ""
  );

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany && !userCompanyId }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);
  const previewCompanyId = selectedCompanyId || (companies[0]?.id ? String(companies[0].id) : "");

  const { data: companyResp } = useCompany(previewCompanyId, {
    enabled: Boolean(previewCompanyId),
  });
  const { data: addressesResp } = useCompanyAddressesByCompany(previewCompanyId, {
    enabled: Boolean(previewCompanyId),
  });
  const { data: taxDetailsResp } = useCompanyTaxDetailsByCompany(previewCompanyId, {
    enabled: Boolean(previewCompanyId),
  });
  const { data: contactsResp } = useCompanyContactsByCompany(previewCompanyId, {
    enabled: Boolean(previewCompanyId),
  });

  const receiptProfile = useMemo(
    () =>
      resolveCompanyReceiptProfile({
        companyResp,
        addressesResp,
        taxDetailsResp,
        contactsResp,
      }),
    [companyResp, addressesResp, taxDetailsResp, contactsResp]
  );

  const cashierName =
    authUser?.fullName || authUser?.full_name || authUser?.name || authUser?.username || "Cashier";

  const handleSelectTemplate = (templateId) => {
    const updated = saveInvoicePrintSettings({
      template: templateId,
      autoPrintOnBill: settings.autoPrintOnBill,
    });
    setSettings(updated);
    const meta = INVOICE_TEMPLATES.find((t) => t.id === templateId);
    toast.success(`${meta?.name || templateId} set as active billing print template.`);
  };

  const handleToggleAutoPrint = () => {
    const updated = saveInvoicePrintSettings({
      template: settings.template,
      autoPrintOnBill: !settings.autoPrintOnBill,
    });
    setSettings(updated);
    toast.success(
      updated.autoPrintOnBill
        ? "Auto-print enabled immediately after billing."
        : "Auto-print disabled — preview modal opens for manual printing."
    );
  };

  const activeTemplateMeta =
    INVOICE_TEMPLATES.find((t) => t.id === settings.template) || INVOICE_TEMPLATES[0];

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="POS Invoice & Thermal Print Templates"
        subtitle="Choose your 3-inch (80mm) or 4-inch (104mm) thermal layout used automatically when printing customer bills."
        icon={Receipt}
        accent="indigo"
        breadcrumbs={[
          { label: "POS", href: ROUTES.BILLING },
          { label: "Invoice Templates", active: true },
        ]}
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={Printer}
              onClick={() =>
                printThermalReceipt({
                  sale: SAMPLE_PREVIEW_SALE,
                  profile: receiptProfile,
                  cashierName,
                  template: settings.template,
                })
              }
            >
              Test Print Active ({activeTemplateMeta.shortLabel})
            </Button>
            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={ArrowRight}
              iconPosition="right"
              onClick={() => navigate(`${ROUTES.BILLING}?view=new`)}
            >
              Go to Billing Counter
            </Button>
          </div>
        }
      />

      {/* Active Print Configuration Banner */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/55">
                Active Billing Template:
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                {activeTemplateMeta.name}
              </span>
            </div>
            <p className="text-xs text-base-content/65 mt-1">
              Previewing live store details for{" "}
              <strong className="text-base-content">{receiptProfile.companyName}</strong>
              {receiptProfile.gstin ? ` • GSTIN: ${receiptProfile.gstin}` : ""}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {canSelectCompany && (
            <div className="w-full sm:w-60">
              <CompanySelect
                value={previewCompanyId}
                onChange={(val) => setSelectedCompanyId(val)}
                label=""
                placeholder="Preview Store Company"
                size="sm"
                dropdownAlign="right"
              />
            </div>
          )}

          <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border border-base-300 bg-base-200/40 cursor-pointer select-none">
            <Zap
              className={`w-4 h-4 ${
                settings.autoPrintOnBill ? "text-emerald-600" : "text-base-content/40"
              }`}
            />
            <span className="text-xs font-bold text-base-content">
              Auto-Print After Billing
            </span>
            <input
              type="checkbox"
              checked={settings.autoPrintOnBill}
              onChange={handleToggleAutoPrint}
              className="toggle toggle-sm toggle-primary"
            />
          </label>
        </div>
      </div>

      {/* Dual Template Preview Cards: 3-Inch vs 4-Inch */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {INVOICE_TEMPLATES.map((tpl) => {
          const isSelected = settings.template === tpl.id;
          const is4Inch = tpl.id === "4inch";
          return (
            <div
              key={tpl.id}
              className={`rounded-3xl border bg-base-100 overflow-hidden transition-all shadow-2xs ${
                isSelected
                  ? "border-primary ring-2 ring-primary/20 shadow-md"
                  : "border-base-300 hover:border-primary/40"
              }`}
            >
              {/* Card Header */}
              <div className="p-5 border-b border-base-200 bg-base-200/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {is4Inch ? (
                      <FileText className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <Receipt className="w-4 h-4 text-primary" />
                    )}
                    <h3 className="text-base font-extrabold text-base-content">{tpl.name}</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-base-200 border border-base-300 text-base-content/75">
                      {tpl.paperWidth}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" />
                        Selected Default
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-base-content/60">{tpl.description}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    icon={Printer}
                    onClick={() =>
                      printThermalReceipt({
                        sale: SAMPLE_PREVIEW_SALE,
                        profile: receiptProfile,
                        cashierName,
                        template: tpl.id,
                      })
                    }
                  >
                    Test Print
                  </Button>
                  <Button
                    type="button"
                    variant={isSelected ? "primary" : "outline"}
                    size="xs"
                    icon={isSelected ? CheckCircle2 : null}
                    onClick={() => handleSelectTemplate(tpl.id)}
                  >
                    {isSelected ? "Active" : `Select ${tpl.shortLabel}`}
                  </Button>
                </div>
              </div>

              {/* Paper Stage */}
              <div className="p-5 sm:p-6 bg-slate-100 dark:bg-base-200/70 flex flex-col items-center gap-3 overflow-x-auto">
                <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/45">
                  Live Store Preview ({tpl.printableWidth} Print Width)
                </span>
                <ThermalReceiptPreview
                  sale={SAMPLE_PREVIEW_SALE}
                  profile={receiptProfile}
                  cashierName={cashierName}
                  template={tpl.id}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
