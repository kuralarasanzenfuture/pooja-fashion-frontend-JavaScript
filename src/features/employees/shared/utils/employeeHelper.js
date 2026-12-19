import environment from "../../../../config/environment.js";

/**
 * Employee Management Constants, Helpers, Presets & Theme Palettes
 * Mirrors backend modules/employeeManagement/* (departments, designations, employees,
 * branchAssignments, emergencyContacts, bankAccounts, documents, shifts, shiftAssignments,
 * salaryHistory).
 */

export const DEFAULT_DEPARTMENT_PRESETS = Object.freeze([
  {
    code: "SALES",
    name: "Sales",
    status: "Active",
    description: "Showroom floor sales associates and customer assistance",
  },
  {
    code: "BILLING",
    name: "Billing",
    status: "Active",
    description: "POS counters, checkout billing, refunds, and exchange settlement",
  },
  {
    code: "INVENTORY",
    name: "Inventory",
    status: "Active",
    description: "Godown stock receiving, GRN verification, barcode tagging, and cycle counts",
  },
  {
    code: "ACCOUNTS",
    name: "Accounts",
    status: "Active",
    description: "Supplier payables, customer receivables, GST compliance, and bookkeeping",
  },
  {
    code: "ADMIN",
    name: "Administration",
    status: "Active",
    description: "Store leadership, branch management, and HR oversight",
  },
]);

export const DEFAULT_DESIGNATION_PRESETS = Object.freeze([
  {
    code: "MANAGER",
    name: "Store Manager",
    departmentCode: "ADMIN",
    departmentName: "Administration",
    description: "Overall showroom operations, staff scheduling, and approvals",
  },
  {
    code: "CASHIER",
    name: "Cashier",
    departmentCode: "BILLING",
    departmentName: "Billing",
    description: "POS counter checkout, split payments, and session cash reconciliation",
  },
  {
    code: "SALES-EXEC",
    name: "Sales Executive",
    departmentCode: "SALES",
    departmentName: "Sales",
    description: "Floor sales consultant helping customers across apparel sections",
  },
  {
    code: "STORE-KEEPER",
    name: "Store Keeper",
    departmentCode: "INVENTORY",
    departmentName: "Inventory",
    description: "GRN inspection, stock transfers, cycle counts, and barcode tagging",
  },
  {
    code: "ACCOUNTANT",
    name: "Accountant",
    departmentCode: "ACCOUNTS",
    departmentName: "Accounts",
    description: "GST filings, supplier payments, customer receivables, and ledgers",
  },
  {
    code: "SUPERVISOR",
    name: "Sales Supervisor",
    departmentCode: "SALES",
    departmentName: "Sales",
    description: "Leads showroom floor sales team, exchanges, and discount approvals",
  },
]);

export const EMPLOYEE_GENDERS = ["male", "female", "other", "prefer_not_to_say"];

export const EMPLOYEE_GENDER_LABELS = {
  male: "Male",
  female: "Female",
  other: "Other",
  prefer_not_to_say: "Prefer not to say",
};

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const EMPLOYMENT_TYPES = [
  "permanent",
  "probation",
  "contract",
  "temporary",
  "part_time",
  "intern",
];

