import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Boxes,
  Scale,
  Shirt,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import {
  formatCurrency,
  formatPercent,
  formatQty,
  formatSignedGrowth,
} from "../../shared/utils/analyticsFormatters.js";

/**
 * 6-domain executive scorecard grid linking /analytics overview KPIs to each deep-dive module.
 */
export default function DomainHealthScorecardGrid({ overview = {} }) {
  const navigate = useNavigate();
  const sales = overview?.sales || {};
  const products = overview?.products || {};
  const inventory = overview?.inventory || {};
  const customers = overview?.customers || {};
  const suppliers = overview?.suppliers || {};
  const profit = overview?.profit || {};

  const cards = [
    {
      id: "sales",
      title: "Sales Analytics",
      to: "/analytics/sales",
      icon: TrendingUp,
      accent: "bg-primary/10 text-primary",
      headline: formatCurrency(sales?.net_sales?.current ?? 0, false),
      headlineSub: `${formatQty(sales?.invoice_count?.current ?? 0)} bills • AOV ${formatCurrency(
        sales?.average_order_value?.current ?? 0,
        false
      )}`,
      badge: sales?.net_sales?.growth_percentage !== undefined
        ? formatSignedGrowth(sales.net_sales.growth_percentage)
        : null,
      badgePositive: Number(sales?.net_sales?.growth_percentage || 0) >= 0,
      progressLabel: "Collection Rate",
      progressPct: Number(sales?.collection_rate_pct || 0),
      barColor: "bg-primary",
    },
    {
      id: "products",
      title: "Product Analytics",
      to: "/analytics/products",
      icon: Shirt,
      accent: "bg-violet-500/12 text-violet-600",
      headline: formatPercent(products?.gross_margin_pct ?? 0),
      headlineSub: `${formatQty(products?.products_sold_count ?? 0)} styles sold / ${formatQty(
        products?.active_skus ?? 0
      )} SKUs`,
      badge: products?.top_category || "Catalog",
      badgePositive: true,
      progressLabel: "Discount Rate",
      progressPct: Math.min(100, Number(products?.average_discount_rate_pct || 0) * 2),
      progressDisplay: formatPercent(products?.average_discount_rate_pct ?? 0),
      barColor: "bg-violet-500",
    },
    {
      id: "inventory",
      title: "Inventory Analytics",
      to: "/analytics/inventory",
      icon: Boxes,
      accent: "bg-sky-500/12 text-sky-600",
      headline: formatCurrency(inventory?.stock_cost_value ?? 0, false),
      headlineSub: `${inventory?.annualized_turnover_ratio ?? 0}x turnover • ${formatQty(
        inventory?.total_on_hand ?? 0
      )} units`,
      badge: `${formatQty(inventory?.out_of_stock_variants ?? 0)} OOS`,
      badgePositive: Number(inventory?.out_of_stock_variants || 0) === 0,
      progressLabel: "Dead Capital Risk",
      progressPct:
        Number(inventory?.stock_cost_value || 0) > 0
          ? (Number(inventory?.dead_stock_value || 0) / Number(inventory.stock_cost_value)) * 100
          : 0,
      progressDisplay: formatCurrency(inventory?.dead_stock_value ?? 0, false),
      barColor: "bg-sky-500",
    },
    {
      id: "customers",
      title: "Customer Analytics",
      to: "/analytics/customers",
      icon: Users,
      accent: "bg-emerald-500/12 text-emerald-600",
      headline: formatPercent(customers?.repeat_purchase_rate_pct ?? 0),
      headlineSub: `${formatQty(customers?.repeat_customers ?? 0)} repeat buyers • ${formatQty(
        customers?.total_customers ?? 0
      )} CRM accounts`,
      badge: `${formatPercent(customers?.registered_share_pct ?? 0)} Registered`,
      badgePositive: true,
      progressLabel: "Credit Utilization",
      progressPct: Number(customers?.credit_utilization_pct || 0),
      barColor: "bg-emerald-500",
    },
    {
      id: "suppliers",
      title: "Supplier Analytics",
      to: "/analytics/suppliers",
      icon: Truck,
      accent: "bg-amber-500/12 text-amber-600",
      headline: formatCurrency(suppliers?.net_purchases ?? 0, false),
      headlineSub: `${formatQty(suppliers?.grn_count ?? 0)} GRNs • ${formatPercent(
        suppliers?.on_time_delivery_rate_pct ?? 100
      )} on-time`,
      badge: `AP ${formatCurrency(suppliers?.total_payable ?? 0, false)}`,
      badgePositive: Number(suppliers?.total_payable || 0) === 0,
      progressLabel: "GRN Acceptance",
      progressPct: Number(suppliers?.acceptance_rate_pct ?? 100),
      barColor: "bg-amber-500",
    },
    {
      id: "profit",
      title: "Profit Analytics",
      to: "/analytics/profit",
      icon: Scale,
      accent: "bg-rose-500/12 text-rose-600",
      headline: formatCurrency(profit?.net_profit?.current ?? 0, false),
      headlineSub: `Gross Margin ${formatPercent(profit?.gross_margin_pct ?? 0)} • Markup ${formatPercent(
        profit?.markup_pct ?? 0
      )}`,
      badge: profit?.net_profit?.growth_percentage !== undefined
        ? formatSignedGrowth(profit.net_profit.growth_percentage)
        : null,
      badgePositive: Number(profit?.net_profit?.growth_percentage || 0) >= 0,
      progressLabel: "Net Margin %",
      progressPct: Math.max(0, Math.min(100, Number(profit?.net_margin_pct || 0))),
      progressDisplay: formatPercent(profit?.net_margin_pct ?? 0),
      barColor: "bg-emerald-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => navigate(c.to)}
            className="text-left rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs hover:border-primary/45 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4 group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${c.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-black text-base-content group-hover:text-primary transition-colors truncate">
                    {c.title}
                  </div>
                  <div className="text-[11px] text-base-content/55 truncate">{c.headlineSub}</div>
                </div>
              </div>

              {c.badge && (
                <span
                  className={`px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold shrink-0 tabular-nums ${
                    c.badgePositive
                      ? "bg-emerald-500/12 text-emerald-700"
                      : "bg-rose-500/12 text-rose-600"
                  }`}
                >
                  {c.badge}
                </span>
              )}
            </div>

            <div className="text-2xl sm:text-3xl font-black text-base-content tracking-tight tabular-nums">
              {c.headline}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-base-content/60 tabular-nums">
                <span>{c.progressLabel}</span>
                <span className="text-base-content">{c.progressDisplay || formatPercent(c.progressPct)}</span>
              </div>
              <div className="h-2 rounded-full bg-base-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${c.barColor}`}
                  style={{ width: `${Math.min(100, Math.max(3, c.progressPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-base-200 text-xs font-bold text-primary">
              <span>Explore deep-dive charts</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        );
      })}
    </div>
  );
}
