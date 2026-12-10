/**
 * Timezone-safe ISO YYYY-MM-DD calendar utilities
 */

export const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const MONTH_SHORT = [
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

export const parseIsoDate = (iso) => {
  if (!iso || typeof iso !== "string") return null;
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  if (
    Number.isNaN(d.getTime()) ||
    d.getFullYear() !== year ||
    d.getMonth() !== month ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
};

export const toIsoDate = (date) => {
  if (!date || !(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const todayIso = () => toIsoDate(new Date());

export const addDaysIso = (baseIso, days) => {
  const base = parseIsoDate(baseIso) || new Date();
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return toIsoDate(d);
};

export const formatDisplayDate = (iso, fallback = "") => {
  const d = parseIsoDate(iso);
  if (!d) return fallback;
  return `${String(d.getDate()).padStart(2, "0")} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
};

export const formatSlashDate = (iso, fallback = "") => {
  const d = parseIsoDate(iso);
  if (!d) return fallback;
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}/${d.getFullYear()}`;
};

export const addMonths = (year, month, delta) => {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
};

export const buildMonthMatrix = (year, month) => {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < startOffset; i++) {
    const d = new Date(year, month, 1 - (startOffset - i));
    cells.push({
      iso: toIsoDate(d),
      day: d.getDate(),
      inMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    cells.push({
      iso: toIsoDate(d),
      day,
      inMonth: true,
    });
  }

  const remainder = cells.length % 7 === 0 ? 0 : 7 - (cells.length % 7);
  for (let i = 1; i <= remainder; i++) {
    const d = new Date(year, month + 1, i);
    cells.push({
      iso: toIsoDate(d),
      day: d.getDate(),
      inMonth: false,
    });
  }

  // Pad to 6 rows (42 cells) so dual calendars always align evenly
  while (cells.length < 42) {
    const nextOffset = cells.length - startOffset - daysInMonth + 1;
    const d = new Date(year, month + 1, nextOffset);
    cells.push({
      iso: toIsoDate(d),
      day: d.getDate(),
      inMonth: false,
    });
  }

  return cells;
};

export const getQuickRangePresets = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const today = toIsoDate(now);
  const yesterday = toIsoDate(new Date(y, m, now.getDate() - 1));
  const last7Start = toIsoDate(new Date(y, m, now.getDate() - 6));
  const last30Start = toIsoDate(new Date(y, m, now.getDate() - 29));
  const thisMonthStart = toIsoDate(new Date(y, m, 1));
  const thisMonthEnd = toIsoDate(new Date(y, m + 1, 0));
  const lastMonthStart = toIsoDate(new Date(y, m - 1, 1));
  const lastMonthEnd = toIsoDate(new Date(y, m, 0));
  const fyStartYear = m >= 3 ? y : y - 1;
  const fyStart = toIsoDate(new Date(fyStartYear, 3, 1));
  const fyEnd = toIsoDate(new Date(fyStartYear + 1, 2, 31));

  return [
    { id: "today", label: "Today", fromDate: today, toDate: today },
    { id: "yesterday", label: "Yesterday", fromDate: yesterday, toDate: yesterday },
    { id: "last7", label: "Last 7 Days", fromDate: last7Start, toDate: today },
    { id: "last30", label: "Last 30 Days", fromDate: last30Start, toDate: today },
    { id: "thisMonth", label: "This Month", fromDate: thisMonthStart, toDate: thisMonthEnd },
    { id: "lastMonth", label: "Last Month", fromDate: lastMonthStart, toDate: lastMonthEnd },
    { id: "fy", label: `FY ${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`, fromDate: fyStart, toDate: fyEnd },
  ];
};