export const EMPLOYMENT_TYPE_META = {
  permanent: {
    label: "Permanent",
    badge:
      "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  },
  probation: {
    label: "Probation",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  contract: {
    label: "Contract",
    badge:
      "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  },
  temporary: {
    label: "Temporary",
    badge:
      "bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/40",
  },
  part_time: {
    label: "Part Time",
    badge:
      "bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/40",
  },
  intern: {
    label: "Intern",
    badge:
      "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200/80 dark:bg-fuchsia-950/40 dark:text-fuchsia-300 dark:border-fuchsia-800/40",
  },
};

export const EMPLOYMENT_STATUSES = [
  "active",
  "inactive",
  "resigned",
  "terminated",
  "retired",
];

export const EMPLOYMENT_STATUS_META = {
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
  resigned: {
    label: "Resigned",
    dot: "bg-slate-500",
    badge:
      "bg-slate-100 text-slate-700 border-slate-300/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700",
  },
  terminated: {
    label: "Terminated",
    dot: "bg-rose-500",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  },
  retired: {
    label: "Retired",
    dot: "bg-sky-500",
    badge:
      "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  },
};

export const ASSIGNMENT_STATUSES = ["active", "inactive"];

export const EMERGENCY_RELATIONSHIPS = [
  "father",
  "mother",
  "spouse",
  "son",
  "daughter",
  "brother",
  "sister",
  "friend",
  "relative",
  "other",
];

export const EMERGENCY_RELATIONSHIP_LABELS = {
  father: "Father",
  mother: "Mother",
  spouse: "Spouse",
  son: "Son",
  daughter: "Daughter",
  brother: "Brother",
  sister: "Sister",
  friend: "Friend",
  relative: "Relative",
  other: "Other",
};

export const EMPLOYEE_BANK_ACCOUNT_TYPES = ["salary", "savings", "current", "other"];

export const EMPLOYEE_BANK_TYPE_LABELS = {
  salary: "Salary Account",
  savings: "Savings Account",
  current: "Current Account",
  other: "Other Account",
};

export const EMPLOYEE_DOCUMENT_TYPES = [
  "aadhaar",
  "pan",
  "photo",
  "signature",
  "education_certificate",
  "experience_certificate",
  "address_proof",
  "offer_letter",
  "appointment_letter",
  "other",
];

export const EMPLOYEE_DOCUMENT_TYPE_LABELS = {
  aadhaar: "Aadhaar Card",
  pan: "PAN Card",
  photo: "Passport Size Photo",
  signature: "Employee Signature",
  education_certificate: "Education Certificate",
  experience_certificate: "Experience Certificate",
  address_proof: "Address Proof",
  offer_letter: "Offer Letter",
  appointment_letter: "Appointment Letter",
  other: "Other Document",
};

export const DOCUMENT_VERIFICATION_STATUSES = ["pending", "verified", "rejected"];

export const DOCUMENT_VERIFICATION_META = {
  pending: {
    label: "Pending Review",
    dot: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  verified: {
    label: "Verified",
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  rejected: {
    label: "Rejected",
    dot: "bg-rose-500",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  },
};

export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export const DEFAULT_SHIFT_PRESETS = Object.freeze([
  {
    code: "MORNING",
    name: "Morning Shift",
    startTime: "09:00",
    endTime: "17:00",
    breakMinutes: 30,
    graceMinutes: 10,
    status: "Active",
    description: "Morning retail showroom shift (09:00 - 17:00)",
  },
  {
    code: "EVENING",
    name: "Evening Shift",
    startTime: "13:00",
    endTime: "21:00",
    breakMinutes: 30,
    graceMinutes: 10,
    status: "Active",
    description: "Evening peak retail showroom shift (13:00 - 21:00)",
  },
  {
    code: "GENERAL",
    name: "General Shift",
    startTime: "09:30",
    endTime: "18:30",
    breakMinutes: 60,
    graceMinutes: 10,
    status: "Active",
    description: "Standard general office and store operations shift (09:30 - 18:30)",
  },
]);

export const SALARY_TYPES = ["monthly", "daily", "hourly", "annual"];

export const SALARY_TYPE_META = {
  monthly: {
    label: "Monthly",
    unit: "/month",
    badge:
      "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  },
  daily: {
    label: "Daily",
    unit: "/day",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  hourly: {
    label: "Hourly",
    unit: "/hr",
    badge:
      "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  },
  annual: {
    label: "Annual CTC",
    unit: "/year",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
};

export const EMPLOYEE_CODE_BADGE_CLASS =
  "bg-gradient-to-r from-primary/12 via-violet-500/12 to-indigo-500/12 text-primary border border-primary/25 shadow-2xs dark:from-primary/20 dark:via-violet-950/50 dark:to-indigo-950/50 dark:text-violet-200 dark:border-violet-700/50";

const THEME_PRESETS = {
  sales: {
    variant: "sales",
    badge:
      "bg-gradient-to-r from-fuchsia-100 via-pink-50 to-rose-100 text-fuchsia-800 border-fuchsia-300/85 shadow-2xs dark:from-fuchsia-950/65 dark:via-pink-950/45 dark:to-rose-950/60 dark:text-fuchsia-200 dark:border-fuchsia-700/60",
    iconBox:
      "bg-gradient-to-br from-fuchsia-500 to-rose-500 text-white border-fuchsia-400/50 shadow-xs shadow-fuchsia-500/20",
    dot: "bg-fuchsia-500",
  },
  billing: {
    variant: "billing",
    badge:
      "bg-gradient-to-r from-indigo-100 via-violet-50 to-purple-100 text-indigo-800 border-indigo-300/85 shadow-2xs dark:from-indigo-950/65 dark:via-violet-950/45 dark:to-purple-950/60 dark:text-indigo-200 dark:border-indigo-700/60",
    iconBox:
      "bg-gradient-to-br from-indigo-500 to-violet-600 text-white border-indigo-400/50 shadow-xs shadow-indigo-500/20",
    dot: "bg-indigo-500",
  },
  inventory: {
    variant: "inventory",
    badge:
      "bg-gradient-to-r from-sky-100 via-cyan-50 to-teal-100 text-sky-800 border-sky-300/85 shadow-2xs dark:from-sky-950/65 dark:via-cyan-950/45 dark:to-teal-950/60 dark:text-sky-200 dark:border-sky-700/60",
    iconBox:
      "bg-gradient-to-br from-sky-500 to-cyan-600 text-white border-sky-400/50 shadow-xs shadow-sky-500/20",
    dot: "bg-sky-500",
  },
  accounts: {
    variant: "accounts",
    badge:
      "bg-gradient-to-r from-emerald-100 via-teal-50 to-cyan-100 text-emerald-800 border-emerald-300/85 shadow-2xs dark:from-emerald-950/65 dark:via-teal-950/45 dark:to-cyan-950/60 dark:text-emerald-200 dark:border-emerald-700/60",
    iconBox:
      "bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-emerald-400/50 shadow-xs shadow-emerald-500/20",
    dot: "bg-emerald-500",
  },
  admin: {
    variant: "admin",
    badge:
      "bg-gradient-to-r from-amber-100 via-yellow-50 to-orange-100 text-amber-800 border-amber-300/90 shadow-2xs dark:from-amber-950/65 dark:via-yellow-950/45 dark:to-orange-950/60 dark:text-amber-200 dark:border-amber-700/60",
    iconBox:
      "bg-gradient-to-br from-amber-400 to-orange-500 text-white border-amber-300/60 shadow-xs shadow-amber-500/20",
    dot: "bg-amber-500",
  },
};

const FALLBACK_KEYS = ["sales", "billing", "inventory", "accounts", "admin"];

function hashThemeKey(seed = "") {
  const clean = String(seed || "EMPLOYEE_MASTER").trim() || "EMPLOYEE_MASTER";
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  return FALLBACK_KEYS[Math.abs(hash) % FALLBACK_KEYS.length];
}

export const getDepartmentTheme = (name = "", code = "") => {
  const token = `${name || ""} ${code || ""}`.toLowerCase();
  if (/sale|floor|retail|showroom|supervisor/.test(token)) return THEME_PRESETS.sales;
  if (/bill|pos|cashier|counter|checkout/.test(token)) return THEME_PRESETS.billing;
  if (/invent|stock|store|godown|warehouse|keeper/.test(token)) return THEME_PRESETS.inventory;
  if (/account|finance|gst|ledger|audit/.test(token)) return THEME_PRESETS.accounts;
  if (/admin|manage|hr|lead|director|exec/.test(token)) return THEME_PRESETS.admin;
  return THEME_PRESETS[hashThemeKey(token)];
};

export const getDesignationTheme = (name = "", code = "", deptName = "") => {
  const token = `${name || ""} ${code || ""} ${deptName || ""}`.toLowerCase();
  if (/manager|admin|head|director/.test(token)) return THEME_PRESETS.admin;
  if (/cashier|bill|pos/.test(token)) return THEME_PRESETS.billing;
  if (/store-keeper|keeper|invent|stock|warehouse/.test(token)) return THEME_PRESETS.inventory;
  if (/account|finance|gst/.test(token)) return THEME_PRESETS.accounts;
  if (/sale|supervisor|exec/.test(token)) return THEME_PRESETS.sales;
  return THEME_PRESETS[hashThemeKey(token)];
};

export const getShiftTheme = (name = "", code = "") => {
  const token = `${name || ""} ${code || ""}`.toLowerCase();
  if (/morning|early|am|opening/.test(token)) return THEME_PRESETS.admin;
  if (/evening|closing|night|late|pm/.test(token)) return THEME_PRESETS.billing;
  if (/general|day|standard|office/.test(token)) return THEME_PRESETS.inventory;
  if (/weekend|special|peak/.test(token)) return THEME_PRESETS.sales;
  return THEME_PRESETS[hashThemeKey(token)];
};

export const canUserSelectCompany = (user) => {
  if (!user || typeof user !== "object") return false;
  const role = String(user.roleCode || user.role || "").toUpperCase();
  if (role === "SUPERADMIN") return true;
  const hasComp = Boolean(user.companyId || user.company_id);
  return role === "ADMIN" && !hasComp;
};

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

export const extractEntity = (resp) => {
  if (!resp) return null;
  if (resp.data && typeof resp.data === "object" && !Array.isArray(resp.data)) {
    return resp.data;
  }
  return resp;
};

export const extractEmployeeError = (err, fallback = "Operation failed. Please try again.") => {
  if (!err) return fallback;
  const data = err?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message || e.msg || JSON.stringify(e)).join(" • ");
  }
  return data?.message || data?.error || err?.message || fallback;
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
  if (!num || Number.isNaN(num)) return "—";
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
};

export const sanitizeDigits = (value, maxLength = 20) =>
  String(value ?? "")
    .replace(/\D/g, "")
    .slice(0, maxLength);

export const formatIsoToSlashDate = (iso) => {
  if (!iso || typeof iso !== "string") return "";
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";
  return `${match[3]}/${match[2]}/${match[1]}`;
};

export const parseSlashDateToIso = (text, { noFuture = false, minYear = 1900 } = {}) => {
  if (!text || typeof text !== "string") return null;
  const match = text.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < minYear || month < 1 || month > 12 || day < 1 || day > 31) return null;

  const dt = new Date(year, month - 1, day);
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }

  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(
    day
  ).padStart(2, "0")}`;

  if (noFuture) {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;
    if (iso > todayIso) return null;
  }

  return iso;
};

export const autoFormatSlashDate = (rawValue = "") => {
  const trimmed = String(rawValue || "").trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }

  const endsWithSeparator = /[/-]$/.test(rawValue);
  const digits = rawValue.replace(/\D/g, "").slice(0, 8);
  if (!digits) return "";

  if (digits.length === 1) {
    return endsWithSeparator ? `0${digits}/` : digits;
  }
  if (digits.length === 2) {
    return endsWithSeparator ? `${digits}/` : digits;
  }
  if (digits.length === 3) {
    return endsWithSeparator
      ? `${digits.slice(0, 2)}/0${digits.slice(2)}/`
      : `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  if (digits.length === 4) {
    return endsWithSeparator
      ? `${digits.slice(0, 2)}/${digits.slice(2)}/`
      : `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
};

export const calculateAgeFromDob = (dob) => {
  if (!dob) return "";
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return "";
  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    years -= 1;
  }
  return years >= 0 ? `${years} years` : "";
};

export const getEmployeeInitials = (nameOrEmployee = "") => {
  const raw =
    typeof nameOrEmployee === "string"
      ? nameOrEmployee
      : nameOrEmployee?.full_name ||
        [nameOrEmployee?.first_name, nameOrEmployee?.last_name].filter(Boolean).join(" ") ||
        "";
  const clean = String(raw).trim();
  if (!clean) return "EM";
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

export const resolveEmployeeAssetUrl = (url) => {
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

export const formatAddressLines = (record = {}, prefix = "current_") => {
  const parts = [
    record[`${prefix}address_line1`],
    record[`${prefix}address_line2`],
    record[`${prefix}area`],
    record[`${prefix}city`],
    record[`${prefix}district`],
    record[`${prefix}state`],
    record[`${prefix}postal_code`],
    record[`${prefix}country`],
  ]
    .map((p) => (p ? String(p).trim() : ""))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "—";
};

export const sanitizeDecimal = (value, maxDecimals = 2, maxLength = 14) => {
  const raw = String(value ?? "").replace(/[^0-9.]/g, "");
  if (!raw) return "";
  const [whole, ...rest] = raw.split(".");
  if (rest.length === 0) return whole.slice(0, maxLength);
  const decimals = rest.join("").slice(0, maxDecimals);
  return `${whole.slice(0, maxLength)}.${decimals}`;
};

export const formatCurrencyINR = (value, fallback = "—") => {
  if (value === null || value === undefined || value === "") return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatTime12h = (timeStr, fallback = "—") => {
  if (!timeStr) return fallback;
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return String(timeStr);
  const h24 = Number(match[1]);
  const mins = match[2];
  if (!Number.isFinite(h24) || h24 < 0 || h24 > 23) return String(timeStr);
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${mins} ${period}`;
};

export const calculateShiftNetMinutes = (startTime, endTime, breakMinutes = 0) => {
  const parseMins = (val) => {
    const match = String(val || "").trim().match(/^(\d{1,2}):(\d{2})/);
    if (!match) return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    if (!Number.isFinite(h) || !Number.isFinite(m) || h > 23 || m > 59) return null;
    return h * 60 + m;
  };
  const s = parseMins(startTime);
  const e = parseMins(endTime);
  if (s === null || e === null) return null;
  let span = e - s;
  if (span <= 0) span += 24 * 60;
  return Math.max(0, span - Math.max(0, Number(breakMinutes || 0)));
};

export const formatDurationMinutes = (totalMinutes, fallback = "—") => {
  if (totalMinutes === null || totalMinutes === undefined || !Number.isFinite(Number(totalMinutes))) {
    return fallback;
  }
  const mins = Math.max(0, Math.round(Number(totalMinutes)));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};
