import environment from "../../../config/environment.js";

/**
 * Supplier Management Constants & Helpers
 * Mirrors backend enums, validation regexes, and AP (Credit - Debit) accounting conventions.
 */

export const SUPPLIER_TYPES = Object.freeze({
  INDIVIDUAL: "individual",
  BUSINESS: "business",
});

export const SUPPLIER_STATUSES = Object.freeze({
  ACTIVE: "active",
  INACTIVE: "inactive",
  BLOCKED: "blocked",
});

export const SUPPLIER_GST_TYPES = Object.freeze({
  REGULAR: "regular",
  COMPOSITION: "composition",
  UNREGISTERED: "unregistered",
  CONSUMER: "consumer",
  OTHER: "other",
});

export const SUPPLIER_ADDRESS_TYPES = Object.freeze({
  OFFICE: "office",
  BILLING: "billing",
  WAREHOUSE: "warehouse",
  BOTH: "both",
});

export const SUPPLIER_BANK_ACCOUNT_TYPES = Object.freeze({
  CURRENT: "current",
  SAVINGS: "savings",
  OTHER: "other",
});

export const SUPPLIER_DOCUMENT_TYPES = Object.freeze({
  GST: "gst",
  PAN: "pan",
  AGREEMENT: "agreement",
  LICENSE: "license",
  OTHER: "other",
});

export const SUPPLIER_TRANSACTION_TYPES = Object.freeze({
  OPENING_BALANCE: "opening_balance",
  PURCHASE: "purchase",
  PAYMENT: "payment",
  PURCHASE_RETURN: "purchase_return",
  ADJUSTMENT: "adjustment",
  DEBIT_NOTE: "debit_note",
  CREDIT_NOTE: "credit_note",
});

export const OPENING_BALANCE_TYPES = Object.freeze({
  PAYABLE: "payable",
  ADVANCE: "advance",
});

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export const SUPPLIER_TYPE_LABELS = {
  individual: "Weaver / Artisan",
  business: "Mill / Wholesale B2B",
};

export const SUPPLIER_GST_LABELS = {
  regular: "Regular GST",
  composition: "Composition Scheme",
  unregistered: "Unregistered",
  consumer: "Consumer",
  other: "Other",
};

export const SUPPLIER_ADDRESS_LABELS = {
  office: "Head Office",
  billing: "Billing Office",
  warehouse: "Warehouse / Godown",
  both: "Office & Warehouse",
};

export const SUPPLIER_BANK_TYPE_LABELS = {
  current: "Current A/c",
  savings: "Savings A/c",
  other: "Other A/c",
};

export const SUPPLIER_DOCUMENT_LABELS = {
  gst: "GST Certificate",
  pan: "PAN Card",
  agreement: "Supply Agreement",
  license: "Trade / MSME License",
  other: "Other Document",
};

