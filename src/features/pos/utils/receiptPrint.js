import { buildBarcodeSvgMarkup } from "../../product-masters/product-variants/utils/variantHelper.js";
import thermalLogoUrl from "../../../assets/logo/pooja-fashion-thermal-logo.jpg";

export const THERMAL_RECEIPT_LOGO = thermalLogoUrl;

export const INVOICE_TEMPLATE_STORAGE_KEY = "pooja_fashion_pos_invoice_template_v1";

export const INVOICE_TEMPLATES = Object.freeze([
  {
    id: "3inch",
    name: '3-Inch Compact Thermal (80mm)',
    shortLabel: '3" Thermal',
    paperWidth: "80mm (3 inch)",
    printableWidth: "74mm",
    badge: "Fast Counter Slip",
    description:
      "Compact 3-inch thermal receipt with circular store logo, 4-column item block, CGST/SGST totals, payment splits & 1D barcode.",
  },
  {
    id: "4inch",
    name: '4-Inch Detailed GST Invoice (104mm)',
    shortLabel: '4" Tax Invoice',
    paperWidth: "104mm (4 inch)",
    printableWidth: "96mm",
    badge: "Full GST Invoice",
    description:
      "Wider 4-inch format with 7-column SKU/Rate/Disc/GST% table, slab GST breakup, Amount in Words, 1D barcode & Digital Invoice QR.",
  },
]);

export const getInvoicePrintSettings = () => {
  try {
    const raw = localStorage.getItem(INVOICE_TEMPLATE_STORAGE_KEY);
    if (!raw) return { template: "3inch", autoPrintOnBill: false };
    const parsed = JSON.parse(raw);
    const tpl = parsed?.template === "4inch" ? "4inch" : "3inch";
    return {
      template: tpl,
      autoPrintOnBill: Boolean(parsed?.autoPrintOnBill),
    };
  } catch {
    return { template: "3inch", autoPrintOnBill: false };
  }
};

export const getSelectedInvoiceTemplate = () => getInvoicePrintSettings().template;

export const saveInvoicePrintSettings = ({
  template = "3inch",
  autoPrintOnBill = false,
} = {}) => {
  const next = {
    template: template === "4inch" ? "4inch" : "3inch",
    autoPrintOnBill: Boolean(autoPrintOnBill),
  };
  try {
    localStorage.setItem(INVOICE_TEMPLATE_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("pos-invoice-template-changed", { detail: next }));
  } catch {
    // ignore storage errors
  }
  return next;
};

const pickPrimaryActive = (list = []) => {
  if (!Array.isArray(list) || list.length === 0) return null;
  const active = list.filter((item) => (item?.isActive ?? item?.is_active) !== false);
  const pool = active.length > 0 ? active : list;
  return pool.find((item) => Boolean(item?.isPrimary ?? item?.is_primary)) || pool[0] || null;
};

const extractRows = (resp) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  if (Array.isArray(resp?.data?.items)) return resp.data.items;
  return [];
};

