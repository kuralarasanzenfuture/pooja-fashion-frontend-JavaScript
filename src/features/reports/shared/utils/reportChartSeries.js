import { formatShortReportDate, toLocalIsoDate } from "./reportFormatters.js";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTH_MAP = MONTH_SHORT.reduce((acc, m, idx) => {
  acc[m.toLowerCase()] = idx + 1;
  return acc;
}, {});

const FULL_MONTH_MAP = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

/**
 * Extracts a normalized YYYY-MM-DD date string from ISO date/datetime inputs.
 */
export function parseIsoDateOnly(value) {
  if (!value) return "";
  const str = String(value).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return "";
  return toLocalIsoDate(parsed);
}

/**
 * Extracts a normalized YYYY-MM key from various backend monthly row shapes.
 */
export function parseMonthKey(row, labelKey) {
  if (row?.month_key && /^\d{4}-\d{2}/.test(String(row.month_key))) {
    return String(row.month_key).slice(0, 7);
  }
  const yr = Number(row?.year);
  const mo = Number(row?.month_number);
  if (yr >= 1900 && mo >= 1 && mo <= 12) {
    return `${yr}-${String(mo).padStart(2, "0")}`;
  }
  const raw = String(row?.[labelKey] ?? row?.month_label ?? "").trim();
  if (/^\d{4}-\d{2}/.test(raw)) return raw.slice(0, 7);
  const textMatch = raw.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (textMatch) {
    const token = textMatch[1].toLowerCase();
    const mapped = MONTH_MAP[token.slice(0, 3)] || FULL_MONTH_MAP[token];
    if (mapped) return `${textMatch[2]}-${String(mapped).padStart(2, "0")}`;
  }
  return "";
}

/**
 * Shifts a YYYY-MM-DD string by N calendar days using UTC math so DST cannot skew dates.
 */
export function shiftIsoDays(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(
    dt.getUTCDate()
  ).padStart(2, "0")}`;
}

/**
 * Computes signed whole-day difference (endIso - startIso) in UTC days.
 */
export function diffIsoDays(startIso, endIso) {
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  const a = Date.UTC(sy, (sm || 1) - 1, sd || 1);
  const b = Date.UTC(ey, (em || 1) - 1, ed || 1);
  return Math.round((b - a) / 86400000);
}

function formatAxisDay(isoDate, showYear = false) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const mon = MONTH_SHORT[(m || 1) - 1] || "";
  const day = String(d || 1).padStart(2, "0");
  return showYear ? `${day} ${mon} '${String(y).slice(-2)}` : `${day} ${mon}`;
}