export const SUPPLIER_STATUS_META = {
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

export const SUPPLIER_TX_META = {
  opening_balance: {
    label: "Opening Balance",
    badge: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20",
    defaultSide: "credit",
  },
  purchase: {
    label: "Purchase Bill",
    badge: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20",
    defaultSide: "credit",
  },
  payment: {
    label: "Supplier Payment",
    badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20",
    defaultSide: "debit",
  },
  purchase_return: {
    label: "Purchase Return",
    badge: "bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/20",
    defaultSide: "debit",
  },
  debit_note: {
    label: "Debit Note",
    badge: "bg-teal-500/10 text-teal-600 dark:text-teal-300 border-teal-500/20",
    defaultSide: "debit",
  },
  credit_note: {
    label: "Credit Note",
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20",
    defaultSide: "credit",
  },
  adjustment: {
    label: "Adjustment",
    badge: "bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/20",
    defaultSide: "debit",
  },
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

export const getSupplierInitials = (name = "") => {
  const clean = String(name || "").trim();
  if (!clean) return "SU";
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const AVATAR_PALETTES = [
  {
    bg: "bg-indigo-100 dark:bg-indigo-950/60",
    text: "text-indigo-700 dark:text-indigo-300",
    border: "border-indigo-200 dark:border-indigo-800/40",
  },
  {
    bg: "bg-rose-100 dark:bg-rose-950/60",
    text: "text-rose-700 dark:text-rose-300",
    border: "border-rose-200 dark:border-rose-800/40",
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
    bg: "bg-fuchsia-100 dark:bg-fuchsia-950/60",
    text: "text-fuchsia-700 dark:text-fuchsia-300",
    border: "border-fuchsia-200 dark:border-fuchsia-800/40",
  },
];

export const getSupplierPalette = (seed = "") => {
  const str = String(seed || "SUPPLIER");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
};

export const SUPPLIER_CODE_BADGE_CLASS =
  "bg-gradient-to-r from-primary/12 via-violet-500/12 to-indigo-500/12 text-primary border border-primary/25 shadow-2xs dark:from-primary/20 dark:via-violet-950/50 dark:to-indigo-950/50 dark:text-violet-200 dark:border-violet-700/50";

const SUPPLIER_GROUP_PRESETS = {
  manufacturer: {
    variant: "manufacturer",
    badge:
      "bg-gradient-to-r from-rose-100 via-orange-50 to-amber-100 text-rose-800 border-rose-300/85 shadow-2xs dark:from-rose-950/65 dark:via-orange-950/45 dark:to-amber-950/60 dark:text-rose-200 dark:border-rose-700/60",
    iconBox:
      "bg-gradient-to-br from-rose-500 to-orange-500 text-white border-rose-400/50 shadow-xs shadow-rose-500/20",
    iconColor: "text-rose-600 dark:text-rose-300",
  },
  wholesale: {
    variant: "wholesale",
    badge:
      "bg-gradient-to-r from-indigo-100 via-violet-50 to-purple-100 text-indigo-800 border-indigo-300/85 shadow-2xs dark:from-indigo-950/65 dark:via-violet-950/45 dark:to-purple-950/60 dark:text-indigo-200 dark:border-indigo-700/60",
    iconBox:
      "bg-gradient-to-br from-indigo-500 to-violet-600 text-white border-indigo-400/50 shadow-xs shadow-indigo-500/20",
    iconColor: "text-indigo-600 dark:text-indigo-300",
  },
  distributor: {
    variant: "distributor",
    badge:
      "bg-gradient-to-r from-emerald-100 via-teal-50 to-cyan-100 text-emerald-800 border-emerald-300/85 shadow-2xs dark:from-emerald-950/65 dark:via-teal-950/45 dark:to-cyan-950/60 dark:text-emerald-200 dark:border-emerald-700/60",
    iconBox:
      "bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-emerald-400/50 shadow-xs shadow-emerald-500/20",
    iconColor: "text-emerald-600 dark:text-emerald-300",
  },
  weaver: {
    variant: "weaver",
    badge:
      "bg-gradient-to-r from-fuchsia-100 via-pink-50 to-rose-100 text-fuchsia-800 border-fuchsia-300/85 shadow-2xs dark:from-fuchsia-950/65 dark:via-pink-950/45 dark:to-rose-950/60 dark:text-fuchsia-200 dark:border-fuchsia-700/60",
    iconBox:
      "bg-gradient-to-br from-fuchsia-500 to-pink-600 text-white border-fuchsia-400/50 shadow-xs shadow-fuchsia-500/20",
    iconColor: "text-fuchsia-600 dark:text-fuchsia-300",
  },
  preferred: {
    variant: "preferred",
    badge:
      "bg-gradient-to-r from-amber-100 via-yellow-50 to-orange-100 text-amber-800 border-amber-300/90 shadow-2xs dark:from-amber-950/65 dark:via-yellow-950/45 dark:to-orange-950/60 dark:text-amber-200 dark:border-amber-700/60",
    iconBox:
      "bg-gradient-to-br from-amber-400 to-orange-500 text-white border-amber-300/60 shadow-xs shadow-amber-500/20",
    iconColor: "text-amber-600 dark:text-amber-300",
  },
  retail: {
    variant: "retail",
    badge:
      "bg-gradient-to-r from-sky-100 via-cyan-50 to-teal-100 text-sky-800 border-sky-300/85 shadow-2xs dark:from-sky-950/65 dark:via-cyan-950/45 dark:to-teal-950/60 dark:text-sky-200 dark:border-sky-700/60",
    iconBox:
      "bg-gradient-to-br from-sky-500 to-cyan-600 text-white border-sky-400/50 shadow-xs shadow-sky-500/20",
    iconColor: "text-sky-600 dark:text-sky-300",
  },
};

const GROUP_FALLBACK_KEYS = [
  "wholesale",
  "manufacturer",
  "distributor",
  "preferred",
  "weaver",
  "retail",
];

export const DEFAULT_SUPPLIER_GROUPS_SEED = Object.freeze([
  {
    seq: 1,
    group_code: "TEXTILE",
    group_name: "Textile Wholesalers",
    description: "Bulk wholesale textile, saree, and dress material suppliers",
    default_credit_limit: 100000,
    default_credit_days: 30,
    is_active: true,
  },
  {
    seq: 2,
    group_code: "GARMENT",
    group_name: "Garment Manufacturers",
    description: "Readymade garment manufacturers, stitching units, and textile mills",
    default_credit_limit: 200000,
    default_credit_days: 45,
    is_active: true,
  },
  {
    seq: 3,
    group_code: "FABRIC",
    group_name: "Fabric Suppliers",
    description: "Unstitched fabric rolls, thaan cloth, and silk weaving suppliers",
    default_credit_limit: 150000,
    default_credit_days: 30,
    is_active: true,
  },
  {
    seq: 4,
    group_code: "ACCESSORY",
    group_name: "Accessories Suppliers",
    description: "Packaging, trims, laces, buttons, and fashion accessory vendors",
    default_credit_limit: 50000,
    default_credit_days: 15,
    is_active: true,
  },
]);

export const getSupplierGroupTheme = (groupName = "", groupCode = "") => {
  const token = `${groupName || ""} ${groupCode || ""}`.toLowerCase();
  if (/garment|manufact|mill|factory|unit|apparel/.test(token)) {
    return SUPPLIER_GROUP_PRESETS.manufacturer;
  }
  if (/wholesale|textile|b2b|bulk|trader|merchant/.test(token)) {
    return SUPPLIER_GROUP_PRESETS.wholesale;
  }
  if (/fabric|weaver|handloom|artisan|silk|saree|cloth|loom|jari/.test(token)) {
    return SUPPLIER_GROUP_PRESETS.weaver;
  }
  if (/accessor|trim|lace|distrib|dealer|agent|brand|channel|supply/.test(token)) {
    return SUPPLIER_GROUP_PRESETS.distributor;
  }
  if (/vip|gold|prefer|prior|elite|prime/.test(token)) {
    return SUPPLIER_GROUP_PRESETS.preferred;
  }
  const seed = token.trim() || "SUPPLIER_GROUP";
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return SUPPLIER_GROUP_PRESETS[GROUP_FALLBACK_KEYS[Math.abs(hash) % GROUP_FALLBACK_KEYS.length]];
};

export const getDocumentExpiryMeta = (expiryDate, isExpiredFlag = false) => {
  if (!expiryDate) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (isExpiredFlag || expiryDate < today) {
    return {
      status: "expired",
      label: "Expired",
      badge: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
    };
  }
  const diffDays = Math.ceil((new Date(expiryDate) - new Date(today)) / (1000 * 60 * 60 * 24));
  if (diffDays <= 30) {
    return {
      status: "expiring",
      label: `Expiring in ${diffDays}d`,
      badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
    };
  }
  return {
    status: "valid",
    label: `Valid till ${formatDate(expiryDate)}`,
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  };
};

export const extractSupplierError = (err, fallback = "Operation failed. Please try again.") => {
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
  const apiBase = String(environment.apiUrl || "");
  const serverOrigin = apiBase.replace(/\/api\/?$/i, "");
  return serverOrigin && serverOrigin.startsWith("http")
    ? `${serverOrigin}${normalized}`
    : normalized;
};

export const deriveSupplierDisplayName = ({
  supplier_name = "",
  display_name = "",
} = {}) => {
  if (display_name && String(display_name).trim()) return String(display_name).trim();
  if (supplier_name && String(supplier_name).trim()) return String(supplier_name).trim();
  return "";
};