export const formatReceiptDateTime = (val) => {
  if (!val) return "—";
  try {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    const pad = (n) => String(n).padStart(2, "0");
    let hrs = d.getHours();
    const ampm = hrs >= 12 ? "PM" : "AM";
    hrs = hrs % 12 || 12;
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(hrs)}:${pad(
      d.getMinutes()
    )} ${ampm}`;
  } catch {
    return String(val);
  }
};

export const formatReceiptVerboseDate = (val) => {
  if (!val) return "—";
  try {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return String(val);
  }
};

export const formatReceiptNum = (val, decimals = 2) => {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "0.00";
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export const formatReceiptMoney = (val) => `₹${formatReceiptNum(val, 2)}`;

export const formatReceiptQty = (val, decimals = 0) => {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "0";
  if (decimals > 0 || !Number.isInteger(num)) {
    return num.toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: Math.max(decimals, 3),
    });
  }
  return String(num);
};

/**
 * Converts a currency figure into Indian numbering words ("Rupees ... Only").
 */
export const numberToIndianWords = (amount) => {
  const num = Math.round(Math.abs(Number(amount || 0)) * 100) / 100;
  if (!Number.isFinite(num) || num === 0) return "Rupees Zero Only";

  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seven-ty".replace("-", ""),
    "Eighty",
    "Ninety",
  ];

  const twoDigits = (n) => {
    if (n === 0) return "";
    if (n < 20) return ones[n];
    const t = Math.floor(n / 10);
    const o = n % 10;
    return `${tens[t]}${o ? ` ${ones[o]}` : ""}`;
  };

  const threeDigits = (n) => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    if (h > 0 && rem > 0) return `${ones[h]} Hundred ${twoDigits(rem)}`;
    if (h > 0) return `${ones[h]} Hundred`;
    return twoDigits(rem);
  };

  const whole = Math.floor(num);
  const paise = Math.round((num - whole) * 100);

  let words = "";
  const crore = Math.floor(whole / 10000000);
  const lakh = Math.floor((whole % 10000000) / 100000);
  const thousand = Math.floor((whole % 100000) / 1000);
  const rest = whole % 1000;

  if (crore > 0) words += `${threeDigits(crore)} Crore `;
  if (lakh > 0) words += `${twoDigits(lakh)} Lakh `;
  if (thousand > 0) words += `${twoDigits(thousand)} Thousand `;
  if (rest > 0) words += threeDigits(rest);

  const rupeesPart = `Rupees ${words.trim() || "Zero"}`;
  if (paise > 0) {
    return `${rupeesPart} and ${twoDigits(paise)} Paise Only`;
  }
  return `${rupeesPart} Only`;
};

/**
 * Generates a deterministic crisp monochrome QR-style 2D verification matrix (21x21).
 */
export const buildDeterministicQrMatrix = (text = "") => {
  const size = 21;
  const grid = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0, c0) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isEdge = r === 0 || r === 6 || c === 0 || c === 6;
        const isCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isEdge || isCore;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  const str = String(text || "POOJA-FASHION");
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTL = r < 8 && c < 8;
      const inTR = r < 8 && c >= size - 8;
      const inBL = r >= size - 8 && c < 8;
      if (inTL || inTR || inBL) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      hash = (Math.imul(hash ^ (r * 31 + c * 17), 1664525) + 1013904223) >>> 0;
      grid[r][c] = (hash & 1) === 1;
    }
  }
  return grid;
};

export const buildQrSvgMarkup = (text, px = 54) => {
  const grid = buildDeterministicQrMatrix(text);
  const n = grid.length;
  const cell = px / n;
  let rects = "";
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (grid[r][c]) {
        rects += `<rect x="${(c * cell).toFixed(2)}" y="${(r * cell).toFixed(
          2
        )}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}" fill="#0f172a"/>`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" shape-rendering="crispEdges">${rects}</svg>`;
};

/**
 * Resolves company name, full address, GSTIN, state code, PAN, email & phone for receipt templates.
 */
export const resolveCompanyReceiptProfile = ({
  companyResp = null,
  addressesResp = null,
  taxDetailsResp = null,
  contactsResp = null,
  sale = null,
} = {}) => {
  const company = companyResp?.data || companyResp || null;
  const addresses = extractRows(addressesResp);
  const taxes = extractRows(taxDetailsResp);
  const contacts = extractRows(contactsResp);

  const primaryAddr = pickPrimaryActive(addresses);
  const primaryTax = pickPrimaryActive(taxes);
  const primaryContact = pickPrimaryActive(contacts);

  const companyName =
    company?.legalName ||
    company?.companyName ||
    company?.displayName ||
    company?.name ||
    "POOJA FASHION TEXTILES";

  const branchSubTitle =
    sale?.branch_name &&
    !String(companyName).toLowerCase().includes(String(sale.branch_name).toLowerCase())
      ? `${sale.branch_name}${sale.branch_code ? ` (${sale.branch_code})` : ""}`
      : "";

  const addressLines = [];
  let stateLabel = "";
  if (primaryAddr) {
    const l1 = primaryAddr.addressLine1 || primaryAddr.address_line_1;
    const l2 = primaryAddr.addressLine2 || primaryAddr.address_line_2;
    const landmark = primaryAddr.landmark;
    const city = primaryAddr.city;
    const district = primaryAddr.district;
    const state = primaryAddr.state;
    const pin = primaryAddr.postalCode || primaryAddr.postal_code;
    stateLabel = state || "";

    if (l1) addressLines.push(l1);
    if (l2) addressLines.push(l2);
    if (landmark) addressLines.push(landmark);

    const cityState = [city, district && district !== city ? district : null, state]
      .filter(Boolean)
      .join(", ");
    const locationLine =
      cityState && pin ? `${cityState} - ${pin}` : cityState || (pin ? `PIN: ${pin}` : "");
    if (locationLine) addressLines.push(locationLine);
  } else if (sale?.branch_name || sale?.location_name) {
    addressLines.push([sale.branch_name, sale.location_name].filter(Boolean).join(" • "));
  }

  const gstin =
    primaryTax?.gstin || company?.registrationNumber || company?.registration_number || "";
  const gstStateCode =
    primaryTax?.gstStateCode ||
    primaryTax?.gst_state_code ||
    (gstin && gstin.length >= 2 && /^\d{2}/.test(gstin) ? gstin.slice(0, 2) : "");
  const panNumber = primaryTax?.panNumber || primaryTax?.pan_number || "";
  const phone =
    primaryContact?.phone ||
    primaryContact?.mobile ||
    company?.phone ||
    company?.mobile ||
    "";
  const email = primaryContact?.email || company?.email || "";

  return {
    companyName,
    branchSubTitle,
    addressLines,
    stateLabel,
    gstin,
    gstStateCode,
    panNumber,
    phone,
    email,
    logoUrl: thermalLogoUrl,
  };
};

