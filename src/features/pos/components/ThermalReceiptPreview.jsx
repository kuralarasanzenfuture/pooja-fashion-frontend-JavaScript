import { useMemo } from "react";
import { buildBarcodeBitPattern } from "../../product-masters/product-variants/utils/variantHelper.js";
import {
  aggregateReceiptTaxBreakdown,
  buildDeterministicQrMatrix,
  formatReceiptDateTime,
  formatReceiptMoney,
  formatReceiptNum,
  formatReceiptQty,
  formatReceiptVerboseDate,
  numberToIndianWords,
} from "../utils/receiptPrint.js";

function BarcodeSvg({ code, width = 190, height = 38 }) {
  const bits = useMemo(() => buildBarcodeBitPattern(code), [code]);
  const modW = bits.length > 0 ? width / bits.length : 1;
  const rects = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === "1") {
      let run = 1;
      while (i + run < bits.length && bits[i + run] === "1") run += 1;
      rects.push(
        <rect
          key={i}
          x={(i * modW).toFixed(2)}
          y="0"
          width={(run * modW).toFixed(2)}
          height={height}
          fill="#0f172a"
        />
      );
      i += run;
    } else {
      i += 1;
    }
  }
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      shapeRendering="crispEdges"
      aria-label={`Receipt barcode ${code}`}
      className="max-w-full"
    >
      {rects}
    </svg>
  );
}

