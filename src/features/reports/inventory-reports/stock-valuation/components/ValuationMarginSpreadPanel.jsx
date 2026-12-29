import { TrendingUp } from "lucide-react";
import { formatCurrency, formatPercent } from "../../../shared/utils/reportFormatters.js";

/**
 * Cost basis vs Retail MRP markup margin spread bridge for stock valuation.
 */
export default function ValuationMarginSpreadPanel({ summary = {} }) {
  const cost = Math.max(0, Number(summary?.total_cost_value || 0));
  const retail = Math.max(0, Number(summary?.total_retail_value || 0));
  const margin = Math.max(0, Number(summary?.potential_margin || 0));
  if (retail === 0 && cost === 0) return null;

  const costPct = retail > 0 ? Math.min(100, (cost / retail) * 100) : 100;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <TrendingUp className="w-4 h-4 text-emerald-600" />
          <span>Cost Basis vs Projected Retail Margin</span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 text-xs font-bold tabular-nums">
          +{formatPercent(summary?.potential_margin_percentage ?? 0)} Est. Margin
        </span>
      </div>

      <div className="h-3 rounded-full bg-emerald-500/30 overflow-hidden flex">
        <div className="h-full bg-primary rounded-l-full" style={{ width: `${costPct}%` }} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/65 tabular-nums">
        <span>
          Cost Basis: <strong className="text-primary">{formatCurrency(cost, false)}</strong>
        </span>
        <span>
          Estimated Profit Markup: <strong className="text-emerald-600">{formatCurrency(margin, false)}</strong>
        </span>
        <span>
          Retail MRP Total: <strong className="text-base-content">{formatCurrency(retail, false)}</strong>
        </span>
      </div>
    </div>
  );
}
