import environment from "../../../../config/environment.js";

/**
 * Employee Management Constants, Helpers, Presets & Theme Palettes
 * Mirrors backend modules/employeeManagement/* (departments, designations, employees,
 * branchAssignments, emergencyContacts, bankAccounts, documents, shifts, shiftAssignments,
 * salaryHistory, employeeAttendance, employeeAttendanceLogs).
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

export const ATTENDANCE_STATUSES = [
  "present",
  "late",
  "half_day",
  "absent",
  "leave",
  "holiday",
  "week_off",
];

export const ATTENDANCE_MANUAL_ENTRY_STATUSES = ["leave", "holiday", "week_off", "absent"];

export const ATTENDANCE_STATUS_META = {
  present: {
    label: "Present",
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  late: {
    label: "Late",
    dot: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  half_day: {
    label: "Half Day",
    dot: "bg-orange-500",
    badge:
      "bg-orange-50 text-orange-700 border-orange-200/80 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/40",
  },
  absent: {
    label: "Absent",
    dot: "bg-rose-500",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  },
  leave: {
    label: "On Leave",
    dot: "bg-sky-500",
    badge:
      "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  },
  holiday: {
    label: "Holiday",
    dot: "bg-indigo-500",
    badge:
      "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  },
  week_off: {
    label: "Week Off",
    dot: "bg-slate-400",
    badge:
      "bg-slate-100 text-slate-700 border-slate-300/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700",
  },
};

export const ATTENDANCE_EVENTS = ["check_in", "check_out", "break_start", "break_end"];

export const ATTENDANCE_EVENT_META = {
  check_in: {
    label: "Check In",
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  check_out: {
    label: "Check Out",
    dot: "bg-rose-500",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  },
  break_start: {
    label: "Break Start",
    dot: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  break_end: {
    label: "Break End",
    dot: "bg-sky-500",
    badge:
      "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  },
};

export const ATTENDANCE_SOURCES = ["manual", "biometric", "rfid", "mobile", "web"];

export const ATTENDANCE_SOURCE_META = {
  manual: {
    label: "Manual",
    badge: "bg-slate-100 text-slate-700 border-slate-300/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700",
  },
  biometric: {
    label: "Biometric",
    badge: "bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/40",
  },
  rfid: {
    label: "RFID",
    badge: "bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/40",
  },
  mobile: {
    label: "Mobile",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  },
  web: {
    label: "Web",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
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

const parseTimeParts = (timeStr) => {
  if (timeStr === null || timeStr === undefined || timeStr === "") return null;
  const raw = String(timeStr).trim();
  if (!raw) return null;

  const amPmMatch = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (amPmMatch) {
    let h24 = Number(amPmMatch[1]);
    const minsNum = Number(amPmMatch[2]);
    const period = amPmMatch[3].toUpperCase();
    if (
      !Number.isFinite(h24) ||
      h24 < 1 ||
      h24 > 12 ||
      !Number.isFinite(minsNum) ||
      minsNum < 0 ||
      minsNum > 59
    ) {
      return null;
    }
    if (period === "AM" && h24 === 12) h24 = 0;
    if (period === "PM" && h24 !== 12) h24 += 12;
    return {
      h24,
      mins: String(minsNum).padStart(2, "0"),
    };
  }

  const match24 = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match24) return null;
  const h24 = Number(match24[1]);
  const minsNum = Number(match24[2]);
  if (
    !Number.isFinite(h24) ||
    h24 < 0 ||
    h24 > 23 ||
    !Number.isFinite(minsNum) ||
    minsNum < 0 ||
    minsNum > 59
  ) {
    return null;
  }
  return {
    h24,
    mins: String(minsNum).padStart(2, "0"),
  };
};

export const formatTime24h = (timeStr, fallback = "—") => {
  if (!timeStr) return fallback;
  const parsed = parseTimeParts(timeStr);
  if (!parsed) return String(timeStr);
  return `${String(parsed.h24).padStart(2, "0")}:${parsed.mins}`;
};

export const formatTime12h = (timeStr, fallback = "—") => {
  if (!timeStr) return fallback;
  const parsed = parseTimeParts(timeStr);
  if (!parsed) return String(timeStr);
  const period = parsed.h24 >= 12 ? "PM" : "AM";
  const h12 = parsed.h24 % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${parsed.mins} ${period}`;
};

export const formatTimeBoth = (timeStr, fallback = "—") => {
  if (!timeStr) return fallback;
  const parsed = parseTimeParts(timeStr);
  if (!parsed) return String(timeStr);
  const t12 = formatTime12h(timeStr, fallback);
  const t24 = formatTime24h(timeStr, fallback);
  return `${t12} (${t24})`;
};

export const formatTimeRangeBoth = (startTime, endTime, fallback = "—") => {
  if (!startTime && !endTime) return fallback;
  const s12 = startTime ? formatTime12h(startTime, "—") : "—";
  const e12 = endTime ? formatTime12h(endTime, "—") : "—";
  const s24 = startTime ? formatTime24h(startTime, "—") : "—";
  const e24 = endTime ? formatTime24h(endTime, "—") : "—";
  return `${s12} – ${e12} (${s24} – ${e24})`;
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

export const ATTENDANCE_MATRIX_STATUS_CONFIG = {
  P: {
    code: "P",
    status: "present",
    label: "Present",
    legendBg: "bg-emerald-500 text-white",
    legendPill:
      "border-emerald-200/80 bg-emerald-50/70 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/35 dark:text-emerald-200",
    cellBg:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:border-emerald-400 dark:bg-emerald-950/45 dark:text-emerald-300 dark:border-emerald-800/50",
    badgeBg: "bg-emerald-500 text-white",
    textCol: "text-emerald-600 dark:text-emerald-400",
  },
  A: {
    code: "A",
    status: "absent",
    label: "Absent",
    legendBg: "bg-rose-500 text-white",
    legendPill:
      "border-rose-200/80 bg-rose-50/70 text-rose-800 dark:border-rose-800/50 dark:bg-rose-950/35 dark:text-rose-200",
    cellBg:
      "bg-rose-50 text-rose-700 border-rose-200/80 hover:border-rose-400 dark:bg-rose-950/45 dark:text-rose-300 dark:border-rose-800/50",
    badgeBg: "bg-rose-500 text-white",
    textCol: "text-rose-600 dark:text-rose-400",
  },
  L: {
    code: "L",
    status: "late",
    label: "Late",
    legendBg: "bg-amber-500 text-white",
    legendPill:
      "border-amber-200/80 bg-amber-50/70 text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/35 dark:text-amber-200",
    cellBg:
      "bg-amber-50 text-amber-700 border-amber-200/80 hover:border-amber-400 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-800/50",
    badgeBg: "bg-amber-500 text-white",
    textCol: "text-amber-600 dark:text-amber-400",
  },
  HD: {
    code: "HD",
    status: "half_day",
    label: "Half Day",
    legendBg: "bg-violet-500 text-white",
    legendPill:
      "border-violet-200/80 bg-violet-50/70 text-violet-800 dark:border-violet-800/50 dark:bg-violet-950/35 dark:text-violet-200",
    cellBg:
      "bg-violet-50 text-violet-700 border-violet-200/80 hover:border-violet-400 dark:bg-violet-950/45 dark:text-violet-300 dark:border-violet-800/50",
    badgeBg: "bg-violet-500 text-white",
    textCol: "text-violet-600 dark:text-violet-400",
  },
  LV: {
    code: "LV",
    status: "leave",
    label: "Leave",
    legendBg: "bg-indigo-600 text-white",
    legendPill:
      "border-indigo-200/80 bg-indigo-50/70 text-indigo-800 dark:border-indigo-800/50 dark:bg-indigo-950/35 dark:text-indigo-200",
    cellBg:
      "bg-indigo-50 text-indigo-700 border-indigo-200/80 hover:border-indigo-400 dark:bg-indigo-950/45 dark:text-indigo-300 dark:border-indigo-800/50",
    badgeBg: "bg-indigo-600 text-white",
    textCol: "text-indigo-600 dark:text-indigo-400",
  },
  H: {
    code: "H",
    status: "holiday",
    label: "Holiday",
    legendBg: "bg-cyan-500 text-white",
    legendPill:
      "border-cyan-200/80 bg-cyan-50/70 text-cyan-800 dark:border-cyan-800/50 dark:bg-cyan-950/35 dark:text-cyan-200",
    cellBg:
      "bg-cyan-50 text-cyan-700 border-cyan-200/80 hover:border-cyan-400 dark:bg-cyan-950/45 dark:text-cyan-300 dark:border-cyan-800/50",
    badgeBg: "bg-cyan-500 text-white",
    textCol: "text-cyan-600 dark:text-cyan-400",
  },
  WO: {
    code: "WO",
    status: "week_off",
    label: "Week Off",
    legendBg: "bg-slate-500 text-white",
    legendPill:
      "border-slate-300/80 bg-slate-100/70 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200",
    cellBg:
      "bg-slate-100 text-slate-700 border-slate-300/80 hover:border-slate-400 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
    badgeBg: "bg-slate-500 text-white",
    textCol: "text-slate-600 dark:text-slate-400",
  },
  "-": {
    code: "-",
    status: "unrecorded",
    label: "Unrecorded",
    legendBg: "bg-base-200 text-base-content/60",
    legendPill: "border-base-300 bg-base-100 text-base-content/60",
    cellBg:
      "bg-base-200/75 text-base-content/40 border-transparent hover:border-primary/40 hover:text-primary",
    badgeBg: "bg-base-200 text-base-content/60",
    textCol: "text-base-content/50",
  },
};

export const ATTENDANCE_MATRIX_LEGEND = ["P", "A", "L", "HD", "LV", "H", "WO", "-"];

export const mapAttendanceStatusToCode = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "present":
      return "P";
    case "absent":
      return "A";
    case "late":
      return "L";
    case "half_day":
    case "half-day":
      return "HD";
    case "leave":
      return "LV";
    case "holiday":
      return "H";
    case "week_off":
    case "week-off":
    case "weekoff":
      return "WO";
    default:
      return "-";
  }
};

export const resolveEmployeeAutoBranch = ({
  employee = null,
  summaryEmployee = null,
  shiftAssignments = [],
  branches = [],
} = {}) => {
  const branchAssignments = Array.isArray(summaryEmployee?.branch_assignments)
    ? summaryEmployee.branch_assignments
    : [];
  const activeBranches = branchAssignments
    .filter((b) => b && (b.assignment_status === "active" || !b.assignment_status))
    .sort((a, b) => {
      const pDiff = (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0);
      if (pDiff !== 0) return pDiff;
      const dDiff = String(b.effective_from || "").localeCompare(String(a.effective_from || ""));
      if (dDiff !== 0) return dDiff;
      return Number(b.id || 0) - Number(a.id || 0);
    });

  if (activeBranches.length > 0 && activeBranches[0].branch_id) {
    const top = activeBranches[0];
    return {
      branchId: String(top.branch_id),
      branchName: top.branch_name || "",
      branchCode: top.branch_code || "",
      source: top.is_primary ? "primary" : "assignment",
    };
  }

  const emp = summaryEmployee || employee;
  if (emp?.primary_branch_id || employee?.primary_branch_id) {
    return {
      branchId: String(emp?.primary_branch_id || employee?.primary_branch_id),
      branchName: emp?.primary_branch_name || employee?.primary_branch_name || "",
      branchCode: emp?.primary_branch_code || employee?.primary_branch_code || "",
      source: "primary",
    };
  }

  const mergedShifts =
    Array.isArray(shiftAssignments) && shiftAssignments.length > 0
      ? shiftAssignments
      : Array.isArray(summaryEmployee?.shift_assignments)
      ? summaryEmployee.shift_assignments
      : [];
  const activeShiftWithBranch = mergedShifts
    .filter((sa) => sa && sa.assignment_status === "active" && sa.branch_id)
    .sort((a, b) => {
      const dDiff = String(b.effective_from || "").localeCompare(String(a.effective_from || ""));
      if (dDiff !== 0) return dDiff;
      return Number(b.id || 0) - Number(a.id || 0);
    });

  if (activeShiftWithBranch.length > 0) {
    const sa = activeShiftWithBranch[0];
    return {
      branchId: String(sa.branch_id),
      branchName: sa.branch_name || "",
      branchCode: sa.branch_code || "",
      source: "shift",
    };
  }

  if (Array.isArray(branches) && branches.length === 1 && branches[0]?.id) {
    return {
      branchId: String(branches[0].id),
      branchName: branches[0].branch_name || branches[0].branchName || "",
      branchCode: branches[0].branch_code || branches[0].branchCode || "",
      source: "single",
    };
  }

  return { branchId: "", branchName: "", branchCode: "", source: null };
};

export const resolveEmployeeAutoShift = ({
  summaryEmployee = null,
  shiftAssignments = [],
  shifts = [],
  attendanceDate = "",
  branchId = "",
} = {}) => {
  const byId = new Map();
  [
    ...(Array.isArray(summaryEmployee?.shift_assignments) ? summaryEmployee.shift_assignments : []),
    ...(Array.isArray(shiftAssignments) ? shiftAssignments : []),
  ].forEach((sa) => {
    if (sa && sa.assignment_status === "active" && sa.shift_id) {
      byId.set(String(sa.id || `${sa.shift_id}-${sa.effective_from}`), sa);
    }
  });

  const activeAssignments = Array.from(byId.values());
  const targetDate = String(attendanceDate || "").slice(0, 10);

  const sortAssignments = (arr) =>
    [...arr].sort((a, b) => {
      const aBranchMatch = branchId && String(a.branch_id) === String(branchId) ? 1 : 0;
      const bBranchMatch = branchId && String(b.branch_id) === String(branchId) ? 1 : 0;
      if (bBranchMatch !== aBranchMatch) return bBranchMatch - aBranchMatch;
      const dDiff = String(b.effective_from || "").localeCompare(String(a.effective_from || ""));
      if (dDiff !== 0) return dDiff;
      return Number(b.id || 0) - Number(a.id || 0);
    });

  const dateMatched = targetDate
    ? activeAssignments.filter(
        (sa) =>
          (!sa.effective_from || sa.effective_from <= targetDate) &&
          (!sa.effective_to || sa.effective_to >= targetDate)
      )
    : activeAssignments;

  const pickedAssignment =
    dateMatched.length > 0
      ? sortAssignments(dateMatched)[0]
      : activeAssignments.length > 0
      ? sortAssignments(activeAssignments)[0]
      : null;

  if (pickedAssignment) {
    const shiftFromList = shifts.find((s) => String(s.id) === String(pickedAssignment.shift_id));
    const mergedShift = shiftFromList || {
      id: pickedAssignment.shift_id,
      shift_name: pickedAssignment.shift_name,
      shift_code: pickedAssignment.shift_code,
      start_time: pickedAssignment.start_time,
      end_time: pickedAssignment.end_time,
    };
    return {
      shiftId: String(pickedAssignment.shift_id),
      shift: mergedShift,
      assignment: pickedAssignment,
      exactDate: dateMatched.length > 0,
      source: dateMatched.length > 0 ? "assigned" : "active_assignment",
    };
  }

  const activeShifts = Array.isArray(shifts) ? shifts.filter((s) => s && s.is_active !== false) : [];
  if (activeShifts.length === 1 && activeShifts[0]?.id) {
    return {
      shiftId: String(activeShifts[0].id),
      shift: activeShifts[0],
      assignment: null,
      exactDate: false,
      source: "single",
    };
  }

  return { shiftId: "", shift: null, assignment: null, exactDate: false, source: null };
};