function QrSvg({ value, size = 52 }) {
  const grid = useMemo(() => buildDeterministicQrMatrix(value), [value]);
  const n = grid.length;
  const cell = size / n;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-label="Digital invoice QR"
    >
      {grid.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={(c * cell).toFixed(2)}
              y={(r * cell).toFixed(2)}
              width={cell.toFixed(2)}
              height={cell.toFixed(2)}
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
}

/**
 * Dual-Format Retail POS Receipt Preview Card:
 * - "3inch" (80mm compact thermal slip)
 * - "4inch" (104mm wide GST Tax Invoice with GST breakup, Amount in Words & QR)
 */
export default function ThermalReceiptPreview({
  sale,
  profile,
  cashierName = "Cashier",
  template = "3inch",
}) {
  if (!sale) return null;

  const is4Inch = template === "4inch";
  const items = Array.isArray(sale.items) ? sale.items : [];
  const payments = Array.isArray(sale.payments) ? sale.payments : [];
  const tax = aggregateReceiptTaxBreakdown(items, sale);
  const billNo = sale.invoice_number || sale.sale_number || `POS-${sale.id || "0001"}`;
  const totalDisc =
    Number(sale.item_discount_amount || 0) + Number(sale.bill_discount_amount || 0);
  const totalTendered = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const dueAmt = Number(sale.due_amount || 0);

  if (is4Inch) {
    const hasIgst = tax.totalIgst > 0;
    const stateDisplay =
      profile?.gstStateCode && profile?.stateLabel
        ? `${profile.gstStateCode} (${profile.stateLabel})`
        : profile?.gstStateCode || profile?.stateLabel || "";

    return (
      <div className="w-full max-w-[440px] mx-auto bg-white text-slate-900 border border-slate-300 shadow-lg rounded-sm px-5 py-6 font-mono text-[10.5px] leading-[1.38]">
        {/* Header */}
        <div className="text-center space-y-0.5 mb-2.5">
          {profile?.logoUrl && (
            <img
              src={profile.logoUrl}
              alt={profile?.companyName || "Logo"}
              className="w-12 h-12 object-contain mx-auto rounded-full mb-1"
            />
          )}
          <div className="font-sans text-sm font-black uppercase tracking-wide text-slate-950">
            {profile?.companyName || "POOJA FASHION TEXTILES"}
          </div>
          <div className="font-sans text-[10px] font-bold tracking-wider uppercase text-slate-800">
            {sale.sale_type === "invoice"
              ? "TAX INVOICE / RETAIL POS RECEIPT"
              : "RETAIL POS TAX RECEIPT"}
          </div>
          {(profile?.addressLines || []).map((line, i) => (
            <div key={i} className="font-sans text-[9.8px] text-slate-700">
              {line}
            </div>
          ))}
          {(profile?.phone || profile?.email) && (
            <div className="font-sans text-[9.5px] text-slate-700">
              {[profile.phone ? `Ph: ${profile.phone}` : null, profile.email || null]
                .filter(Boolean)
                .join(" | ")}
            </div>
          )}
          {(profile?.gstin || stateDisplay) && (
            <div className="font-sans text-[9.8px] font-bold text-slate-900">
              {[
                profile.gstin ? `GSTIN: ${profile.gstin}` : null,
                stateDisplay ? `State Code: ${stateDisplay}` : null,
              ]
                .filter(Boolean)
                .join(" | ")}
            </div>
          )}
        </div>

        <div className="border-t border-dashed border-slate-400 my-2" />

        {/* Invoice Meta */}
        <div className="space-y-0.5 text-[10px] mb-2">
          <div className="flex justify-between gap-2">
            <span>
              Invoice No: <strong className="text-slate-950">{billNo}</strong>
            </span>
            <span>
              Date:{" "}
              <strong className="text-slate-950">
                {formatReceiptVerboseDate(sale.sale_date)}
              </strong>
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Counter: {sale.register_name || sale.register_code || "Counter 1"}</span>
            <span>Cashier: {cashierName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>
              Customer:{" "}
              <strong className="text-slate-950">
                {sale.customer_name_snapshot || "Walk-in Customer"}
              </strong>
            </span>
            {sale.customer_phone_snapshot && (
              <span>Mobile: {sale.customer_phone_snapshot}</span>
            )}
          </div>
        </div>

        {/* 7-Column Wide 4-Inch Items Table */}
        <table className="w-full table-fixed border-collapse text-[9.8px] tabular-nums">
          <colgroup>
            <col style={{ width: "5%" }} />
            <col style={{ width: "35%" }} />
            <col style={{ width: "9%" }} />
            <col style={{ width: "14%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "9%" }} />
            <col style={{ width: "16%" }} />
          </colgroup>
          <thead>
            <tr className="border-y border-slate-900 font-sans font-bold text-[9.5px] text-slate-950">
              <th className="py-1 text-left">#</th>
              <th className="py-1 text-left">Item Description &amp; SKU</th>
              <th className="py-1 text-right">Qty</th>
              <th className="py-1 text-right">Rate</th>
              <th className="py-1 text-right">Disc</th>
              <th className="py-1 text-right">GST%</th>
              <th className="py-1 text-right">Net Amt</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => {
              const taxPct =
                Number(it.cgst_rate || 0) +
                Number(it.sgst_rate || 0) +
                Number(it.igst_rate || 0);
              const disc = Number(it.discount_amount || 0);
              const title = `${it.product_name_snapshot || "Product"}${
                it.variant_name_snapshot ? ` (${it.variant_name_snapshot})` : ""
              }`;
              return (
                <tr key={it.id || idx} className="border-b border-dashed border-slate-300">
                  <td className="py-1.5 text-left align-top">{idx + 1}</td>
                  <td className="py-1.5 text-left align-top pr-1">
                    <div className="font-sans font-semibold text-slate-950 break-words leading-snug">
                      {title}
                    </div>
                    {it.sku_snapshot && (
                      <div className="text-[8.8px] text-slate-600 mt-0.5 break-all">
                        SKU: {it.sku_snapshot}
                      </div>
                    )}
                  </td>
                  <td className="py-1.5 text-right align-top">{formatReceiptQty(it.quantity)}</td>
                  <td className="py-1.5 text-right align-top">{formatReceiptNum(it.unit_price)}</td>
                  <td className="py-1.5 text-right align-top">{formatReceiptNum(disc)}</td>
                  <td className="py-1.5 text-right align-top">{formatReceiptQty(taxPct)}%</td>
                  <td className="py-1.5 text-right align-top font-bold text-slate-950">
                    {formatReceiptNum(it.line_total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* GST Breakup */}
        {tax.slabRows.length > 0 && (
          <div className="mt-3">
            <div className="font-sans text-[9.8px] font-extrabold uppercase tracking-wider text-slate-900 mb-1">
              GST BREAKUP
            </div>
            <table className="w-full table-fixed border-collapse text-[9.5px] tabular-nums">
              <thead>
                <tr className="border-y border-slate-900 font-sans font-bold text-slate-950">
                  <th className="py-0.5 text-left">Slab / Rate</th>
                  <th className="py-0.5 text-right">Taxable</th>
                  <th className="py-0.5 text-right">{hasIgst ? "IGST" : "CGST"}</th>
                  <th className="py-0.5 text-right">{hasIgst ? "" : "SGST"}</th>
                </tr>
              </thead>
              <tbody>
                {tax.slabRows.map((s) => (
                  <tr key={s.label} className="border-b border-dashed border-slate-300">
                    <td className="py-1 text-left">{s.label}</td>
                    <td className="py-1 text-right">{formatReceiptMoney(s.taxable)}</td>
                    {hasIgst && s.igstAmt > 0 ? (
                      <td className="py-1 text-right" colSpan={2}>
                        {s.igstRate}%: {formatReceiptMoney(s.igstAmt)}
                      </td>
                    ) : (
                      <>
                        <td className="py-1 text-right">
                          {s.cgstRate}%: {formatReceiptMoney(s.cgstAmt)}
                        </td>
                        <td className="py-1 text-right">
                          {s.sgstRate}%: {formatReceiptMoney(s.sgstAmt)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Totals & Amount in Words */}
        <div className="mt-2.5 pt-2 border-t border-dashed border-slate-400 space-y-0.5 text-[10px] tabular-nums">
          <div className="flex justify-between">
            <span>
              Total Items: <strong>{items.length}</strong> | Total Qty:{" "}
              <strong>{formatReceiptQty(sale.total_quantity)}</strong>
            </span>
            {totalDisc > 0 && (
              <span>
                Total Savings: <strong>{formatReceiptMoney(totalDisc)}</strong>
              </span>
            )}
          </div>
          <div className="flex justify-between">
            <span>Taxable Subtotal:</span>
            <span>{formatReceiptMoney(tax.totalTaxable)}</span>
          </div>
          <div className="flex justify-between">
            <span>Total GST:</span>
            <span>{formatReceiptMoney(tax.totalTax)}</span>
          </div>
          {Number(sale.round_off || 0) !== 0 && (
            <div className="flex justify-between">
              <span>Round Off:</span>
              <span>{formatReceiptMoney(sale.round_off)}</span>
            </div>
          )}
          <div className="flex justify-between font-sans font-black text-base pt-1 mt-1 border-t border-slate-900 text-slate-950">
            <span>GRAND TOTAL</span>
            <span>{formatReceiptMoney(sale.grand_total)}</span>
          </div>
          <div className="italic text-[9.5px] text-slate-700 pt-0.5">
            Amount in Words: {numberToIndianWords(sale.grand_total)}
          </div>
        </div>

        {/* Payments */}
        <div className="mt-2 pt-1.5 border-t border-dashed border-slate-400 space-y-0.5 text-[10px] tabular-nums">
          {payments.length > 0 ? (
            payments.map((p, idx) => (
              <div key={p.id || idx} className="flex justify-between">
                <span className="font-bold">{idx === 0 ? "Payment:" : ""}</span>
                <span>
                  {p.method_name || p.method_type || "Payment"}
                  {p.reference_number ? ` (UTR/Ref: ${p.reference_number})` : ""}:{" "}
                  <strong>{formatReceiptMoney(p.amount)}</strong>
                </span>
              </div>
            ))
          ) : (
            <div className="flex justify-between">
              <span className="font-bold">Payment:</span>
              <span>Customer Credit / Pending: {formatReceiptMoney(dueAmt)}</span>
            </div>
          )}
          <div className="flex justify-between pt-0.5">
            <span>
              Status: <strong>{dueAmt > 0 ? "Balance Due" : "Paid in Full"}</strong>
            </span>
            <span>Due: {formatReceiptMoney(dueAmt)}</span>
          </div>
        </div>

        {/* 1D Barcode + Digital Invoice QR */}
        <div className="mt-2.5 py-2 border-y border-dashed border-slate-400 flex items-center justify-between gap-4">
          <div className="flex flex-col items-center">
            <BarcodeSvg code={billNo} width={180} height={38} />
            <span className="text-[9.2px] tracking-widest mt-0.5">{billNo}</span>
          </div>
          <div className="flex flex-col items-center shrink-0">
            <QrSvg value={`${billNo}|${sale.grand_total}|${profile?.gstin || ""}`} size={52} />
            <span className="text-[8.5px] text-slate-600 mt-0.5">Digital Invoice</span>
          </div>
        </div>

        {/* Terms & Footer */}
        <div className="text-[8.8px] text-slate-600 mt-2 space-y-0.5 font-sans">
          <div>1. Goods once sold can be exchanged within 7 days with original price tag &amp; bill.</div>
          <div>2. Subject to local jurisdiction.</div>
        </div>
        <div className="text-center font-sans font-extrabold text-[11px] text-slate-950 mt-2.5 pt-2 border-t border-slate-900">
          Thank you for shopping at {profile?.companyName || "Pooja Fashion Textiles"}!
        </div>
      </div>
    );
  }

  // 3-INCH (80mm) COMPACT THERMAL RECEIPT PREVIEW
  return (
    <div className="w-full max-w-[320px] mx-auto bg-white text-slate-900 border border-slate-300 shadow-lg rounded-sm px-4 py-5 font-mono text-[10.2px] leading-[1.35]">
      {/* Store Logo & Address */}
      <div className="text-center space-y-0.5 mb-2">
        {profile?.logoUrl && (
          <img
            src={profile.logoUrl}
            alt={profile?.companyName || "Logo"}
            className="w-11 h-11 object-contain mx-auto rounded-full mb-1"
          />
        )}
        <div className="font-sans text-[13px] font-black uppercase tracking-wide text-slate-950">
          {profile?.companyName || "POOJA FASHION TEXTILES"}
        </div>
        {(profile?.addressLines || []).map((line, idx) => (
          <div key={idx} className="font-sans text-[9.5px] text-slate-700">
            {line}
          </div>
        ))}
        {profile?.phone && (
          <div className="font-sans text-[9.5px] text-slate-700">Ph: {profile.phone}</div>
        )}
        {profile?.gstin && (
          <div className="font-sans text-[9.5px] font-bold text-slate-900">
            GSTIN: {profile.gstin}
          </div>
        )}
      </div>

      <div className="border-t border-dashed border-slate-400 my-2" />

      {/* Meta */}
      <div className="space-y-0.5 text-[9.8px]">
        <div className="flex justify-between gap-2">
          <span>
            Bill No: <strong className="text-slate-950">{billNo}</strong>
          </span>
          <span className="shrink-0">{formatReceiptDateTime(sale.sale_date)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Counter: {sale.register_name || sale.register_code || "Counter 1"}</span>
          <span>Cashier: {cashierName}</span>
        </div>
        <div>
          Customer:{" "}
          <strong className="text-slate-950">
            {sale.customer_name_snapshot || "Walk-in Customer"}
          </strong>
          {sale.customer_phone_snapshot ? ` • ${sale.customer_phone_snapshot}` : ""}
        </div>
      </div>

      <div className="border-t border-dashed border-slate-400 my-2" />

      {/* Item Header */}
      <div className="grid grid-cols-[1fr_28px_56px_62px] gap-1 font-bold text-[10px] pb-1 border-b border-dashed border-slate-300">
        <span>Item</span>
        <span className="text-right">Qty</span>
        <span className="text-right">Rate</span>
        <span className="text-right">Amt</span>
      </div>

      {/* Items */}
      <div className="divide-y divide-dashed divide-slate-200">
        {items.map((it, idx) => {
          const disc = Number(it.discount_amount || 0);
          const itemTitle = `${idx + 1}. ${it.product_name_snapshot || "Product"}${
            it.variant_name_snapshot ? ` (${it.variant_name_snapshot})` : ""
          }`;
          const codeInfo = it.hsn_code
            ? `HSN: ${it.hsn_code}${it.sku_snapshot ? ` • ${it.sku_snapshot}` : ""}`
            : it.sku_snapshot
            ? `SKU: ${it.sku_snapshot}`
            : "";
          return (
            <div key={it.id || idx} className="py-1.5 space-y-0.5">
              <div className="font-sans font-semibold text-[10.2px] text-slate-950 break-words">
                {itemTitle}
              </div>
              <div className="grid grid-cols-[1fr_28px_56px_62px] gap-1 items-baseline text-[9.8px] tabular-nums">
                <span className="text-[9px] text-slate-600 truncate">{codeInfo}</span>
                <span className="text-right">{formatReceiptQty(it.quantity)}</span>
                <span className="text-right">{formatReceiptNum(it.unit_price)}</span>
                <span className="text-right font-bold text-slate-950">
                  {formatReceiptNum(it.line_total)}
                </span>
              </div>
              {disc > 0 && (
                <div className="text-[9px] text-slate-700">
                  Disc: -{formatReceiptMoney(disc)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-dashed border-slate-400 my-2" />

      {/* Totals */}
      <div className="space-y-0.5 text-[10px] tabular-nums">
        <div className="flex justify-between">
          <span>Total Items: {items.length}</span>
          <span>Total Qty: {formatReceiptQty(sale.total_quantity)}</span>
        </div>
        {totalDisc > 0 && (
          <div className="flex justify-between">
            <span>Item Savings:</span>
            <span>-{formatReceiptMoney(totalDisc)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>Subtotal (Taxable):</span>
          <span>{formatReceiptMoney(tax.totalTaxable)}</span>
        </div>
        {tax.totalIgst > 0 ? (
          <div className="flex justify-between">
            <span>IGST:</span>
            <span>{formatReceiptMoney(tax.totalIgst)}</span>
          </div>
        ) : (
          <div className="flex justify-between">
            <span>CGST: {formatReceiptMoney(tax.totalCgst)}</span>
            <span>SGST: {formatReceiptMoney(tax.totalSgst)}</span>
          </div>
        )}
        {Number(sale.round_off || 0) !== 0 && (
          <div className="flex justify-between">
            <span>Round Off:</span>
            <span>{formatReceiptMoney(sale.round_off)}</span>
          </div>
        )}
        <div className="flex justify-between font-sans font-black text-sm pt-1 text-slate-950">
          <span>GRAND TOTAL:</span>
          <span>{formatReceiptMoney(sale.grand_total)}</span>
        </div>
      </div>

      <div className="border-t border-dashed border-slate-400 my-2" />

      {/* Payment Details */}
      <div className="space-y-0.5 text-[9.8px] tabular-nums">
        <div className="font-sans font-extrabold text-[9.8px] uppercase tracking-wider text-slate-900">
          PAYMENT DETAILS
        </div>
        {payments.length > 0 ? (
          payments.map((p, idx) => (
            <div key={p.id || idx} className="flex justify-between">
              <span>
                {p.method_name || p.method_type || "Payment"}
                {p.reference_number ? ` (UTR: ${p.reference_number})` : ""}:
              </span>
              <span>{formatReceiptMoney(p.amount)}</span>
            </div>
          ))
        ) : (
          <div className="flex justify-between">
            <span>Customer Credit / Pending:</span>
            <span>{formatReceiptMoney(dueAmt)}</span>
          </div>
        )}
        <div className="flex justify-between pt-1 mt-1 border-t border-slate-200 font-semibold text-[9.5px]">
          <span>Total Tendered: {formatReceiptMoney(totalTendered || sale.paid_amount)}</span>
          <span>Balance Due: {formatReceiptMoney(dueAmt)}</span>
        </div>
      </div>

      <div className="border-t border-dashed border-slate-400 my-2" />

      {/* Barcode */}
      <div className="flex flex-col items-center py-1">
        <BarcodeSvg code={billNo} width={190} height={38} />
        <span className="text-[9.2px] tracking-widest mt-0.5 text-slate-800">{billNo}</span>
      </div>

      {/* Footer */}
      <div className="text-center text-[9.2px] text-slate-600 mt-1.5">
        Exchange within 7 days with original tag &amp; bill.
      </div>
      <div className="text-center font-sans font-extrabold text-[10.5px] text-slate-950 mt-0.5">
        Thank you for shopping at {profile?.companyName || "Pooja Fashion Textiles"}!
      </div>
    </div>
  );
}