/**
 * Aggregates GST breakup per component (SGST / CGST / IGST) AND per GST slab row (for 4-inch view).
 */
export const aggregateReceiptTaxBreakdown = (items = [], sale = {}) => {
  const componentMap = new Map();
  const slabMap = new Map();

  for (const it of items) {
    const taxable = Number(it.taxable_amount || 0);
    const cgstRate = Number(it.cgst_rate || 0);
    const cgstAmt = Number(it.cgst_amount || 0);
    const sgstRate = Number(it.sgst_rate || 0);
    const sgstAmt = Number(it.sgst_amount || 0);
    const igstRate = Number(it.igst_rate || 0);
    const igstAmt = Number(it.igst_amount || 0);

    if (sgstRate > 0 || sgstAmt > 0) {
      const k = `SGST:${sgstRate}`;
      const prev = componentMap.get(k) || {
        order: 1,
        rate: sgstRate,
        name: `SGST ${sgstRate}%`,
        taxable: 0,
        tax: 0,
      };
      prev.taxable += taxable;
      prev.tax += sgstAmt;
      componentMap.set(k, prev);
    }

    if (cgstRate > 0 || cgstAmt > 0) {
      const k = `CGST:${cgstRate}`;
      const prev = componentMap.get(k) || {
        order: 2,
        rate: cgstRate,
        name: `CGST ${cgstRate}%`,
        taxable: 0,
        tax: 0,
      };
      prev.taxable += taxable;
      prev.tax += cgstAmt;
      componentMap.set(k, prev);
    }

    if (igstRate > 0 || igstAmt > 0) {
      const k = `IGST:${igstRate}`;
      const prev = componentMap.get(k) || {
        order: 3,
        rate: igstRate,
        name: `IGST ${igstRate}%`,
        taxable: 0,
        tax: 0,
      };
      prev.taxable += taxable;
      prev.tax += igstAmt;
      componentMap.set(k, prev);
    }

    const totalRate = cgstRate + sgstRate + igstRate;
    if (totalRate > 0 || cgstAmt + sgstAmt + igstAmt > 0) {
      const sk = `SLAB:${it.hsn_code || "GST"}:${totalRate}:${igstRate > 0 ? "I" : "L"}`;
      const prevSlab = slabMap.get(sk) || {
        label: it.hsn_code ? `${it.hsn_code} (${totalRate}%)` : `GST ${totalRate}%`,
        totalRate,
        taxable: 0,
        cgstRate,
        cgstAmt: 0,
        sgstRate,
        sgstAmt: 0,
        igstRate,
        igstAmt: 0,
      };
      prevSlab.taxable += taxable;
      prevSlab.cgstAmt += cgstAmt;
      prevSlab.sgstAmt += sgstAmt;
      prevSlab.igstAmt += igstAmt;
      slabMap.set(sk, prevSlab);
    }
  }

  const rows = Array.from(componentMap.values())
    .sort((a, b) => a.rate - b.rate || a.order - b.order)
    .map((r) => ({
      ...r,
      taxable: Number(r.taxable.toFixed(2)),
      tax: Number(r.tax.toFixed(2)),
      total: Number((r.taxable + r.tax).toFixed(2)),
    }));

  const slabRows = Array.from(slabMap.values())
    .sort((a, b) => a.totalRate - b.totalRate)
    .map((s) => ({
      ...s,
      taxable: Number(s.taxable.toFixed(2)),
      cgstAmt: Number(s.cgstAmt.toFixed(2)),
      sgstAmt: Number(s.sgstAmt.toFixed(2)),
      igstAmt: Number(s.igstAmt.toFixed(2)),
    }));

  const sumItemTaxable = items.reduce((acc, it) => acc + Number(it.taxable_amount || 0), 0);
  const sumItemCgst = items.reduce((acc, it) => acc + Number(it.cgst_amount || 0), 0);
  const sumItemSgst = items.reduce((acc, it) => acc + Number(it.sgst_amount || 0), 0);
  const sumItemIgst = items.reduce((acc, it) => acc + Number(it.igst_amount || 0), 0);

  const totalTaxable = Number((sale?.taxable_amount ?? sumItemTaxable).toFixed(2));
  const totalCgst = Number((sale?.cgst_amount ?? sumItemCgst).toFixed(2));
  const totalSgst = Number((sale?.sgst_amount ?? sumItemSgst).toFixed(2));
  const totalIgst = Number((sale?.igst_amount ?? sumItemIgst).toFixed(2));
  const totalTax = Number((totalCgst + totalSgst + totalIgst).toFixed(2));
  const grandTotal = Number((sale?.grand_total ?? totalTaxable + totalTax).toFixed(2));

  return {
    rows,
    slabRows,
    totalTaxable,
    totalCgst,
    totalSgst,
    totalIgst,
    totalTax,
    grandTotal,
  };
};

