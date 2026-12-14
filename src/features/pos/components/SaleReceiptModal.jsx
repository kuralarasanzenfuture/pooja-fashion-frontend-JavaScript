import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  X,
  Printer,
  Receipt,
  Wallet,
  RotateCcw,
  Repeat,
  Loader2,
  User,
  MapPin,
  Building2,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs } from "../../../common/components/tabs/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { useCompany } from "../../company/hooks/useCompanies.js";
import { useCompanyAddressesByCompany } from "../../company/hooks/useCompanyAddresses.js";
import { useCompanyTaxDetailsByCompany } from "../../company/hooks/useCompanyTaxDetails.js";
import { useCompanyContactsByCompany } from "../../company/hooks/useCompanyContacts.js";
import { useSale } from "../hooks/useSales.js";
import { usePosPrimaryImages } from "../hooks/usePosPrimaryImages.js";
import PosStatusBadge, { PaymentMethodTypeBadge, SaleTypeBadge } from "./PosStatusBadge.jsx";
import PosPrimaryImage from "./PosPrimaryImage.jsx";
import ThermalReceiptPreview from "./ThermalReceiptPreview.jsx";
import {
  INVOICE_TEMPLATES,
  getSelectedInvoiceTemplate,
  resolveCompanyReceiptProfile,
  printThermalReceipt,
} from "../utils/receiptPrint.js";
import {
  POS_CODE_BADGE_CLASS,
  SALE_STATUSES,
  extractEntity,
  formatCurrency,
  formatDateTime,
  formatQty,
} from "../utils/posHelper.js";

