import { formatPercent } from "../../utils/analyticsFormatters.js";

/**
 * Clean circular progress gauge meter for scorecard & retention KPI rates.
 */
export default function RadialGaugeMeter({
  value = 0,
  label,
  subtitle = "",
  color = "var(--color-primary, #4f46e5)",
}) {
  const clamped = Math.max(0, Math.min(100, Number(value || 0)));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs flex items-center gap-4">
      <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeWidth="10"
          />
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeDasharray={`${dash} ${circumference}`}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute text-base font-black text-base-content tabular-nums">
          {formatPercent(clamped, 0)}
        </span>
      </div>
      <div className="min-w-0">
        <div className="text-xs font-extrabold uppercase tracking-wider text-base-content/60 truncate">
          {label}
        </div>
        {subtitle && (
          <p className="text-xs text-base-content/75 font-medium mt-1 leading-snug">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
