/**
 * Default Company Business Role Presets & Visual Badge Themes
 * Mirrors backend modules/roles/role.utils.js DEFAULT_COMPANY_ROLES.
 */

export const DEFAULT_COMPANY_ROLE_PRESETS = Object.freeze([
  {
    code: "COMPANY_ADMIN",
    name: "Company Admin",
    description: "Manage company settings, employees, roles and business operations.",
    status: "Active",
  },
  {
    code: "MANAGER",
    name: "Manager",
    description: "Manage daily business operations and supervise staff.",
    status: "Active",
  },
  {
    code: "ACCOUNTANT",
    name: "Accountant",
    description: "Manage accounting, financial records, expenses and reports.",
    status: "Active",
  },
  {
    code: "PURCHASE_MANAGER",
    name: "Purchase Manager",
    description: "Manage suppliers, purchase orders, invoices and returns.",
    status: "Active",
  },
  {
    code: "SALES_MANAGER",
    name: "Sales Manager",
    description: "Manage sales, billing, sales returns and reports.",
    status: "Active",
  },
  {
    code: "CASHIER",
    name: "Cashier",
    description: "Create POS bills and accept customer payments.",
    status: "Active",
  },
  {
    code: "INVENTORY_MANAGER",
    name: "Inventory Manager",
    description: "Manage products, variants, stock and inventory reports.",
    status: "Active",
  },
  {
    code: "STORE_KEEPER",
    name: "Store Keeper",
    description: "Handle stock receiving, transfers and physical stock counts.",
    status: "Active",
  },
  {
    code: "STAFF",
    name: "Staff",
    description: "Standard employee access based on assigned permissions.",
    status: "Active",
  },
  {
    code: "VIEWER",
    name: "Viewer",
    description: "Read-only access to permitted business information.",
    status: "Active",
  },
]);

const ROLE_THEMES = {
  SUPERADMIN: {
    badge: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    iconBox: "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400",
  },
  ADMIN: {
    badge: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    iconBox: "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400",
  },
  COMPANY_ADMIN: {
    badge: "bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/25",
    iconBox: "bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400",
  },
  MANAGER: {
    badge: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    iconBox: "bg-indigo-500/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400",
  },
  ACCOUNTANT: {
    badge: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    iconBox: "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
  },
  PURCHASE_MANAGER: {
    badge: "bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25",
    iconBox: "bg-orange-500/10 border-orange-500/20 text-orange-600 dark:text-orange-400",
  },
  SALES_MANAGER: {
    badge: "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25",
    iconBox: "bg-violet-500/10 border-violet-500/20 text-violet-600 dark:text-violet-400",
  },
  CASHIER: {
    badge: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
    iconBox: "bg-sky-500/10 border-sky-500/20 text-sky-600 dark:text-sky-400",
  },
  INVENTORY_MANAGER: {
    badge: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
    iconBox: "bg-cyan-500/10 border-cyan-500/20 text-cyan-600 dark:text-cyan-400",
  },
  STORE_KEEPER: {
    badge: "bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25",
    iconBox: "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400",
  },
  STAFF: {
    badge: "bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25",
    iconBox: "bg-teal-500/10 border-teal-500/20 text-teal-600 dark:text-teal-400",
  },
  VIEWER: {
    badge: "bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/25",
    iconBox: "bg-slate-500/10 border-slate-500/20 text-slate-600 dark:text-slate-400",
  },
};

const DEFAULT_ROLE_THEME = {
  badge: "bg-primary/10 text-primary border-primary/20",
  iconBox: "bg-primary/10 border-primary/20 text-primary",
};

export function getRoleTheme(roleCode = "") {
  const code = String(roleCode || "").trim().toUpperCase();
  return ROLE_THEMES[code] || DEFAULT_ROLE_THEME;
}