function formatMonthLong(ym) {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTH_SHORT[(m || 1) - 1] || ""} ${y}`;
}

function extractRowTooltipMeta(row) {
  if (!row) return null;
  const bills =
    row.invoice_count !== undefined && row.invoice_count !== null
      ? Number(row.invoice_count)
      : row.transaction_count !== undefined && row.transaction_count !== null
      ? Number(row.transaction_count)
      : null;
  const returnsAmt =
    row.returns_amount !== undefined && row.returns_amount !== null
      ? Number(row.returns_amount)
      : null;
  return { bills, returnsAmt };
}

function buildMonthlySeries({ rows, labelKey, valueKey, year, fromDate, toDate, preset }) {
  const map = new Map();
  const rowYears = new Set();

  for (const r of rows) {
    const ym = parseMonthKey(r, labelKey);
    if (!ym) continue;
    rowYears.add(Number(ym.slice(0, 4)));
    const prev = map.get(ym);
    const val = Number(r?.[valueKey] || 0);
    const meta = extractRowTooltipMeta(r);
    if (prev) {
      prev.value += val;
      if (meta?.bills !== null) prev.bills = (prev.bills || 0) + meta.bills;
      if (meta?.returnsAmt !== null) prev.returnsAmt = (prev.returnsAmt || 0) + meta.returnsAmt;
    } else {
      map.set(ym, {
        value: val,
        bills: meta?.bills ?? null,
        returnsAmt: meta?.returnsAmt ?? null,
      });
    }
  }

  let targetYear = Number(year);
  if (!targetYear) {
    if (fromDate) targetYear = Number(fromDate.slice(0, 4));
    else if (toDate) targetYear = Number(toDate.slice(0, 4));
    else if (rowYears.size === 1) targetYear = [...rowYears][0];
    else targetYear = new Date().getFullYear();
  }

  // Span multi-year range only when rows or explicit filter span different years and no single year lock applies
  const sortedKeys = [...map.keys()].sort();
  let monthKeys = [];
  if (!year && sortedKeys.length > 1 && rowYears.size > 1) {
    const minYm = sortedKeys[0];
    const maxYm = sortedKeys[sortedKeys.length - 1];
    let curY = Number(minYm.slice(0, 4));
    let curM = Number(minYm.slice(5, 7));
    const endY = Number(maxYm.slice(0, 4));
    const endM = Number(maxYm.slice(5, 7));
    let safety = 0;
    while ((curY < endY || (curY === endY && curM <= endM)) && safety < 24) {
      monthKeys.push(`${curY}-${String(curM).padStart(2, "0")}`);
      curM += 1;
      if (curM > 12) {
        curM = 1;
        curY += 1;
      }
      safety += 1;
    }
  } else {
    monthKeys = Array.from({ length: 12 }, (_, idx) => {
      const m = String(idx + 1).padStart(2, "0");
      return `${targetYear}-${m}`;
    });
  }

  const spansMultiYear = new Set(monthKeys.map((k) => k.slice(0, 4))).size > 1;
  let scopedKeys = monthKeys;
  if (preset === "H1") {
    scopedKeys = monthKeys.filter((k) => Number(k.slice(5, 7)) <= 6);
  } else if (preset === "H2") {
    scopedKeys = monthKeys.filter((k) => Number(k.slice(5, 7)) >= 7);
  } else if (preset === "6M" && monthKeys.length > 6) {
    scopedKeys = monthKeys.slice(-6);
  }

  const items = scopedKeys.map((ym) => {
    const hit = map.get(ym);
    const moIdx = Number(ym.slice(5, 7)) - 1;
    const yrShort = `'${ym.slice(2, 4)}`;
    return {
      key: ym,
      shortLabel: spansMultiYear ? `${MONTH_SHORT[moIdx]} ${yrShort}` : MONTH_SHORT[moIdx],
      fullLabel: formatMonthLong(ym),
      value: hit ? hit.value : 0,
      hasRecord: Boolean(hit),
      bills: hit?.bills ?? null,
      returnsAmt: hit?.returnsAmt ?? null,
    };
  });

  const periodCaption =
    items.length > 0
      ? `${items[0].fullLabel} – ${items[items.length - 1].fullLabel}`
      : String(targetYear);

  return { items, periodCaption };
}

