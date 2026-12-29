import { useState, useMemo } from "react";
import { Target, Pencil, Check, Bell, ArrowUpRight } from "lucide-react";
import { formatCompactCurrency, formatCurrency, formatQty } from "../../utils/posHelper.js";

const TARGET_STORAGE_KEY = "pooja_fashion_monthly_sales_target";
const SEGMENT_COUNT = 24;

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

/**
 * Segmented Semicircular Sales Target Arc Gauge (24 radial ticks)
 * inspired by Reference Images 3 & 5, with inline editable monthly goal persisted in localStorage.
 */
export default function SalesGoalGaugeCard({
  actualRevenue = 0,
  collectedAmount = 0,
  dueAmount = 0,
  heldCount = 0,
  openShiftsCount = 0,
  onOpenHeld,
  onOpenDue,
}) {
  const suggestedDefault = useMemo(() => {
    const rev = Number(actualRevenue || 0);
    if (rev <= 0) return 100000;
    const step = 25000;
    return Math.max(50000, Math.ceil((rev * 1.25) / step) * step);
  }, [actualRevenue]);

  const [savedTarget, setSavedTarget] = useState(() => {
    try {
      const raw = Number(localStorage.getItem(TARGET_STORAGE_KEY));
      return raw > 0 ? raw : null;
    } catch {
      return null;
    }
  });
  const [editing, setEditing] = useState(false);
  const [draftTarget, setDraftTarget] = useState("");

  const activeTarget = savedTarget || suggestedDefault;
  const rawPct = activeTarget > 0 ? (Number(actualRevenue || 0) / activeTarget) * 100 : 0;
  const clampedPct = Math.min(100, Math.max(0, Math.round(rawPct)));
  const activeSegments = Math.round((clampedPct / 100) * SEGMENT_COUNT);
  const collectionRate =
    Number(actualRevenue || 0) > 0
      ? Math.min(100, Math.round((Number(collectedAmount || 0) / Number(actualRevenue || 0)) * 100))
      : 0;

  const handleSaveTarget = () => {
    const num = Number(draftTarget);
    if (num > 0) {
      setSavedTarget(num);
      try {
        localStorage.setItem(TARGET_STORAGE_KEY, String(num));
      } catch {
        // Ignore storage quota errors
      }
    }
    setEditing(false);
  };

  const segments = useMemo(() => {
    const cx = 130;
    const cy = 122;
    const innerR = 76;
    const outerR = 104;
    return Array.from({ length: SEGMENT_COUNT }, (_, idx) => {
      // Sweep cleanly from 180 deg (left) to 360 deg (right) across top semicircle
      const angle = 180 + (idx / (SEGMENT_COUNT - 1)) * 180;
      const p1 = polarToCartesian(cx, cy, innerR, angle);
      const p2 = polarToCartesian(cx, cy, outerR, angle);
      const isFilled = idx < activeSegments;
      // Blend primary indigo -> emerald green along progress arc like Reference 5
      const ratio = idx / (SEGMENT_COUNT - 1);
      const activeColor = ratio < 0.45 ? "#6366f1" : ratio < 0.78 ? "#14b8a6" : "#10b981";
      return { idx, p1, p2, isFilled, activeColor };
    });
  }, [activeSegments]);

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] p-5 sm:p-6 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-base-content/65">
          <span className="p-1.5 rounded-xl bg-base-200/80 text-primary">
            <Target className="w-3.5 h-3.5" />
          </span>
          <span>Sales Goal</span>
        </div>

        {!editing ? (
          <button
            type="button"
            onClick={() => {
              setDraftTarget(String(activeTarget));
              setEditing(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-base-300 hover:border-primary/40 text-[11px] font-bold text-base-content/70 hover:text-primary cursor-pointer transition-colors"
            title="Customize Monthly Sales Goal"
          >
            <Pencil className="w-3 h-3" />
            <span>Target {formatCompactCurrency(activeTarget)}</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-1">
            <input
              type="number"
              min="1000"
              step="1000"
              value={draftTarget}
              onChange={(e) => setDraftTarget(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSaveTarget()}
              className="w-24 h-7 px-2 rounded-lg border border-primary bg-base-100 text-xs font-bold tabular-nums outline-none"
              autoFocus
            />
            <button
              type="button"
              onClick={handleSaveTarget}
              className="p-1.5 rounded-lg bg-primary text-primary-content cursor-pointer"
              aria-label="Save Target"
            >
              <Check className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Segmented Semicircle Arc */}
      <div className="my-2 flex flex-col items-center">
        <div className="relative w-full max-w-[260px]">
          <svg viewBox="0 0 260 138" className="w-full h-auto overflow-visible">
            {segments.map((seg) => (
              <line
                key={seg.idx}
                x1={seg.p1.x}
                y1={seg.p1.y}
                x2={seg.p2.x}
                y2={seg.p2.y}
                stroke={seg.isFilled ? seg.activeColor : "currentColor"}
                strokeOpacity={seg.isFilled ? 0.96 : 0.1}
                strokeWidth="7.2"
                strokeLinecap="round"
                className="transition-all duration-300"
              />
            ))}
            <text
              x="130"
              y="102"
              textAnchor="middle"
              className="fill-base-content text-[30px] font-black font-display tabular-nums"
            >
              {Math.min(999, Math.round(rawPct))}%
            </text>
            <text
              x="130"
              y="122"
              textAnchor="middle"
              className="fill-base-content/55 text-[11px] font-semibold tabular-nums"
            >
              {formatCompactCurrency(actualRevenue)} / {formatCompactCurrency(activeTarget)}
            </text>
          </svg>
        </div>
      </div>

      {/* Bottom Metric Pair + Actionable Pulse Banner (inspired by Ref 3) */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-base-200/45 border border-base-300/70 p-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-base-content/60">Collection Rate</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 tabular-nums">
                {collectionRate}%
              </span>
            </div>
            <div className="mt-1 text-base font-black text-base-content tabular-nums">
              {formatCurrency(collectedAmount, false)}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenDue}
            className="text-left rounded-2xl bg-base-200/45 border border-base-300/70 hover:border-rose-400/50 p-3 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-base-content/60">Pending Due</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500/12 text-rose-600">
                Receivable
              </span>
            </div>
            <div className="mt-1 text-base font-black text-base-content tabular-nums">
              {formatCurrency(dueAmount, false)}
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenHeld}
          className="w-full rounded-2xl bg-neutral text-neutral-content px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs hover:opacity-95 transition-opacity cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-full bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
              <Bell className="w-3.5 h-3.5" />
            </span>
            <span className="truncate font-semibold">
              {heldCount > 0
                ? `${formatQty(heldCount)} held bill${heldCount === 1 ? "" : "s"} waiting in queue`
                : `${formatQty(openShiftsCount)} active POS shift${openShiftsCount === 1 ? "" : "s"} live`}
            </span>
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 opacity-75 shrink-0" />
        </button>
      </div>
    </div>
  );
}