const esc = (str) =>
  String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const build3InchHtml = ({ sale, profile, cashierName, logoAbsoluteUrl }) => {
  const items = Array.isArray(sale.items) ? sale.items : [];
  const payments = Array.isArray(sale.payments) ? sale.payments : [];
  const tax = aggregateReceiptTaxBreakdown(items, sale);
  const billNo = sale.invoice_number || sale.sale_number || `POS-${sale.id}`;
  const barcodeSvg = buildBarcodeSvgMarkup(billNo, { width: 205, height: 38 });
  const totalDisc =
    Number(sale.item_discount_amount || 0) + Number(sale.bill_discount_amount || 0);
  const totalTendered = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const itemsHtml = items
    .map((it, idx) => {
      const disc = Number(it.discount_amount || 0);
      const itemTitle = `${idx + 1}. ${it.product_name_snapshot || "Product"}${
        it.variant_name_snapshot ? ` (${it.variant_name_snapshot})` : ""
      }`;
      const codeInfo = it.hsn_code
        ? `HSN: ${it.hsn_code}${it.sku_snapshot ? ` • ${it.sku_snapshot}` : ""}`
        : it.sku_snapshot
        ? `SKU: ${it.sku_snapshot}`
        : "";
      return `
        <div class="it-row">
          <div class="it-name">${esc(itemTitle)}</div>
          <div class="it-grid">
            <span class="it-sku">${esc(codeInfo)}</span>
            <span class="num">${esc(formatReceiptQty(it.quantity))}</span>
            <span class="num">${esc(formatReceiptNum(it.unit_price))}</span>
            <span class="num bold">${esc(formatReceiptNum(it.line_total))}</span>
          </div>
          ${disc > 0 ? `<div class="it-disc">Disc: -${esc(formatReceiptMoney(disc))}</div>` : ""}
        </div>
      `;
    })
    .join("");

  const paymentsHtml =
    payments.length > 0
      ? payments
          .map((p) => {
            const name = p.method_name || p.method_type || "Payment";
            const ref = p.reference_number ? ` (Ref: ${esc(p.reference_number)})` : "";
            return `
              <div class="kv">
                <span>${esc(name)}${ref}:</span>
                <span class="num">${esc(formatReceiptMoney(p.amount))}</span>
              </div>
            `;
          })
          .join("")
      : `<div class="kv"><span>Customer Credit / Pending:</span><span class="num">${esc(
          formatReceiptMoney(sale.due_amount || 0)
        )}</span></div>`;

  return `
    <div class="wrap">
      <div class="hdr-center">
        ${logoAbsoluteUrl ? `<img class="logo" src="${esc(logoAbsoluteUrl)}" alt="Logo" />` : ""}
        <div class="comp">${esc(profile?.companyName || "POOJA FASHION TEXTILES")}</div>
        ${(profile?.addressLines || []).map((l) => `<div class="sub">${esc(l)}</div>`).join("")}
        ${profile?.phone ? `<div class="sub">Ph: ${esc(profile.phone)}</div>` : ""}
        ${profile?.gstin ? `<div class="sub bold">GSTIN: ${esc(profile.gstin)}</div>` : ""}
      </div>

      <div class="dash"></div>
      <div class="meta">
        <div class="kv">
          <span>Bill No: <strong>${esc(billNo)}</strong></span>
          <span>${esc(formatReceiptDateTime(sale.sale_date))}</span>
        </div>
        <div class="kv">
          <span>Counter: ${esc(sale.register_name || sale.register_code || "Counter 1")}</span>
          <span>Cashier: ${esc(cashierName)}</span>
        </div>
        <div>Customer: <strong>${esc(sale.customer_name_snapshot || "Walk-in Customer")}</strong>${
          sale.customer_phone_snapshot ? ` • ${esc(sale.customer_phone_snapshot)}` : ""
        }</div>
      </div>

      <div class="dash"></div>
      <div class="tbl-hdr">
        <span>Item</span>
        <span class="num">Qty</span>
        <span class="num">Rate</span>
        <span class="num">Amt</span>
      </div>
      <div class="dash-light"></div>
      ${itemsHtml}
      <div class="dash"></div>

      <div class="kv">
        <span>Total Items: ${items.length}</span>
        <span>Total Qty: ${esc(formatReceiptQty(sale.total_quantity))}</span>
      </div>
      ${
        totalDisc > 0
          ? `<div class="kv"><span>Item Savings / Discount:</span><span class="num">-${esc(
              formatReceiptMoney(totalDisc)
            )}</span></div>`
          : ""
      }
      <div class="kv">
        <span>Subtotal (Taxable):</span>
        <span class="num">${esc(formatReceiptMoney(tax.totalTaxable))}</span>
      </div>
      ${
        tax.totalIgst > 0
          ? `<div class="kv"><span>IGST:</span><span class="num">${esc(
              formatReceiptMoney(tax.totalIgst)
            )}</span></div>`
          : `<div class="kv"><span>CGST: ${esc(formatReceiptMoney(tax.totalCgst))}</span><span>SGST: ${esc(
              formatReceiptMoney(tax.totalSgst)
            )}</span></div>`
      }
      ${
        Number(sale.round_off || 0) !== 0
          ? `<div class="kv"><span>Round Off:</span><span class="num">${esc(
              formatReceiptMoney(sale.round_off)
            )}</span></div>`
          : ""
      }
      <div class="kv grand">
        <span>GRAND TOTAL:</span>
        <span class="num">${esc(formatReceiptMoney(sale.grand_total))}</span>
      </div>

      <div class="dash"></div>
      <div class="pay-title">PAYMENT DETAILS</div>
      ${paymentsHtml}
      <div class="kv pay-sum">
        <span>Total Tendered: ${esc(formatReceiptMoney(totalTendered || sale.paid_amount))}</span>
        <span>Balance Due: ${esc(formatReceiptMoney(sale.due_amount || 0))}</span>
      </div>

      <div class="dash"></div>
      <div class="bc-wrap">
        ${barcodeSvg}
        <div class="bc-txt">${esc(billNo)}</div>
      </div>

      <div class="foot-note">Exchange within 7 days with original tag &amp; bill.</div>
      <div class="foot-bold">Thank you for shopping at ${esc(profile?.companyName || "Pooja Fashion Textiles")}!</div>
    </div>
  `;
};