function buildDailySeries({ rows, labelKey, valueKey, fromDate, toDate, preset }) {
  const map = new Map();

  for (const r of rows) {
    const iso = parseIsoDateOnly(r?.[labelKey] ?? r?.date);
    if (!iso) continue;
    const val = Number(r?.[valueKey] || 0);
    const meta = extractRowTooltipMeta(r);
    const prev = map.get(iso);
    if (prev) {
      prev.value += val;
      if (meta?.bills !== null) prev.bills = (prev.bills || 0) + meta.bills;
      if (meta?.returnsAmt !== null) prev.returnsAmt = (prev.returnsAmt || 0) + meta.returnsAmt;
    } else {
      map.set(iso, {
        value: val,
        bills: meta?.bills ?? null,
        returnsAmt: meta?.returnsAmt ?? null,
      });
    }
  }

  const sortedRowDates = [...map.keys()].sort();
  const todayIso = toLocalIsoDate(new Date());
  const firstRowIso = sortedRowDates[0] || "";
  const latestRowIso = sortedRowDates[sortedRowDates.length - 1] || "";

  let anchorEnd = toDate || todayIso;
  if (!toDate && latestRowIso) {
    if (latestRowIso > todayIso || diffIsoDays(latestRowIso, todayIso) > 25) {
      anchorEnd = latestRowIso;
    }
  }

  let startIso;
  let endIso = anchorEnd;

  if (preset === "custom" && (fromDate || toDate)) {
    startIso = fromDate || firstRowIso || shiftIsoDays(endIso, -29);
    if (diffIsoDays(startIso, endIso) < 0) startIso = endIso;
  } else if (preset === "7D") {
    startIso = shiftIsoDays(endIso, -6);
  } else if (preset === "14D") {
    startIso = shiftIsoDays(endIso, -13);
  } else if (preset === "1M") {
    startIso = shiftIsoDays(endIso, -29);
  } else if (preset === "Month") {
    const [ey, em] = endIso.split("-").map(Number);
    const lastDayOfMonth = new Date(Date.UTC(ey, em, 0)).getUTCDate();
    startIso = `${ey}-${String(em).padStart(2, "0")}-01`;
    endIso = `${ey}-${String(em).padStart(2, "0")}-${String(lastDayOfMonth).padStart(2, "0")}`;
  } else {
    // "All" - ensure sparse single-day or few-day data still spans a clean 14-day window
    const naturalStart = fromDate || firstRowIso || shiftIsoDays(endIso, -13);
    const naturalSpan = diffIsoDays(naturalStart, endIso);
    startIso = naturalSpan < 13 && !fromDate ? shiftIsoDays(endIso, -13) : naturalStart;
  }

  let totalDays = diffIsoDays(startIso, endIso) + 1;
  if (totalDays > 120) {
    // Cap raw daily points to trailing 120 days so SVG curve stays clean and legible
    startIso = shiftIsoDays(endIso, -119);
    totalDays = 120;
  }

  const spansMultiYear = startIso.slice(0, 4) !== endIso.slice(0, 4);
  const items = [];
  for (let offset = 0; offset < Math.max(1, totalDays); offset += 1) {
    const iso = shiftIsoDays(startIso, offset);
    const hit = map.get(iso);
    items.push({
      key: iso,
      shortLabel: formatAxisDay(iso, spansMultiYear),
      fullLabel: formatShortReportDate(iso),
      value: hit ? hit.value : 0,
      hasRecord: Boolean(hit),
      bills: hit?.bills ?? null,
      returnsAmt: hit?.returnsAmt ?? null,
    });
  }

  const periodCaption =
    items.length > 1
      ? `${items[0].fullLabel} – ${items[items.length - 1].fullLabel}`
      : items[0]?.fullLabel || "";

  return { items, periodCaption };
}

function buildCategoricalSeries({ rows, labelKey, valueKey, limit = 12 }) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const items = safeRows.slice(0, limit).map((r, idx) => {
    const meta = extractRowTooltipMeta(r);
    const rawLabel = String(r?.[labelKey] || `#${idx + 1}`).trim();
    return {
      key: `${rawLabel}-${idx}`,
      shortLabel: rawLabel.length > 12 ? `${rawLabel.slice(0, 11)}…` : rawLabel,
      fullLabel: rawLabel,
      value: Number(r?.[valueKey] || 0),
      hasRecord: true,
      bills: meta?.bills ?? null,
      returnsAmt: meta?.returnsAmt ?? null,
    };
  });

  return {
    items,
    periodCaption: items.length ? `Top ${items.length} ranked entries` : "",
  };
}

/**
 * Normalizes monthly, daily, and categorical report rows into a clean chronological chart series.
 */
export function buildNormalizedChartSeries({
  kind = "categorical",
  rows = [],
  labelKey,
  valueKey,
  year,
  fromDate,
  toDate,
  preset,
}) {
  const safeRows = Array.isArray(rows) ? rows : [];
  if (kind === "monthly") {
    return buildMonthlySeries({ rows: safeRows, labelKey, valueKey, year, fromDate, toDate, preset });
  }
  if (kind === "daily") {
    return buildDailySeries({ rows: safeRows, labelKey, valueKey, fromDate, toDate, preset });
  }
  return buildCategoricalSeries({ rows: safeRows, labelKey, valueKey });
}

/**
 * Selects evenly distributed X-axis tick indices so labels never collide horizontally.
 */
export function pickAxisTickIndices(count, maxTicks = 8) {
  if (count <= 0) return [];
  if (count <= maxTicks) {
    return Array.from({ length: count }, (_, i) => i);
  }
  const indices = new Set([0, count - 1]);
  const slots = maxTicks - 1;
  for (let s = 1; s < slots; s += 1) {
    const idx = Math.round((s / slots) * (count - 1));
    indices.add(idx);
  }
  return [...indices].sort((a, b) => a - b);
}
