import {
  diffIsoDays,
  parseIsoDateOnly,
  shiftIsoDays,
} from "../../../shared/utils/reportChartSeries.js";
import { formatShortReportDate, toLocalIsoDate } from "../../../shared/utils/reportFormatters.js";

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

/**
 * Formats 0..23 hour into readable 12-hour label ("12:00 AM", "03:00 PM").
 */
export function formatHour12(hour) {
  const h24 = ((Number(hour) % 24) + 24) % 24;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:00 ${suffix}`;
}

/**
 * Formats hour & minute into both 12-hour ("09:56 AM") and 24-hour railway ("09:56") labels.
 */
export function formatTimeDual(hour, minute = 0) {
  const h24 = ((Number(hour) % 24) + 24) % 24;
  const m = Math.max(0, Math.min(59, Number(minute) || 0));
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    time12: `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`,
    time24: `${String(h24).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
  };
}

function getMetricValue(entry, metric) {
  if (!entry) return 0;
  if (metric === "gross_sales") return Number(entry.gross_sales || 0);
  if (metric === "invoice_count") {
    return Number(entry.bill_count ?? entry.invoice_count ?? 0);
  }
  return Math.max(0, Number(entry.net_sales ?? 0));
}

function applyCumulative(points, metric) {
  let running = 0;
  return points.map((p) => {
    running += Number(p.value || 0);
    return {
      ...p,
      value: metric === "invoice_count" ? running : Math.round((running + Number.EPSILON) * 100) / 100,
    };
  });
}

function buildOneHourSeries({ events = [], targetDate, metric }) {
  const parsedDateLabel = targetDate ? formatShortReportDate(targetDate) : "Selected Day";
  // Pick the active billing hour from intraday events (prefer latest sale, else peak activity hour, else 10 AM..current hour)
  let anchorEndMin;
  if (events.length > 0) {
    const latest = events[events.length - 1];
    const mins = (Number(latest.hour) || 0) * 60 + (Number(latest.minute) || 0);
    // Snap window end to cleanly frame the burst (multiples of 5 minutes)
    const snapped = Math.ceil((mins + 5) / 5) * 5;
    anchorEndMin = Math.min(23 * 60 + 55, Math.max(55, snapped));
  } else {
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    anchorEndMin = Math.max(55, Math.floor(nowMins / 5) * 5);
  }

  const slotStartMin = anchorEndMin - 55;
  const buckets = new Map();
  for (let m = slotStartMin; m <= anchorEndMin; m += 5) {
    buckets.set(m, { gross_sales: 0, net_sales: 0, returns_amount: 0, bill_count: 0 });
  }

  for (const ev of events) {
    const totalMin = (Number(ev.hour) || 0) * 60 + (Number(ev.minute) || 0);
    const slot = Math.floor(totalMin / 5) * 5;
    const hit = buckets.get(slot);
    if (!hit) continue;
    hit.gross_sales += Number(ev.gross_sales || 0);
    hit.net_sales += Number(ev.net_sales || 0);
    hit.returns_amount += Number(ev.returns_amount || 0);
    if (ev.event_type !== "return") hit.bill_count += 1;
  }

  const points = [...buckets.entries()].map(([slotMin, stats]) => {
    const h = Math.floor(slotMin / 60);
    const m = slotMin % 60;
    const { time12, time24 } = formatTimeDual(h, m);
    return {
      key: `${targetDate || "day"}-${slotMin}`,
      shortLabel: time12,
      fullLabel: `${parsedDateLabel} • ${time12} (${time24})`,
      value: getMetricValue(stats, metric),
      bills: stats.bill_count,
      grossSales: stats.gross_sales,
      returnsAmount: stats.returns_amount,
      hasRecord: stats.bill_count > 0 || stats.returns_amount > 0,
    };
  });

  const startDual = formatTimeDual(Math.floor(slotStartMin / 60), slotStartMin % 60);
  const endDual = formatTimeDual(Math.floor(anchorEndMin / 60), anchorEndMin % 60);

  return {
    points,
    tickIndices: [0, 2, 4, 6, 8, 10, 11].filter((i) => i < points.length),
    caption: `${parsedDateLabel} • Intraday window (${startDual.time12} – ${endDual.time12})`,
  };
}

function buildOneDayHourlySeries({ hourlySeries = [], targetDate, metric }) {
  const byHour = new Map();
  for (const h of hourlySeries) {
    byHour.set(Number(h.hour), h);
  }
  const dateLabel = targetDate ? formatShortReportDate(targetDate) : "Active Day";

  const points = Array.from({ length: 24 }, (_, hour) => {
    const hit = byHour.get(hour) || {
      hour,
      bill_count: 0,
      gross_sales: 0,
      returns_amount: 0,
      net_sales: 0,
    };
    const label12 = formatHour12(hour);
    const next12 = formatHour12((hour + 1) % 24);
    const time24 = `${String(hour).padStart(2, "0")}:00`;
    return {
      key: `${targetDate || "day"}-h-${hour}`,
      shortLabel: label12,
      fullLabel: `${dateLabel} • ${label12}–${next12} (${time24})`,
      value: getMetricValue(hit, metric),
      bills: Number(hit.bill_count || 0),
      grossSales: Number(hit.gross_sales || 0),
      returnsAmount: Number(hit.returns_amount || 0),
      hasRecord: Number(hit.bill_count || 0) > 0 || Number(hit.returns_amount || 0) > 0,
    };
  });

  return {
    points,
    // Fixed 3-hour reference grid matching 12:00 AM, 03:00 AM, ..., 09:00 PM
    tickIndices: [0, 3, 6, 9, 12, 15, 18, 21],
    caption: `${dateLabel} • Hourly counter breakdown (12:00 AM – 11:59 PM IST)`,
  };
}