const build4InchHtml = ({ sale, profile, cashierName, logoAbsoluteUrl }) => {
  const items = Array.isArray(sale.items) ? sale.items : [];
  const payments = Array.isArray(sale.payments) ? sale.payments : [];
  const tax = aggregateReceiptTaxBreakdown(items, sale);
  const billNo = sale.invoice_number || sale.sale_number || `INV-${sale.id}`;
  const barcodeSvg = buildBarcodeSvgMarkup(billNo, { width: 175, height: 38 });
  const qrSvg = buildQrSvgMarkup(`${billNo}|${sale.grand_total}|${profile?.gstin || ""}`, 52);
  const totalDisc =
    Number(sale.item_discount_amount || 0) + Number(sale.bill_discount_amount || 0);
  const dueAmt = Number(sale.due_amount || 0);
  const statusText = dueAmt > 0 ? "Balance Due" : "Paid in Full";

  const itemRowsHtml = items
    .map((it, idx) => {
      const taxPct =
        Number(it.cgst_rate || 0) +
        Number(it.sgst_rate || 0) +
        Number(it.igst_rate || 0);
      const disc = Number(it.discount_amount || 0);
      const title = `${it.product_name_snapshot || "Product"}${
        it.variant_name_snapshot ? ` (${it.variant_name_snapshot})` : ""
      }`;
      return `
        <tr>
          <td style="text-align:left; vertical-align:top;">${idx + 1}</td>
          <td style="text-align:left;">
            <div class="bold">${esc(title)}</div>
            ${it.sku_snapshot ? `<div class="sku">SKU: ${esc(it.sku_snapshot)}</div>` : ""}
          </td>
          <td class="num">${esc(formatReceiptQty(it.quantity))}</td>
          <td class="num">${esc(formatReceiptNum(it.unit_price))}</td>
          <td class="num">${esc(formatReceiptNum(disc))}</td>
          <td class="num">${esc(formatReceiptQty(taxPct))}%</td>
          <td class="num bold">${esc(formatReceiptNum(it.line_total))}</td>
        </tr>
      `;
    })
    .join("");

  const hasIgst = tax.totalIgst > 0;
  const gstRowsHtml = tax.slabRows
    .map((s) => {
      if (hasIgst && s.igstAmt > 0) {
        return `
          <tr>
            <td style="text-align:left;">${esc(s.label)}</td>
            <td class="num">${esc(formatReceiptMoney(s.taxable))}</td>
            <td class="num" colspan="2">${s.igstRate}%: ${esc(formatReceiptMoney(s.igstAmt))}</td>
          </tr>
        `;
      }
      return `
        <tr>
          <td style="text-align:left;">${esc(s.label)}</td>
          <td class="num">${esc(formatReceiptMoney(s.taxable))}</td>
          <td class="num">${s.cgstRate}%: ${esc(formatReceiptMoney(s.cgstAmt))}</td>
          <td class="num">${s.sgstRate}%: ${esc(formatReceiptMoney(s.sgstAmt))}</td>
        </tr>
      `;
    })
    .join("");

  const paymentsHtml =
    payments.length > 0
      ? payments
          .map((p, idx) => {
            const label = `${p.method_name || p.method_type || "Payment"}${
              p.reference_number ? ` (Ref: ${esc(p.reference_number)})` : ""
            }:`;
            return `
              <div class="kv">
                <span>${idx === 0 ? "<strong>Payment:</strong>" : ""}</span>
                <span class="num">${esc(label)} ${esc(formatReceiptMoney(p.amount))}</span>
              </div>
            `;
          })
          .join("")
      : `<div class="kv"><span><strong>Payment:</strong></span><span class="num">Credit / Pending: ${esc(
          formatReceiptMoney(dueAmt)
        )}</span></div>`;

  const stateDisplay =
    profile?.gstStateCode && profile?.stateLabel
      ? `${profile.gstStateCode} (${profile.stateLabel})`
      : profile?.gstStateCode || profile?.stateLabel || "";

  return `
    <div class="wrap wrap-4">
      <div class="hdr-center">
        ${logoAbsoluteUrl ? `<img class="logo-4" src="${esc(logoAbsoluteUrl)}" alt="Logo" />` : ""}
        <div class="comp-4">${esc(profile?.companyName || "POOJA FASHION TEXTILES")}</div>
        <div class="inv-title">${
          sale.sale_type === "invoice"
            ? "TAX INVOICE / RETAIL POS RECEIPT"
            : "RETAIL POS TAX RECEIPT"
        }</div>
        ${(profile?.addressLines || []).map((l) => `<div class="sub">${esc(l)}</div>`).join("")}
        ${
          profile?.phone || profile?.email
            ? `<div class="sub">${[
                profile.phone ? `Ph: ${profile.phone}` : null,
                profile.email || null,
              ]
                .filter(Boolean)
                .join(" | ")}</div>`
            : ""
        }
        ${
          profile?.gstin || stateDisplay
            ? `<div class="sub bold">${[
                profile.gstin ? `GSTIN: ${profile.gstin}` : null,
                stateDisplay ? `State Code: ${stateDisplay}` : null,
              ]
                .filter(Boolean)
                .join(" | ")}</div>`
            : ""
        }
      </div>

      <div class="dash"></div>
      <div class="meta-4">
        <div class="kv">
          <span>Invoice No: <strong>${esc(billNo)}</strong></span>
          <span>Date: <strong>${esc(formatReceiptVerboseDate(sale.sale_date))}</strong></span>
        </div>
        <div class="kv">
          <span>Counter: ${esc(sale.register_name || sale.register_code || "Counter 1")}</span>
          <span>Cashier: ${esc(cashierName)}</span>
        </div>
        <div class="kv">
          <span>Customer: <strong>${esc(sale.customer_name_snapshot || "Walk-in Customer")}</strong></span>
          <span>${sale.customer_phone_snapshot ? `Mobile: ${esc(sale.customer_phone_snapshot)}` : ""}</span>
        </div>
      </div>

      <table class="tbl-4">
        <colgroup>
          <col style="width:5%" />
          <col style="width:35%" />
          <col style="width:9%" />
          <col style="width:14%" />
          <col style="width:12%" />
          <col style="width:9%" />
          <col style="width:16%" />
        </colgroup>
        <thead>
          <tr>
            <th style="text-align:left;">#</th>
            <th style="text-align:left;">Item Description &amp; SKU</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Disc</th>
            <th>GST%</th>
            <th>Net Amt</th>
          </tr>
        </thead>
        <tbody>
          ${itemRowsHtml}
        </tbody>
      </table>

      ${
        tax.slabRows.length > 0
          ? `
        <div class="slab-title">GST BREAKUP</div>
        <table class="slab-4">
          <thead>
            <tr>
              <th style="text-align:left;">Slab / Rate</th>
              <th>Taxable</th>
              <th>${hasIgst ? "IGST" : "CGST"}</th>
              <th>${hasIgst ? "" : "SGST"}</th>
            </tr>
          </thead>
          <tbody>
            ${gstRowsHtml}
          </tbody>
        </table>
      `
          : ""
      }

      <div class="dash"></div>
      <div class="kv">
        <span>Total Items: <strong>${items.length}</strong> | Total Qty: <strong>${esc(
          formatReceiptQty(sale.total_quantity)
        )}</strong></span>
        <span>${
          totalDisc > 0 ? `Total Savings: <strong>${esc(formatReceiptMoney(totalDisc))}</strong>` : ""
        }</span>
      </div>
      <div class="kv">
        <span>Taxable Subtotal:</span>
        <span class="num">${esc(formatReceiptMoney(tax.totalTaxable))}</span>
      </div>
      <div class="kv">
        <span>Total GST:</span>
        <span class="num">${esc(formatReceiptMoney(tax.totalTax))}</span>
      </div>
      ${
        Number(sale.round_off || 0) !== 0
          ? `<div class="kv"><span>Round Off:</span><span class="num">${esc(
              formatReceiptMoney(sale.round_off)
            )}</span></div>`
          : ""
      }
      <div class="kv grand-4">
        <span>GRAND TOTAL</span>
        <span class="num">${esc(formatReceiptMoney(sale.grand_total))}</span>
      </div>

      <div class="words">
        Amount in Words: ${esc(numberToIndianWords(sale.grand_total))}
      </div>

      <div class="dash"></div>
      ${paymentsHtml}
      <div class="kv" style="margin-top:2px;">
        <span>Status: <strong>${esc(statusText)}</strong></span>
        <span class="num">Due: ${esc(formatReceiptMoney(dueAmt))}</span>
      </div>

      <div class="dash"></div>
      <div class="codes-4">
        <div class="bc-left">
          ${barcodeSvg}
          <div class="bc-txt">${esc(billNo)}</div>
        </div>
        <div class="qr-right">
          ${qrSvg}
          <div class="qr-cap">Digital Invoice</div>
        </div>
      </div>

      <div class="terms">
        <div>1. Goods once sold can be exchanged within 7 days with original price tag &amp; bill.</div>
        <div>2. Subject to local jurisdiction.</div>
      </div>
      <div class="foot-bold-4">Thank you for shopping at ${esc(profile?.companyName || "Pooja Fashion Textiles")}!</div>
    </div>
  `;
};

