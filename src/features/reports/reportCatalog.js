import {
  TrendingUp,
  ShoppingBag,
  Boxes,
  Users,
  Truck,
  Wallet,
  Scale,
} from "lucide-react";
import { SALES_REPORTS } from "./sales-reports/config/salesReportConfig.js";
import { PURCHASE_REPORTS } from "./purchase-reports/config/purchaseReportConfig.js";
import { INVENTORY_REPORTS } from "./inventory-reports/config/inventoryReportConfig.js";
import { CUSTOMER_REPORTS } from "./customer-reports/config/customerReportConfig.js";
import { SUPPLIER_REPORTS } from "./supplier-reports/config/supplierReportConfig.js";
import { FINANCE_REPORTS } from "./finance-reports/config/financeReportConfig.js";
import { TAX_REPORTS } from "./tax-reports/config/taxReportConfig.js";

export const REPORT_CATEGORIES = [
  {
    id: "sales",
    title: "Sales Reports",
    shortTitle: "Sales",
    description: "Daily/monthly turnover, SKU velocity, category/brand share, cashier & tender analytics",
    icon: TrendingUp,
    accent: "text-primary bg-primary/10 border-primary/20",
  },
  {
    id: "purchases",
    title: "Purchase Reports",
    shortTitle: "Purchases",
    description: "Procurement spend, supplier invoices, product purchase cost & purchase return notes",
    icon: ShoppingBag,
    accent: "text-sky-600 bg-sky-500/10 border-sky-500/20",
  },
  {
    id: "inventory",
    title: "Inventory Reports",
    shortTitle: "Inventory",
    description: "Live stock valuation, bin movements, low stock shortages, dead stock & fast/slow movers",
    icon: Boxes,
    accent: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
  },
  {
    id: "customers",
    title: "Customer Reports",
    shortTitle: "Customers",
    description: "Customer purchase contribution, credit due aging & running ledger statements",
    icon: Users,
    accent: "text-violet-600 bg-violet-500/10 border-violet-500/20",
  },
  {
    id: "suppliers",
    title: "Supplier Reports",
    shortTitle: "Suppliers",
    description: "Vendor procurement totals, payable balances & supplier account ledger statements",
    icon: Truck,
    accent: "text-amber-600 bg-amber-500/10 border-amber-500/20",
  },
  {
    id: "finance",
    title: "Finance Reports",
    shortTitle: "Finance",
    description: "Collections inflow, procurement/payroll outflows, register cash, bank balance & Profit & Loss",
    icon: Wallet,
    accent: "text-teal-600 bg-teal-500/10 border-teal-500/20",
  },
  {
    id: "tax",
    title: "Tax Reports",
    shortTitle: "Tax",
    description: "GSTR-1 output tax, GSTR-2/3B input credit (ITC), slab summaries & daily tax liability",
    icon: Scale,
    accent: "text-rose-600 bg-rose-500/10 border-rose-500/20",
  },
];

export const REPORTS_BY_CATEGORY = {
  sales: SALES_REPORTS,
  purchases: PURCHASE_REPORTS,
  inventory: INVENTORY_REPORTS,
  customers: CUSTOMER_REPORTS,
  suppliers: SUPPLIER_REPORTS,
  finance: FINANCE_REPORTS,
  tax: TAX_REPORTS,
};

export const ALL_REPORTS = [
  ...SALES_REPORTS,
  ...PURCHASE_REPORTS,
  ...INVENTORY_REPORTS,
  ...CUSTOMER_REPORTS,
  ...SUPPLIER_REPORTS,
  ...FINANCE_REPORTS,
  ...TAX_REPORTS,
];

export const resolveCategoryReport = (categoryId, reportId, fallbackList = SALES_REPORTS) =>
  fallbackList.find((r) => r.id === reportId) ||
  ALL_REPORTS.find((r) => r.categoryId === categoryId && r.id === reportId) ||
  fallbackList[0];
