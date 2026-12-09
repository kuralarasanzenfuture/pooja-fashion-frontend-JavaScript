import environment from "../../../config/environment.js";

/**
 * Customer Management Constants & Helpers
 * Mirrors backend enums, validation regexes, and Pooja Fashion UI badges/formatters.
 */

export const CUSTOMER_TYPES = Object.freeze({
  INDIVIDUAL: "individual",
  BUSINESS: "business",
});

export const CUSTOMER_STATUSES = Object.freeze({
  ACTIVE: "active",
  INACTIVE: "inactive",
  BLOCKED: "blocked",
});

export const GST_REGISTRATION_TYPES = Object.freeze({
  UNREGISTERED: "unregistered",
  REGULAR: "regular",
  COMPOSITION: "composition",
  CONSUMER: "consumer",
  SEZ: "sez",
  OTHER: "other",
});

export const CUSTOMER_ADDRESS_TYPES = Object.freeze({
  BILLING: "billing",
  SHIPPING: "shipping",
  BOTH: "both",
});

export const CUSTOMER_DOCUMENT_TYPES = Object.freeze({
  GST_CERTIFICATE: "GST_CERTIFICATE",
  PAN: "PAN",
  AADHAAR: "AADHAAR",
  TRADE_LICENSE: "TRADE_LICENSE",
  AGREEMENT: "AGREEMENT",
  OTHER: "OTHER",
});

export const CUSTOMER_TRANSACTION_TYPES = Object.freeze({
  OPENING_BALANCE: "opening_balance",
  SALE: "sale",
  SALE_PAYMENT: "sale_payment",
  RECEIPT: "receipt",
  SALES_RETURN: "sales_return",
  CREDIT_NOTE: "credit_note",
  DEBIT_NOTE: "debit_note",
  ADJUSTMENT: "adjustment",
});

export const RECEIPT_PAYMENT_METHODS = Object.freeze({
  CASH: "cash",
  UPI: "upi",
  CARD: "card",
  BANK_TRANSFER: "bank_transfer",
  CHEQUE: "cheque",
  NEFT: "neft",
  RTGS: "rtgs",
  IMPS: "imps",
  WALLET: "wallet",
  OTHER: "other",
});

export const RECEIPT_STATUSES = Object.freeze({
  DRAFT: "draft",
  POSTED: "posted",
  CANCELLED: "cancelled",
  REVERSED: "reversed",
});

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export const CUSTOMER_TYPE_LABELS = {
  individual: "Individual / Retail",
  business: "Business / Wholesale",
};

export const GST_TYPE_LABELS = {
  unregistered: "Unregistered",
  regular: "Regular GST",
  composition: "Composition Scheme",
  consumer: "Consumer",
  sez: "SEZ Unit / Developer",
  other: "Other",
};