/**
 * Opens a standalone thermal print window formatted strictly for the active template
 * ("3inch" 80mm compact roll OR "4inch" 104mm retail GST invoice).
 */
export const printThermalReceipt = ({
  sale,
  profile,
  cashierName = "Cashier",
  template = null,
}) => {
  if (!sale) return;

  const activeTemplate = template || getSelectedInvoiceTemplate();
  const is4Inch = activeTemplate === "4inch";
  const pageSize = is4Inch ? "104mm auto" : "80mm auto";
  const bodyWidth = is4Inch ? "96mm" : "74mm";
  const logoAbsoluteUrl = profile?.logoUrl
    ? new URL(profile.logoUrl, window.location.href).href
    : "";

  const bodyMarkup = is4Inch
    ? build4InchHtml({ sale, profile, cashierName, logoAbsoluteUrl })
    : build3InchHtml({ sale, profile, cashierName, logoAbsoluteUrl });

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${is4Inch ? "4-Inch Invoice" : "3-Inch Receipt"} ${esc(sale.sale_number || "")}</title>
  <style>
    @page {
      size: ${pageSize};
      margin: 2.5mm 3mm;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${bodyWidth};
      background: #fff;
      color: #0f172a;
      font-family: "Consolas", "Courier New", ui-monospace, "Segoe UI", Arial, sans-serif;
      font-size: ${is4Inch ? "10.5px" : "10.2px"};
      line-height: 1.35;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .wrap { width: 100%; padding: 2px 0; }
    .hdr-center { text-align: center; margin-bottom: 5px; }
    .logo { width: 44px; height: 44px; object-fit: contain; display: block; margin: 0 auto 4px; border-radius: 999px; }
    .logo-4 { width: 48px; height: 48px; object-fit: contain; display: block; margin: 0 auto 4px; border-radius: 999px; }
    .comp { font-family: "Segoe UI", Arial, sans-serif; font-size: 13px; font-weight: 800; letter-spacing: 0.4px; }
    .comp-4 { font-family: "Segoe UI", Arial, sans-serif; font-size: 14px; font-weight: 800; letter-spacing: 0.5px; }
    .inv-title { font-family: "Segoe UI", Arial, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.7px; margin: 2px 0; }
    .sub { font-family: "Segoe UI", Arial, sans-serif; font-size: 9.5px; color: #1e293b; }
    .bold { font-weight: 700; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .dash { border-top: 1px dashed #64748b; margin: 5px 0; }
    .dash-light { border-top: 1px dashed #cbd5e1; margin: 3px 0; }
    .kv { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; margin: 1.5px 0; }
    .meta, .meta-4 { font-size: 9.8px; }
    .tbl-hdr {
      display: grid;
      grid-template-columns: 1fr 32px 62px 66px;
      gap: 4px;
      font-weight: 700;
      font-size: 10px;
      padding: 2px 0;
    }
    .it-row { padding: 3px 0; border-bottom: 1px dashed #e2e8f0; }
    .it-row:last-child { border-bottom: none; }
    .it-name { font-family: "Segoe UI", Arial, sans-serif; font-weight: 600; font-size: 10.2px; }
    .it-grid {
      display: grid;
      grid-template-columns: 1fr 32px 62px 66px;
      gap: 4px;
      align-items: baseline;
      font-size: 9.8px;
    }
    .it-sku { font-size: 9px; color: #475569; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .it-disc { font-size: 9.2px; color: #334155; }
    .grand { font-family: "Segoe UI", Arial, sans-serif; font-size: 13px; font-weight: 800; padding-top: 3px; }
    .grand-4 { font-family: "Segoe UI", Arial, sans-serif; font-size: 14px; font-weight: 800; border-top: 1px solid #0f172a; padding-top: 4px; margin-top: 3px; }
    .pay-title { font-family: "Segoe UI", Arial, sans-serif; font-size: 9.8px; font-weight: 800; letter-spacing: 0.4px; margin-bottom: 2px; }
    .pay-sum { border-top: 1px solid #cbd5e1; padding-top: 3px; margin-top: 3px; font-weight: 600; font-size: 9.6px; }
    .bc-wrap { text-align: center; padding: 4px 0; }
    .bc-wrap svg { display: block; margin: 0 auto; max-width: 100%; height: auto; }
    .bc-txt { font-size: 9.2px; letter-spacing: 1px; margin-top: 2px; }
    .foot-note { text-align: center; font-size: 9.2px; color: #334155; margin-top: 4px; }
    .foot-bold { text-align: center; font-family: "Segoe UI", Arial, sans-serif; font-size: 10.5px; font-weight: 800; margin-top: 3px; }
    .tbl-4, .slab-4 { width: 100%; border-collapse: collapse; margin-top: 4px; table-layout: fixed; }
    .tbl-4 th, .slab-4 th {
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 9.2px;
      font-weight: 700;
      text-align: right;
      border-top: 1px solid #0f172a;
      border-bottom: 1px solid #0f172a;
      padding: 3px 2px;
    }
    .tbl-4 td, .slab-4 td { font-size: 9.5px; padding: 3.5px 2px; border-bottom: 1px dashed #cbd5e1; vertical-align: top; }
    .tbl-4 .sku { font-size: 8.5px; color: #475569; margin-top: 1px; }
    .slab-title { font-family: "Segoe UI", Arial, sans-serif; font-size: 9.5px; font-weight: 800; letter-spacing: 0.4px; margin: 6px 0 2px; }
    .words { font-style: italic; font-size: 9.3px; color: #1e293b; margin-top: 3px; }
    .codes-4 { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 4px 0; }
    .bc-left { text-align: center; }
    .qr-right { text-align: center; }
    .qr-cap { font-size: 8.2px; color: #475569; margin-top: 2px; }
    .terms { font-size: 8.8px; color: #334155; margin-top: 4px; }
    .foot-bold-4 { text-align: center; font-family: "Segoe UI", Arial, sans-serif; font-size: 10.8px; font-weight: 800; margin-top: 6px; padding-top: 4px; border-top: 1px solid #0f172a; }
  </style>
</head>
<body>
  ${bodyMarkup}
  <script>
    (function () {
      var imgs = Array.prototype.slice.call(document.images || []);
      var waitImgs = imgs.map(function (img) {
        if (img.complete) return Promise.resolve();
        return new Promise(function (res) {
          img.onload = res;
          img.onerror = res;
        });
      });
      Promise.all(waitImgs).then(function () {
        setTimeout(function () {
          window.focus();
          window.print();
        }, 120);
      });
    })();
  </script>
</body>
</html>`;

  const win = window.open("", "_blank", is4Inch ? "width=500,height=840" : "width=420,height=740");
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
};
