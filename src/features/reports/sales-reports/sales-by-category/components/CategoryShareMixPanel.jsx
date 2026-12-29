import { Layers } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

const SEGMENT_TONES = [
  "bg-primary",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-sky-500",
  "bg-rose-500",
  "bg-base-content/35",
];

/**
 * Stacked proportional category revenue distribution bar and category cards.
 */
export default function CategoryShareMixPanel({ rows = [] }) {
  const safeRows = Array.isArray(rows) ? rows : [];
  if (safeRows.length === 0) return null;

  const topFive = safeRows.slice(0, 5);
  const restShare = safeRows.slice(5).reduce((s, r) => s + Number(r.share_percentage || 0), 0);
  const segments = [
    ...topFive.map((r, i) => ({
      key: r.category_code || i,
      name: r.category_name,
      share: Number(r.share_percentage || 0),
      sales: Number(r.total_sales || 0),
      profit: Number(r.gross_profit || 0),
      styles: Number(r.product_count || 0),
      tone: SEGMENT_TONES[i],
    })),
    ...(restShare > 0.1
      ? [
          {
            key: "other",
            name: "Other Categories",
            share: restShare,
            sales: safeRows.slice(5).reduce((s, r) => s + Number(r.total_sales || 0), 0),
            profit: safeRows.slice(5).reduce((s, r) => s + Number(r.gross_profit || 0), 0),
            styles: safeRows.slice(5).reduce((s, r) => s + Number(r.product_count || 0), 0),
            tone: SEGMENT_TONES[5],
          },
        ]
      : []),
  ];

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Layers className="w-4 h-4 text-primary" />
          <span>Category Revenue Mix</span>
        </div>
        <span className="text-[11px] text-base-content/50 font-medium">
          Proportional share of store turnover
        </span>
      </div>

      <div className="h-3 w-full rounded-full bg-base-200 overflow-hidden flex gap-0.5">
        {segments.map((seg) => (
          <div
            key={seg.key}
            style={{ width: `${Math.max(2, seg.share)}%` }}
            className={`${seg.tone} h-full transition-all duration-300`}
            title={`${seg.name}: ${formatPercent(seg.share)}`}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {segments.map((seg) => (
          <div
            key={seg.key}
            className="rounded-2xl border border-base-300/80 bg-base-200/25 p-3 text-xs space-y-1"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.tone}`} />
              <span className="font-bold text-base-content truncate">{seg.name}</span>
            </div>
            <div className="text-sm font-black text-base-content tabular-nums">
              {formatCurrency(seg.sales, false)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-base-content/55 tabular-nums">
              <span>{formatPercent(seg.share)}</span>
              <span>{formatQty(seg.styles)} styles</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
