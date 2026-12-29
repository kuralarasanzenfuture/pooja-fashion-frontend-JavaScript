import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import {
  formatCurrency,
  formatPercent,
  formatQty,
  formatSignedGrowth,
} from "../utils/analyticsFormatters.js";

function formatMetric(value, format) {
  if (format === "qty") return formatQty(value);
  if (format === "percent") return formatPercent(value);
  if (format === "number") return String(value ?? 0);
  if (format === "text") return String(value ?? "—");
  return formatCurrency(value, false);
}

/**
 * Period-over-period KPI card supporting backend comparison objects ({ current, previous, growth_percentage }).
 */
export default function AnalyticsKpiCard({
  label,
  value,
  comparison = null,
  format = "currency",
  invertGrowthTone = false,
  tone = "neutral",
  icon: Icon = null,
  subtitle = "",
}) {
  const displayValue =
    comparison && comparison.current !== undefined
      ? formatMetric(comparison.current, format)
      : formatMetric(value, format);

  const hasGrowth =
    comparison &&
    comparison.growth_percentage !== undefined &&
    comparison.growth_percentage !== null;
  const growthPct = hasGrowth ? Number(comparison.growth_percentage || 0) : 0;

  let badgeClass = "bg-base-200 text-base-content/65";
  let GrowthIcon = Minus;
  if (growthPct > 0) {
    GrowthIcon = ArrowUpRight;
    badgeClass = invertGrowthTone
      ? "bg-rose-500/12 text-rose-600"
      : "bg-emerald-500/12 text-emerald-600";
  } else if (growthPct < 0) {
    GrowthIcon = ArrowDownRight;
    badgeClass = invertGrowthTone
      ? "bg-emerald-500/12 text-emerald-600"
      : "bg-rose-500/12 text-rose-600";
  }

  const valueColor =
    tone === "primary"
      ? "text-primary"
      : tone === "emerald"
      ? "text-emerald-600"
      : tone === "rose"
      ? "text-rose-600"
      : tone === "amber"
      ? "text-amber-600"
      : "text-base-content";

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 truncate">
          {label}
        </span>
        {Icon && (
          <span className="p-1.5 rounded-xl bg-primary/10 text-primary shrink-0">
            <Icon className="w-3.5 h-3.5" />
          </span>
        )}
      </div>

      <div className={`text-2xl font-black tracking-tight tabular-nums ${valueColor}`}>
        {displayValue}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[20px]">
        {hasGrowth ? (
          <span
            className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold tabular-nums ${badgeClass}`}
          >
            <GrowthIcon className="w-3 h-3" />
            {formatSignedGrowth(growthPct)}
          </span>
        ) : (
          <span />
        )}

        <span className="text-[11px] text-base-content/55 truncate tabular-nums">
          {comparison && comparison.previous !== undefined
            ? `Prev ${formatMetric(comparison.previous, format)}`
            : subtitle}
        </span>
      </div>
    </div>
  );
}
