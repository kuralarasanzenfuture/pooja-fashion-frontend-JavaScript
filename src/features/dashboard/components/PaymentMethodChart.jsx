import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Wallet, ChevronRight, Loader2 } from "lucide-react";
import { ROUTES } from "../../../constants/routes.js";
import {
  PAYMENT_METHOD_TYPE_LABELS,
  formatCompactCurrency,
  formatCurrency,
  formatQty,
} from "../../pos/utils/posHelper.js";

const METHOD_COLORS = {
  cash: { stroke: "#10b981", dot: "bg-emerald-500", bar: "bg-emerald-500" },
  upi: { stroke: "#6d28d9", dot: "bg-violet-700", bar: "bg-violet-700" },
  card: { stroke: "#8b5cf6", dot: "bg-violet-500", bar: "bg-violet-500" },
  bank_transfer: { stroke: "#0ea5e9", dot: "bg-sky-500", bar: "bg-sky-500" },
  customer_credit: { stroke: "#f59e0b", dot: "bg-amber-500", bar: "bg-amber-500" },
  cheque: { stroke: "#14b8a6", dot: "bg-teal-500", bar: "bg-teal-500" },
  gift_card: { stroke: "#ec4899", dot: "bg-pink-500", bar: "bg-pink-500" },
  other: { stroke: "#64748b", dot: "bg-slate-500", bar: "bg-slate-500" },
};

const FALLBACK_PALETTE = [
  { stroke: "#6d28d9", dot: "bg-violet-700", bar: "bg-violet-700" },
  { stroke: "#10b981", dot: "bg-emerald-500", bar: "bg-emerald-500" },
  { stroke: "#0ea5e9", dot: "bg-sky-500", bar: "bg-sky-500" },
  { stroke: "#f59e0b", dot: "bg-amber-500", bar: "bg-amber-500" },
];

export default function PaymentMethodChart({ paymentData = {}, loading = false }) {
  const navigate = useNavigate();
  const [hoveredId, setHoveredId] = useState(null);

  const totalCollected = Number(paymentData?.total_collected || 0);
  const breakdown = useMemo(
    () => (Array.isArray(paymentData?.breakdown) ? paymentData.breakdown : []),
    [paymentData]
  );

  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    const activeRows = breakdown.filter((r) => Number(r.total_amount || 0) > 0);
    if (activeRows.length === 0 || totalCollected <= 0) return [];
    let offset = 0;
    return activeRows.map((row, idx) => {
      const share = Number(row.total_amount || 0) / totalCollected;
      const dashLen = share * circumference;
      const palette =
        METHOD_COLORS[String(row.method_type || "").toLowerCase()] ||
        FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length];
      const seg = {
        ...row,
        palette,
        dashArray: `${Math.max(2, dashLen)} ${circumference}`,
        dashOffset: -offset,
      };
      offset += dashLen;
      return seg;
    });
  }, [breakdown, totalCollected, circumference]);

  const activeItem =
    hoveredId !== null
      ? breakdown.find((r) => String(r.payment_method_id) === String(hoveredId)) || null
      : null;

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-base-content/75">
            <Wallet className="w-4 h-4 text-base-content/55" />
            <span>Payment Collections</span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-600" />}
          </div>
          <button
            type="button"
            onClick={() => navigate(ROUTES.POS_PAYMENT_METHODS)}
            className="p-1 rounded-lg hover:bg-base-200 text-base-content/55 cursor-pointer"
            title="Configure Payment Methods"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div className="text-3xl font-bold tracking-tight text-base-content font-display tabular-nums">
            {formatCurrency(totalCollected, false)}
          </div>
          <span className="text-xs font-medium text-base-content/55">
            {breakdown.length} active modes
          </span>
        </div>
      </div>

      {breakdown.length === 0 ? (
        <div className="py-12 mt-4 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
          No payment collections recorded yet.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          {/* Sleek Thin SVG Donut */}
          <div className="sm:col-span-5 flex items-center justify-center">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeWidth="15"
                />
                {segments.map((seg) => {
                  const isHovered = String(hoveredId) === String(seg.payment_method_id);
                  return (
                    <circle
                      key={seg.payment_method_id}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={seg.palette.stroke}
                      strokeWidth={isHovered ? "19" : "15"}
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      className="transition-all duration-200 cursor-pointer"
                      onMouseEnter={() => setHoveredId(seg.payment_method_id)}
                      onMouseLeave={() => setHoveredId(null)}
                    />
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
                <span className="text-[10px] font-semibold text-base-content/50 truncate max-w-full">
                  {activeItem ? activeItem.method_name : "Collected"}
                </span>
                <span className="text-sm font-bold text-base-content tabular-nums mt-0.5">
                  {formatCompactCurrency(
                    activeItem ? activeItem.total_amount : totalCollected
                  )}
                </span>
                {activeItem && (
                  <span className="text-[10px] font-bold text-violet-700 tabular-nums">
                    {activeItem.percentage_share}%
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Minimalist Method Breakdown */}
          <div className="sm:col-span-7 space-y-2">
            {breakdown.map((row, idx) => {
              const palette =
                METHOD_COLORS[String(row.method_type || "").toLowerCase()] ||
                FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length];
              const isHovered = String(hoveredId) === String(row.payment_method_id);
              const widthPct = Math.min(100, Math.max(0, Number(row.percentage_share || 0)));

              return (
                <div
                  key={row.payment_method_id || row.method_code}
                  onMouseEnter={() => setHoveredId(row.payment_method_id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`px-3 py-2 rounded-xl border transition-all cursor-default ${
                    isHovered
                      ? "border-violet-400/50 bg-violet-500/5"
                      : "border-base-200/80 bg-base-200/25 hover:bg-base-200/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${palette.dot}`} />
                      <span className="font-bold text-base-content truncate">
                        {row.method_name}
                      </span>
                      <span className="text-[10px] text-base-content/45 hidden md:inline truncate">
                        {PAYMENT_METHOD_TYPE_LABELS[row.method_type] || row.method_code}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-[10px] text-base-content/50">
                        {formatQty(row.transaction_count)} txns
                      </span>
                      <span className="font-bold text-base-content">
                        {formatCurrency(row.total_amount, false)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-base-300/60 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${palette.bar}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-base-content/60 w-9 text-right tabular-nums">
                      {widthPct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
