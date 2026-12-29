import { useMemo } from "react";
import { ArrowUpRight, TrendingUp, TrendingDown } from "lucide-react";
import {
  formatCompactCurrency,
  formatCurrency,
  formatQty,
} from "../../utils/posHelper.js";
import { buildSmoothLinePath } from "../../../dashboard/utils/chartMath.js";

function SparklineSvg({ values = [], stroke = "currentColor", fillOpacity = 0.14 }) {
  const { lineD, areaD } = useMemo(() => {
    const clean = (Array.isArray(values) ? values : []).map((v) => Math.max(0, Number(v || 0)));
    const arr = clean.length >= 2 ? clean : [0, clean[0] || 0];
    const max = Math.max(...arr, 1);
    const min = Math.min(...arr, 0);
    const span = Math.max(max - min, 1);
    const w = 112;
    const h = 34;
    const pts = arr.map((v, idx) => ({
      x: (idx / (arr.length - 1)) * w,
      y: h - 3 - ((v - min) / span) * (h - 7),
    }));
    const d = buildSmoothLinePath(pts, 2, h - 2);
    const area = d ? `${d} L ${w} ${h} L 0 ${h} Z` : "";
    return { lineD: d, areaD: area };
  }, [values]);

  if (!lineD) return null;

  return (
    <svg viewBox="0 0 112 34" className="w-24 sm:w-28 h-8 overflow-visible shrink-0" aria-hidden="true">
      <path d={areaD} fill={stroke} fillOpacity={fillOpacity} />
      <path
        d={lineD}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MiniPillHistogram({ values = [] }) {
  const bars = useMemo(() => {
    const slice = (Array.isArray(values) ? values : []).slice(-9);
    if (slice.length === 0) return [0, 0, 0, 0, 0, 0, 0];
    return slice.map((v) => Math.max(0, Number(v || 0)));
  }, [values]);
  const maxVal = Math.max(...bars, 1);

  return (
    <div className="flex items-end gap-1 h-8 shrink-0" aria-hidden="true">
      {bars.map((val, i) => {
        const pct = Math.max(18, Math.round((val / maxVal) * 100));
        const isLast = i === bars.length - 1;
        return (
          <span
            key={i}
            style={{ height: `${pct}%` }}
            className={`w-1.5 rounded-full transition-all ${
              isLast ? "bg-primary" : "bg-primary/25"
            }`}
          />
        );
      })}
    </div>
  );
}

function DeltaPill({ value = 0, inverted = false }) {
  const pct = Number(value || 0);
  const up = pct >= 0;
  const tone = inverted
    ? "bg-white/18 text-white border-white/25"
    : up
    ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
    : "bg-rose-500/12 text-rose-600 dark:text-rose-300 border-rose-500/25";
  const Icon = up ? TrendingUp : TrendingDown;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${tone}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      {pct > 0 ? `+${pct}%` : `${pct}%`}
    </span>
  );
}

/**
 * Executive 4-Card Bento KPI Strip inspired by modern finance/sales dashboards.
 * Features a signature Primary Hero Net Revenue card plus Margin, Bill Volume, and Counter Pulse cards.
 */
export default function SalesKpiBentoRow({
  kpis = {},
  stats = {},
  regStats = {},
  productSummary = {},
  dailyTrend = [],
  onOpenBills,
  onOpenHeld,
  onOpenDue,
  onOpenShifts,
}) {
  const trendRevenues = useMemo(
    () => (Array.isArray(dailyTrend) ? dailyTrend.slice(-14).map((d) => Number(d.net_sales || 0)) : []),
    [dailyTrend]
  );
  const trendCounts = useMemo(
    () => (Array.isArray(dailyTrend) ? dailyTrend.slice(-9).map((d) => Number(d.invoice_count || 0)) : []),
    [dailyTrend]
  );

  const netSales = Number(kpis.net_sales_amount ?? stats.total_billed_amount ?? 0);
  const collectedTotal = Number(stats.total_collected_amount ?? 0);
  const totalSalesVal = Number(productSummary?.total_sales || kpis.total_sales_amount || 0);
  const grossProfit = Number(productSummary?.total_gross_profit || 0);
  const marginPct = totalSalesVal > 0 ? Number(((grossProfit / totalSalesVal) * 100).toFixed(1)) : 0;

  const postedCount = Number(stats.posted_count ?? kpis.total_invoices ?? 0);
  const heldCount = Number(stats.held_count ?? kpis.held_bills_count ?? 0);
  const totalDue = Number(stats.total_due_amount ?? kpis.pending_sales_amount ?? 0);
  const abv = Number(kpis.average_bill_value ?? 0);
  const openShifts = Number(regStats.open_sessions_count ?? 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* Card 1: Signature Hero Primary Card */}
      <button
        type="button"
        onClick={onOpenBills}
        className="group relative overflow-hidden text-left rounded-3xl bg-gradient-to-br from-primary via-primary to-indigo-700 text-primary-content p-5 shadow-[0_14px_30px_-14px_rgba(79,70,229,0.5)] hover:shadow-[0_18px_36px_-14px_rgba(79,70,229,0.65)] transition-all cursor-pointer flex flex-col justify-between min-h-[146px]"
      >
        <div
          className="pointer-events-none absolute -right-8 -bottom-10 w-36 h-36 rounded-full bg-white/10 blur-xl"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between gap-2 relative z-10">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-content/85">
            Net Sales Revenue
          </span>
          <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white/25 transition-colors flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2 relative z-10">
          <div className="min-w-0">
            <div className="text-2xl sm:text-[28px] leading-tight font-black tracking-tight font-display tabular-nums truncate">
              {formatCurrency(netSales, false)}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <DeltaPill value={kpis.monthly_growth_percentage ?? 0} inverted />
              <span className="text-[11px] text-primary-content/80 font-medium truncate">
                MoM vs {formatCompactCurrency(kpis.last_month_sales ?? 0)}
              </span>
            </div>
          </div>
          <SparklineSvg values={trendRevenues} stroke="rgba(255,255,255,0.9)" fillOpacity={0.18} />
        </div>
      </button>

      {/* Card 2: Gross Profit & Margin */}
      <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] flex flex-col justify-between min-h-[146px] hover:border-base-content/20 transition-all">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
            Gross Profit &amp; Margin
          </span>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 tabular-nums">
            {marginPct}% margin
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="text-2xl sm:text-[28px] leading-tight font-black tracking-tight text-base-content font-display tabular-nums truncate">
              {formatCurrency(grossProfit, false)}
            </div>
            <p className="mt-2 text-[11px] font-medium text-base-content/55 truncate tabular-nums">
              Collected {formatCompactCurrency(collectedTotal)} • Today {formatCompactCurrency(kpis.today_sales ?? 0)}
            </p>
          </div>
          <SparklineSvg values={trendRevenues} stroke="#10b981" fillOpacity={0.14} />
        </div>
      </div>

      {/* Card 3: Total Billed Orders */}
      <button
        type="button"
        onClick={onOpenHeld}
        className="group text-left rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] flex flex-col justify-between min-h-[146px] hover:border-primary/40 transition-all cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
            Billed &amp; Held Orders
          </span>
          <span className="w-7 h-7 rounded-full border border-base-300 group-hover:border-primary/40 group-hover:text-primary flex items-center justify-center text-base-content/55 transition-colors shrink-0">
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="text-2xl sm:text-[28px] leading-tight font-black tracking-tight text-base-content font-display tabular-nums">
              {formatQty(stats.total_sales ?? postedCount)}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <DeltaPill value={kpis.sales_growth_percentage ?? 0} />
              <span className="text-[11px] font-medium text-base-content/55 tabular-nums truncate">
                {formatQty(postedCount)} posted • {formatQty(heldCount)} held
              </span>
            </div>
          </div>
          <MiniPillHistogram values={trendCounts} />
        </div>
      </button>

      {/* Card 4: Avg Bill Value & Dues */}
      <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] flex flex-col justify-between min-h-[146px] hover:border-base-content/20 transition-all">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
            Avg Bill &amp; Open Shifts
          </span>
          <button
            type="button"
            onClick={onOpenShifts}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-base-200 hover:bg-base-300 text-base-content/75 cursor-pointer transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {openShifts} live
          </button>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="text-2xl sm:text-[28px] leading-tight font-black tracking-tight text-base-content font-display tabular-nums">
              {formatCurrency(abv, false)}
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium truncate">
              <span className="text-base-content/55">Credit due:</span>
              <button
                type="button"
                onClick={onOpenDue}
                className={`font-bold tabular-nums hover:underline cursor-pointer ${
                  totalDue > 0 ? "text-rose-600" : "text-emerald-600"
                }`}
              >
                {formatCurrency(totalDue, false)}
              </button>
            </div>
          </div>
          <SparklineSvg
            values={trendCounts.length ? trendCounts : [1, 2]}
            stroke={totalDue > 0 ? "#f43f5e" : "#6366f1"}
            fillOpacity={0.12}
          />
        </div>
      </div>
    </div>
  );
}