export const CUSTOMER_STATUS_META = {
  active: {
    label: "Active",
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  inactive: {
    label: "Inactive",
    dot: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  blocked: {
    label: "Blocked",
    dot: "bg-rose-500",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  },
};

export const TRANSACTION_TYPE_META = {
  opening_balance: {
    label: "Opening Balance",
    badge: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20",
    defaultSide: "debit",
  },
  sale: {
    label: "Sales Invoice",
    badge: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20",
    defaultSide: "debit",
  },
  sale_payment: {
    label: "Sale Payment",
    badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20",
    defaultSide: "credit",
  },
  receipt: {
    label: "Payment Receipt",
    badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20",
    defaultSide: "credit",
  },
  sales_return: {
    label: "Sales Return",
    badge: "bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/20",
    defaultSide: "credit",
  },
  credit_note: {
    label: "Credit Note",
    badge: "bg-teal-500/10 text-teal-600 dark:text-teal-300 border-teal-500/20",
    defaultSide: "credit",
  },
  debit_note: {
    label: "Debit Note",
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20",
    defaultSide: "debit",
  },
  adjustment: {
    label: "Adjustment",
    badge: "bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/20",
    defaultSide: "debit",
  },
};

export const PAYMENT_METHOD_LABELS = {
  cash: "Cash",
  upi: "UPI",
  card: "Card (POS / Debit / Credit)",
  bank_transfer: "Bank Transfer",
  cheque: "Cheque",
  neft: "NEFT",
  rtgs: "RTGS",
  imps: "IMPS",
  wallet: "Wallet",
  other: "Other",
};

export const RECEIPT_STATUS_META = {
  draft: {
    label: "Draft",
    dot: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  posted: {
    label: "Posted",
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  cancelled: {
    label: "Cancelled",
    dot: "bg-rose-500",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  },
  reversed: {
    label: "Reversed",
    dot: "bg-slate-500",
    badge:
      "bg-slate-100 text-slate-700 border-slate-300/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700",
  },
};

export const DOCUMENT_TYPE_LABELS = {
  GST_CERTIFICATE: "GST Certificate",
  PAN: "PAN Card",
  AADHAAR: "Aadhaar Card",
  TRADE_LICENSE: "Trade License",
  AGREEMENT: "Business Agreement",
  OTHER: "Other Document",
};

export const INDIAN_STATES = [
  { name: "Tamil Nadu", code: "33" },
  { name: "Kerala", code: "32" },
  { name: "Karnataka", code: "29" },
  { name: "Andhra Pradesh", code: "37" },
  { name: "Telangana", code: "36" },
  { name: "Maharashtra", code: "27" },
  { name: "Gujarat", code: "24" },
  { name: "Delhi", code: "07" },
  { name: "Rajasthan", code: "08" },
  { name: "Uttar Pradesh", code: "09" },
  { name: "West Bengal", code: "19" },
  { name: "Puducherry", code: "34" },
  { name: "Madhya Pradesh", code: "23" },
  { name: "Punjab", code: "03" },
  { name: "Haryana", code: "06" },
  { name: "Bihar", code: "10" },
  { name: "Odisha", code: "21" },
  { name: "Goa", code: "30" },
];

/**
 * Extract array payload from Axios response or backend wrapper
 */
export const extractList = (resp, keys = []) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  for (const k of keys) {
    if (Array.isArray(resp?.[k])) return resp[k];
    if (Array.isArray(resp?.data?.[k])) return resp.data[k];
  }
  if (Array.isArray(resp?.data?.items)) return resp.data.items;
  return [];
};

/**
 * Format INR currency
 */
export const formatCurrency = (amount, showFraction = true) => {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showFraction ? 2 : 0,
    maximumFractionDigits: showFraction ? 2 : 0,
  }).format(Number(amount));
};

export const formatCompactCurrency = (amount) => {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return "₹0";
  if (Math.abs(num) >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  return formatCurrency(num);
};

export const formatDate = (val, fallback = "—") => {
  if (!val) return fallback;
  try {
    return new Date(val).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return fallback;
  }
};

export const formatDateTime = (val, fallback = "—") => {
  if (!val) return fallback;
  try {
    return new Date(val).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return fallback;
  }
};

export const formatFileSize = (bytes) => {
  const num = Number(bytes);
  if (!num || isNaN(num)) return "—";
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
};

export const getCustomerInitials = (name = "") => {
  const clean = String(name || "").trim();
  if (!clean) return "CU";
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const PALETTES = [
  {
    bg: "bg-purple-100 dark:bg-purple-950/60",
    text: "text-purple-700 dark:text-purple-300",
    border: "border-purple-200 dark:border-purple-800/40",
  },
  {
    bg: "bg-indigo-100 dark:bg-indigo-950/60",
    text: "text-indigo-700 dark:text-indigo-300",
    border: "border-indigo-200 dark:border-indigo-800/40",
  },
  {
    bg: "bg-emerald-100 dark:bg-emerald-950/60",
    text: "text-emerald-700 dark:text-emerald-300",
    border: "border-emerald-200 dark:border-emerald-800/40",
  },
  {
    bg: "bg-amber-100 dark:bg-amber-950/60",
    text: "text-amber-800 dark:text-amber-300",
    border: "border-amber-200 dark:border-amber-800/40",
  },
  {
    bg: "bg-sky-100 dark:bg-sky-950/60",
    text: "text-sky-700 dark:text-sky-300",
    border: "border-sky-200 dark:border-sky-800/40",
  },
  {
    bg: "bg-rose-100 dark:bg-rose-950/60",
    text: "text-rose-700 dark:text-rose-300",
    border: "border-rose-200 dark:border-rose-800/40",
  },
];

export const getCustomerPalette = (seed = "") => {
  const str = String(seed || "CUSTOMER");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
};

export const CUSTOMER_CODE_BADGE_CLASS =
  "bg-gradient-to-r from-primary/12 via-violet-500/12 to-indigo-500/12 text-primary border border-primary/25 shadow-2xs dark:from-primary/20 dark:via-violet-950/50 dark:to-indigo-950/50 dark:text-violet-200 dark:border-violet-700/50";

const GROUP_THEME_PRESETS = {
  vip: {
    variant: "vip",
    badge:
      "bg-gradient-to-r from-amber-100 via-yellow-50 to-orange-100 text-amber-800 border-amber-300/90 shadow-2xs dark:from-amber-950/65 dark:via-yellow-950/45 dark:to-orange-950/60 dark:text-amber-200 dark:border-amber-700/60",
    iconBox:
      "bg-gradient-to-br from-amber-400 to-orange-500 text-white border-amber-300/60 shadow-xs shadow-amber-500/20",
    iconColor: "text-amber-600 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  wholesale: {
    variant: "wholesale",
    badge:
      "bg-gradient-to-r from-indigo-100 via-violet-50 to-purple-100 text-indigo-800 border-indigo-300/85 shadow-2xs dark:from-indigo-950/65 dark:via-violet-950/45 dark:to-purple-950/60 dark:text-indigo-200 dark:border-indigo-700/60",
    iconBox:
      "bg-gradient-to-br from-indigo-500 to-violet-600 text-white border-indigo-400/50 shadow-xs shadow-indigo-500/20",
    iconColor: "text-indigo-600 dark:text-indigo-300",
    dot: "bg-indigo-500",
  },
  retail: {
    variant: "retail",
    badge:
      "bg-gradient-to-r from-sky-100 via-cyan-50 to-teal-100 text-sky-800 border-sky-300/85 shadow-2xs dark:from-sky-950/65 dark:via-cyan-950/45 dark:to-teal-950/60 dark:text-sky-200 dark:border-sky-700/60",
    iconBox:
      "bg-gradient-to-br from-sky-500 to-cyan-600 text-white border-sky-400/50 shadow-xs shadow-sky-500/20",
    iconColor: "text-sky-600 dark:text-sky-300",
    dot: "bg-sky-500",
  },
  bridal: {
    variant: "bridal",
    badge:
      "bg-gradient-to-r from-fuchsia-100 via-pink-50 to-rose-100 text-fuchsia-800 border-fuchsia-300/85 shadow-2xs dark:from-fuchsia-950/65 dark:via-pink-950/45 dark:to-rose-950/60 dark:text-fuchsia-200 dark:border-fuchsia-700/60",
    iconBox:
      "bg-gradient-to-br from-fuchsia-500 to-rose-500 text-white border-fuchsia-400/50 shadow-xs shadow-fuchsia-500/20",
    iconColor: "text-fuchsia-600 dark:text-fuchsia-300",
    dot: "bg-fuchsia-500",
  },
  corporate: {
    variant: "corporate",
    badge:
      "bg-gradient-to-r from-emerald-100 via-teal-50 to-cyan-100 text-emerald-800 border-emerald-300/85 shadow-2xs dark:from-emerald-950/65 dark:via-teal-950/45 dark:to-cyan-950/60 dark:text-emerald-200 dark:border-emerald-700/60",
    iconBox:
      "bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-emerald-400/50 shadow-xs shadow-emerald-500/20",
    iconColor: "text-emerald-600 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
};

const GROUP_FALLBACK_KEYS = ["retail", "wholesale", "vip", "bridal", "corporate"];

/**
 * Returns jewel-toned gradient classes and tier metadata for customer group/tier badges.
 */
export const getCustomerGroupTheme = (groupName = "", groupCode = "") => {
  const token = `${groupName || ""} ${groupCode || ""}`.toLowerCase();
  if (/vip|gold|platinum|elite|loyal|priv|diamond|star/.test(token)) {
    return GROUP_THEME_PRESETS.vip;
  }
  if (/wholesale|b2b|bulk|dealer|distrib|reseller|boutique|trade/.test(token)) {
    return GROUP_THEME_PRESETS.wholesale;
  }
  if (/retail|walk|regular|general|consumer|shop/.test(token)) {
    return GROUP_THEME_PRESETS.retail;
  }
  if (/bridal|couture|luxury|wedding|designer|saree/.test(token)) {
    return GROUP_THEME_PRESETS.bridal;
  }
  if (/corp|export|gov|school|instit|credit/.test(token)) {
    return GROUP_THEME_PRESETS.corporate;
  }
  const seed = token.trim() || "CUSTOMER_GROUP";
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const key = GROUP_FALLBACK_KEYS[Math.abs(hash) % GROUP_FALLBACK_KEYS.length];
  return GROUP_THEME_PRESETS[key];
};

export const extractCustomerError = (err, fallback = "Operation failed. Please try again.") => {
  if (!err) return fallback;
  const data = err?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message || e.msg || JSON.stringify(e)).join(" • ");
  }
  return data?.message || data?.error || err?.message || fallback;
};

export const resolveDocumentUrl = (url) => {
  if (!url) return null;
  const str = String(url).trim();
  if (!str) return null;
  if (
    str.startsWith("http://") ||
    str.startsWith("https://") ||
    str.startsWith("blob:") ||
    str.startsWith("data:")
  ) {
    return str;
  }
  const normalized = str.startsWith("/") ? str : `/${str}`;
  // In Vite dev proxy `/uploads` proxies directly, or build explicit backend origin
  const apiBase = String(environment.apiUrl || "");
  const serverOrigin = apiBase.replace(/\/api\/?$/i, "");
  return serverOrigin && serverOrigin.startsWith("http")
    ? `${serverOrigin}${normalized}`
    : normalized;
};

export const deriveCustomerDisplayName = ({
  customer_type = "individual",
  first_name = "",
  last_name = "",
  business_name = "",
  display_name = "",
} = {}) => {
  if (display_name && String(display_name).trim()) return String(display_name).trim();
  if (String(customer_type).toLowerCase() === "business" && business_name && String(business_name).trim()) {
    return String(business_name).trim();
  }
  const full = [first_name, last_name]
    .map((s) => (s ? String(s).trim() : ""))
    .filter(Boolean)
    .join(" ");
  if (full) return full;
  if (business_name && String(business_name).trim()) return String(business_name).trim();
  return "";
};

