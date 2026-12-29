import { TrendingUp } from "lucide-react";
import { formatCurrency } from "../../shared/utils/reportFormatters.js";

/**
 * Structured Profit & Loss Accounting Statement Waterfall for /reports/finance/pl.
 */
export default function ProfitAndLossPanel({ summary = {} }) {
  const rows = [
    { label: "Gross Sales (Incl. GST)", value: summary.gross_sales_incl_tax ?? 0, tone: "text-base-content" },
    { label: "Less: Item & Bill Discounts", value: -(summary.sales_discounts ?? 0), tone: "text-amber-600" },
    { label: "Less: GST Output Tax", value: -(summary.sales_tax_collected ?? 0), tone: "text-base-content/70" },
    { label: "Less: Taxable Sales Returns", value: -(summary.returns_taxable ?? 0), tone: "text-rose-600" },
    { label: "Net Taxable Sales Revenue", value: summary.net_sales_revenue ?? 0, bold: true, tone: "text-primary" },
    { label: "Less: Return-Adjusted COGS", value: -(summary.net_cogs ?? 0), tone: "text-rose-600" },
    {
      label: `Gross Profit (${summary.gross_margin_percentage ?? 0}% margin)`,
      value: summary.gross_profit ?? 0,
      bold: true,
      tone: "text-emerald-600",
    },
    { label: "Less: Freight & Direct Expenses", value: -(summary.direct_operating_expenses ?? 0), tone: "text-rose-600" },
    {
      label: `Net Operating Profit (${summary.net_margin_percentage ?? 0}% net margin)`,
      value: summary.net_profit ?? 0,
      highlight: true,
      tone: Number(summary.net_profit || 0) >= 0 ? "text-emerald-600" : "text-rose-600",
    },
  ];

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 shadow-2xs p-5">
      <div className="flex items-center gap-2 text-xs font-semibold text-base-content/70 mb-3">
        <span className="p-1.5 rounded-xl bg-base-200/80 text-emerald-600">
          <TrendingUp className="w-3.5 h-3.5" />
        </span>
        <span>Income &amp; Cost of Goods Statement</span>
      </div>
      <div className="divide-y divide-base-200">
        {rows.map((r, idx) => (
          <div
            key={idx}
            className={`py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm ${
              r.highlight ? "bg-base-200/50 px-3 rounded-xl mt-1 border border-base-300" : ""
            }`}
          >
            <span className={r.bold || r.highlight ? "font-extrabold text-base-content" : "text-base-content/70"}>
              {r.label}
            </span>
            <span className={`font-black tabular-nums ${r.tone}`}>
              {r.value < 0 ? `-${formatCurrency(Math.abs(r.value), false)}` : formatCurrency(r.value, false)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