export default function SaleReceiptModal({
  isOpen = false,
  saleId = null,
  initialSale = null,
  onClose,
  onAddPayment,
  onCreateReturn,
  onCreateExchange,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );
  const defaultTemplate = getSelectedInvoiceTemplate();
  const [receiptMode, setReceiptMode] = useState(defaultTemplate); // "3inch" | "4inch" | "detailed"
  const authUser = useSelector((state) => state.auth?.user);

  const targetId = saleId || initialSale?.id;
  const { data: resp, isLoading } = useSale(targetId, {
    enabled: isRendered && Boolean(targetId),
  });

  const sale = useMemo(
    () => extractEntity(resp) || initialSale || null,
    [resp, initialSale]
  );

  const saleCompanyId = sale?.company_id || initialSale?.company_id || "";
  const { data: companyResp } = useCompany(saleCompanyId, {
    enabled: isRendered && Boolean(saleCompanyId),
  });
  const { data: addressesResp } = useCompanyAddressesByCompany(saleCompanyId, {
    enabled: isRendered && Boolean(saleCompanyId),
  });
  const { data: taxDetailsResp } = useCompanyTaxDetailsByCompany(saleCompanyId, {
    enabled: isRendered && Boolean(saleCompanyId),
  });
  const { data: contactsResp } = useCompanyContactsByCompany(saleCompanyId, {
    enabled: isRendered && Boolean(saleCompanyId),
  });

  const receiptProfile = useMemo(
    () =>
      resolveCompanyReceiptProfile({
        companyResp,
        addressesResp,
        taxDetailsResp,
        contactsResp,
        sale,
      }),
    [companyResp, addressesResp, taxDetailsResp, contactsResp, sale]
  );

  const cashierName = useMemo(() => {
    if (sale?.cashier_name || sale?.created_by_name) {
      return sale.cashier_name || sale.created_by_name;
    }
    const authName =
      authUser?.fullName || authUser?.full_name || authUser?.name || authUser?.username;
    if (authName) return authName;
    if (sale?.posted_by || sale?.created_by) {
      return `Staff #${sale.posted_by || sale.created_by}`;
    }
    return "Cashier";
  }, [sale, authUser]);

  const { resolvePrimaryImage } = usePosPrimaryImages(saleCompanyId, {
    enabled: isRendered && Boolean(targetId),
  });

  if (!isRendered || !targetId) return null;

  const items = Array.isArray(sale?.items) ? sale.items : [];
  const payments = Array.isArray(sale?.payments) ? sale.payments : [];
  const canCollect =
    (sale?.status === SALE_STATUSES.POSTED || sale?.status === SALE_STATUSES.PARTIALLY_RETURNED) &&
    Number(sale?.due_amount || 0) > 0;
  const canReturn =
    sale?.status === SALE_STATUSES.POSTED || sale?.status === SALE_STATUSES.PARTIALLY_RETURNED;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-4xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-600/10 via-violet-500/5 to-transparent border-b border-base-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/15 text-indigo-600 flex items-center justify-center border border-indigo-500/20 shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-extrabold text-base-content">Sale Bill & Receipt</h3>
                {sale?.sale_number && <span className={POS_CODE_BADGE_CLASS}>{sale.sale_number}</span>}
                {sale?.invoice_number && (
                  <span className="font-mono text-xs px-2 py-0.5 rounded-lg bg-base-200 text-base-content/75">
                    INV: {sale.invoice_number}
                  </span>
                )}
                {sale?.sale_type && <SaleTypeBadge saleType={sale.sale_type} />}
                {sale?.status && <PosStatusBadge status={sale.status} />}
              </div>
              <p className="text-xs text-base-content/60 mt-0.5 truncate">
                {receiptProfile.companyName}
                {sale?.sale_date ? ` • ${formatDateTime(sale.sale_date)}` : ""}
                {sale?.register_name ? ` • Counter: ${sale.register_name}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
            <SlidingTabs
              variant="segmented"
              size="xs"
              activeTab={receiptMode}
              onChange={setReceiptMode}
              tabs={[
                { id: "3inch", label: '3" Thermal', icon: Printer },
                { id: "4inch", label: '4" Tax Invoice', icon: Receipt },
                { id: "detailed", label: "Detailed View", icon: Receipt },
              ]}
            />
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl hover:bg-base-200 text-base-content/60 cursor-pointer"
              aria-label="Close receipt modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-5 bg-base-200/20">
          {isLoading && items.length === 0 ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-base-content/60">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
              <span>Loading bill items & tender splits...</span>
            </div>
          ) : !sale ? (
            <div className="py-10 text-center text-sm text-base-content/60">Sale record not found.</div>
          ) : receiptMode === "3inch" || receiptMode === "4inch" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-base-100 border border-base-300 text-base-content/70 shadow-2xs">
                  <Printer className="w-3.5 h-3.5 text-primary" />
                  <span>
                    {INVOICE_TEMPLATES.find((t) => t.id === receiptMode)?.name ||
                      '3-Inch Compact Thermal (80mm)'}
                  </span>
                </span>
                {receiptMode === defaultTemplate && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 border border-emerald-500/25">
                    Selected Billing Default
                  </span>
                )}
              </div>
              <ThermalReceiptPreview
                sale={sale}
                profile={receiptProfile}
                cashierName={cashierName}
                template={receiptMode}
              />
            </div>
          ) : (
            <>
              {/* Company, Customer & Counter Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-base-100 border border-base-300 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 flex items-center gap-1">
                    <Building2 className="w-3 h-3" /> Company / Store
                  </span>
                  <div className="text-sm font-extrabold text-base-content">
                    {receiptProfile.companyName}
                  </div>
                  <div className="text-xs text-base-content/65 space-y-0.5">
                    {receiptProfile.addressLines.map((line, idx) => (
                      <div key={idx}>{line}</div>
                    ))}
                    {receiptProfile.gstin && (
                      <div className="font-mono text-[11px] font-semibold">
                        GSTIN: {receiptProfile.gstin}
                      </div>
                    )}
                    {receiptProfile.phone && <div>Ph: {receiptProfile.phone}</div>}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-base-100 border border-base-300 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 flex items-center gap-1">
                    <User className="w-3 h-3" /> Billed To Customer
                  </span>
                  <div className="text-sm font-extrabold text-base-content">
                    {sale.customer_name_snapshot || "Walk-in Customer"}
                  </div>
                  <div className="text-xs text-base-content/65">
                    {sale.customer_phone_snapshot ? `Ph: ${sale.customer_phone_snapshot}` : "No phone"}
                    {sale.customer_code ? ` • ${sale.customer_code}` : ""}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-base-100 border border-base-300 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Showroom & Shift
                  </span>
                  <div className="text-sm font-extrabold text-base-content">
                    {sale.branch_name || "Main Branch"} — {sale.location_name || "POS Counter"}
                  </div>
                  <div className="text-xs text-base-content/65">
                    {sale.session_number ? `Shift: ${sale.session_number}` : "Direct Invoice"}
                    {sale.register_code ? ` • Reg: ${sale.register_code}` : ""}
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="rounded-2xl border border-base-300 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase text-base-content/60">
                    <tr>
                      <th className="px-4 py-3 text-left">Item / SKU</th>
                      <th className="px-4 py-3 text-right">Qty</th>
                      <th className="px-4 py-3 text-right">Rate</th>
                      <th className="px-4 py-3 text-right">Disc</th>
                      <th className="px-4 py-3 text-right">GST</th>
                      <th className="px-4 py-3 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {items.map((it) => {
                      const taxTotal =
                        Number(it.cgst_amount || 0) +
                        Number(it.sgst_amount || 0) +
                        Number(it.igst_amount || 0);
                      const taxRate =
                        Number(it.cgst_rate || 0) +
                        Number(it.sgst_rate || 0) +
                        Number(it.igst_rate || 0);
                      const lineImg = resolvePrimaryImage(it);
                      return (
                        <tr key={it.id} className="hover:bg-base-200/30">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <PosPrimaryImage
                                src={lineImg}
                                alt={it.product_name_snapshot || "Product"}
                                size="xs"
                                className="print:hidden"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-base-content">
                                  {it.product_name_snapshot || "Product"}
                                </div>
                                <div className="text-xs text-base-content/60">
                                  {it.variant_name_snapshot || ""}
                                  {it.sku_snapshot ? ` • ${it.sku_snapshot}` : ""}
                                  {Number(it.returned_quantity || 0) > 0 && (
                                    <span className="ml-2 text-rose-600 font-semibold">
                                      (Returned: {formatQty(it.returned_quantity)})
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums">
                            {formatQty(it.quantity)} {it.unit_code || ""}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {formatCurrency(it.unit_price)}
                          </td>
                          <td className="px-4 py-3 text-right text-amber-600 tabular-nums">
                            {Number(it.discount_amount) > 0
                              ? `-${formatCurrency(it.discount_amount)}`
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-right text-xs text-base-content/70 tabular-nums">
                            {formatCurrency(taxTotal)}
                            {taxRate > 0 && <span className="block text-[10px]">({taxRate}%)</span>}
                          </td>
                          <td className="px-4 py-3 text-right font-extrabold tabular-nums">
                            {formatCurrency(it.line_total)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Payments & Totals Side-by-Side */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-base-300 bg-base-200/25 p-4 space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-base-content/65">
                    Tender Payments ({payments.length})
                  </div>
                  {payments.length === 0 ? (
                    <p className="text-xs text-base-content/55">
                      No payments recorded yet (Customer Credit / Pending).
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {payments.map((p) => (
                        <div
                          key={p.id}
                          className="p-2.5 rounded-xl bg-base-100 border border-base-300 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <PaymentMethodTypeBadge type={p.method_type} />
                              <span className="font-mono text-[10px] text-base-content/60">
                                {p.payment_number}
                              </span>
                            </div>
                            {p.reference_number && (
                              <div className="text-[11px] text-base-content/55 mt-1">
                                Ref: {p.reference_number}
                              </div>
                            )}
                          </div>
                          <span className="font-extrabold text-emerald-600 tabular-nums text-sm">
                            {formatCurrency(p.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-base-300 bg-base-200/35 p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-base-content/65">Gross Subtotal ({sale.total_quantity} qty)</span>
                    <span className="font-semibold tabular-nums">{formatCurrency(sale.subtotal)}</span>
                  </div>
                  {Number(sale.item_discount_amount) > 0 && (
                    <div className="flex justify-between text-amber-600">
                      <span>Item Discounts</span>
                      <span className="tabular-nums">-{formatCurrency(sale.item_discount_amount)}</span>
                    </div>
                  )}
                  {Number(sale.bill_discount_amount) > 0 && (
                    <div className="flex justify-between text-amber-600">
                      <span>Bill Discount</span>
                      <span className="tabular-nums">-{formatCurrency(sale.bill_discount_amount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-base-content/65">Taxable Value</span>
                    <span className="font-semibold tabular-nums">{formatCurrency(sale.taxable_amount)}</span>
                  </div>
                  {(Number(sale.cgst_amount) > 0 || Number(sale.sgst_amount) > 0) && (
                    <div className="flex justify-between text-base-content/70">
                      <span>CGST + SGST</span>
                      <span className="tabular-nums">
                        {formatCurrency(Number(sale.cgst_amount || 0) + Number(sale.sgst_amount || 0))}
                      </span>
                    </div>
                  )}
                  {Number(sale.igst_amount) > 0 && (
                    <div className="flex justify-between text-base-content/70">
                      <span>IGST</span>
                      <span className="tabular-nums">{formatCurrency(sale.igst_amount)}</span>
                    </div>
                  )}
                  {Number(sale.round_off) !== 0 && (
                    <div className="flex justify-between text-base-content/65">
                      <span>Round Off</span>
                      <span className="tabular-nums">{formatCurrency(sale.round_off)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-base-300 flex justify-between text-base font-black text-base-content">
                    <span>Grand Total</span>
                    <span className="text-primary tabular-nums">{formatCurrency(sale.grand_total)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-600">
                    <span>Paid Amount</span>
                    <span className="tabular-nums">{formatCurrency(sale.paid_amount)}</span>
                  </div>
                  {Number(sale.due_amount) > 0 && (
                    <div className="flex justify-between font-black text-rose-600">
                      <span>Balance Due</span>
                      <span className="tabular-nums">{formatCurrency(sale.due_amount)}</span>
                    </div>
                  )}
                </div>
              </div>

              {sale.cancellation_reason && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-700">
                  <span className="font-bold">Cancellation Reason:</span> {sale.cancellation_reason}
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-base-300 flex flex-wrap items-center justify-between gap-2 bg-base-100 print:hidden">
          <div className="flex items-center gap-2">
            {canCollect && onAddPayment && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Wallet}
                onClick={() => {
                  handleClose();
                  onAddPayment(sale);
                }}
              >
                Collect Due ({formatCurrency(sale.due_amount)})
              </Button>
            )}
            {canReturn && onCreateReturn && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={RotateCcw}
                onClick={() => {
                  handleClose();
                  onCreateReturn(sale);
                }}
              >
                Process Return
              </Button>
            )}
            {canReturn && onCreateExchange && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Repeat}
                onClick={() => {
                  handleClose();
                  onCreateExchange(sale);
                }}
              >
                Exchange Items
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Printer}
              disabled={!sale}
              onClick={() => {
                const printTpl = receiptMode === "detailed" ? defaultTemplate : receiptMode;
                printThermalReceipt({
                  sale,
                  profile: receiptProfile,
                  cashierName,
                  template: printTpl,
                });
              }}
            >
              {(receiptMode === "detailed" ? defaultTemplate : receiptMode) === "4inch"
                ? 'Print 4" Tax Invoice'
                : 'Print 3" Thermal Receipt'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={handleClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