function buildCalendarDailySeries({ dailySeries = [], metric, spanDays, anchorDate, fromDate }) {
  const map = new Map();
  for (const r of dailySeries) {
    const iso = parseIsoDateOnly(r?.date);
    if (!iso) continue;
    map.set(iso, r);
  }

  const keys = [...map.keys()].sort();
  const todayIso = toLocalIsoDate(new Date());
  const latestDataIso = keys[keys.length - 1] || "";

  let endIso = anchorDate || todayIso;
  if (!anchorDate && latestDataIso) {
    if (latestDataIso > todayIso || diffIsoDays(latestDataIso, todayIso) > 25) {
      endIso = latestDataIso;
    }
  }

  let startIso;
  if (spanDays === "all") {
    const earliest = fromDate || keys[0] || shiftIsoDays(endIso, -13);
    const naturalSpan = diffIsoDays(earliest, endIso);
    startIso = naturalSpan < 13 && !fromDate ? shiftIsoDays(endIso, -13) : earliest;
  } else {
    startIso = shiftIsoDays(endIso, -(spanDays - 1));
  }

  let totalDays = Math.max(1, diffIsoDays(startIso, endIso) + 1);
  if (totalDays > 120) {
    startIso = shiftIsoDays(endIso, -119);
    totalDays = 120;
  }

  const multiYear = startIso.slice(0, 4) !== endIso.slice(0, 4);
  const points = [];
  for (let i = 0; i < totalDays; i += 1) {
    const iso = shiftIsoDays(startIso, i);
    const [, m, d] = iso.split("-").map(Number);
    const shortLabel = multiYear
      ? `${String(d).padStart(2, "0")} ${MONTH_SHORT[m - 1]} '${iso.slice(2, 4)}`
      : `${String(d).padStart(2, "0")} ${MONTH_SHORT[m - 1]}`;
    const hit = map.get(iso);
    points.push({
      key: iso,
      shortLabel,
      fullLabel: formatShortReportDate(iso),
      value: hit ? getMetricValue(hit, metric) : 0,
      bills: hit ? Number(hit.invoice_count || 0) : 0,
      grossSales: hit ? Number(hit.gross_sales || 0) : 0,
      returnsAmount: hit ? Number(hit.returns_amount || 0) : 0,
      hasRecord: Boolean(hit),
    });
  }

  const count = points.length;
  const maxTicks = count <= 8 ? count : 7;
  const tickIndices =
    count <= maxTicks
      ? points.map((_, idx) => idx)
      : [...new Set([0, ...Array.from({ length: maxTicks - 2 }, (_, k) => Math.round(((k + 1) / (maxTicks - 1)) * (count - 1))), count - 1])].sort(
          (a, b) => a - b
        );

  return {
    points,
    tickIndices,
    caption:
      points.length > 1
        ? `${points[0].fullLabel} – ${points[points.length - 1].fullLabel}`
        : points[0]?.fullLabel || "",
  };
}

function buildYearMonthlySeries({ monthlySeries = [], targetYear, metric }) {
  const byMonth = new Map();
  let yr = Number(targetYear) || new Date().getFullYear();

  for (const r of monthlySeries) {
    if (r?.year && !targetYear) yr = Number(r.year);
    const mo = Number(r?.month_number);
    if (mo >= 1 && mo <= 12) byMonth.set(mo, r);
  }

  const points = Array.from({ length: 12 }, (_, idx) => {
    const mo = idx + 1;
    const hit = byMonth.get(mo);
    const mon = MONTH_SHORT[idx];
    return {
      key: `${yr}-${String(mo).padStart(2, "0")}`,
      shortLabel: mon,
      fullLabel: `${mon} ${yr}`,
      value: hit ? getMetricValue(hit, metric) : 0,
      bills: hit ? Number(hit.invoice_count || 0) : 0,
      grossSales: hit ? Number(hit.gross_sales || 0) : 0,
      returnsAmount: hit ? Number(hit.returns_amount || 0) : 0,
      hasRecord: Boolean(hit),
    };
  });

  return {
    points,
    tickIndices: points.map((_, i) => i),
    caption: `Jan ${yr} – Dec ${yr} • Full-year monthly breakdown`,
  };
}

/**
 * Builds time-based chart series matching 1H, 1D, 1W, 1M, 1Y, and All timeframes.
 */
export function buildDailySalesTimeSeries({
  timeframe = "1D",
  metric = "net_sales",
  cumulative = false,
  hourlySeries = [],
  intradayEvents = [],
  dailySeries = [],
  monthlySeries = [],
  targetDate,
  targetYear,
  fromDate,
  toDate,
}) {
  let result;
  if (timeframe === "1H") {
    result = buildOneHourSeries({ events: intradayEvents, targetDate, metric });
  } else if (timeframe === "1D") {
    result = buildOneDayHourlySeries({ hourlySeries, targetDate, metric });
  } else if (timeframe === "1W") {
    result = buildCalendarDailySeries({
      dailySeries,
      metric,
      spanDays: 7,
      anchorDate: toDate || targetDate,
      fromDate,
    });
  } else if (timeframe === "1M") {
    result = buildCalendarDailySeries({
      dailySeries,
      metric,
      spanDays: 30,
      anchorDate: toDate || targetDate,
      fromDate,
    });
  } else if (timeframe === "1Y") {
    result = buildYearMonthlySeries({ monthlySeries, targetYear, metric });
  } else {
    result = buildCalendarDailySeries({
      dailySeries,
      metric,
      spanDays: "all",
      anchorDate: toDate || targetDate,
      fromDate,
    });
  }

  return {
    ...result,
    points: cumulative ? applyCumulative(result.points, metric) : result.points,
  };
}
