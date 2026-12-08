import React, { useState, useMemo, useEffect, useLayoutEffect, useRef } from "react";
import { Copy, Check, Layers, Calendar } from "lucide-react";
import { toast } from "../../../../common/components/toast/index.js";
import {
  DISCOUNT_TYPES,
  CAMPAIGN_STATUSES,
  formatCompactNumber,
  formatCurrency,
  computeCampaignStatusClient,
  getCampaignStatusMeta,
  formatDateTimeDisplay,
} from "../utils/discountHelper.js";

/**
 * Curated two-tone ticket palettes (Left Promo Body × Right Offer Stub)
 * Gives consecutive table rows & cards rich, distinct color variety in both Light & Dark themes.
 */
export const TICKET_COLOR_THEMES = [
  {
    name: "pink-emerald",
    leftBg:
      "bg-fuchsia-400/35 dark:bg-fuchsia-500/25 border-pink-400/40 dark:border-pink-400/30",
    stubBg:
      "bg-emerald-400/45 dark:bg-emerald-500/30 border-emerald-500/40 text-emerald-950 dark:text-emerald-100",
    ctaIdle:
      "bg-base-100 text-emerald-800 dark:text-emerald-200 border-emerald-600/30 hover:bg-emerald-600 hover:text-white hover:border-emerald-600",
    copyIcon: "text-pink-700 dark:text-pink-300",
  },
  {
    name: "violet-amber",
    leftBg:
      "bg-violet-400/30 dark:bg-violet-500/25 border-violet-400/40 dark:border-violet-400/30",
    stubBg:
      "bg-amber-400/45 dark:bg-amber-500/30 border-amber-500/40 text-amber-950 dark:text-amber-100",
    ctaIdle:
      "bg-base-100 text-amber-800 dark:text-amber-200 border-amber-600/30 hover:bg-amber-600 hover:text-white hover:border-amber-600",
    copyIcon: "text-violet-700 dark:text-violet-300",
  },
  {
    name: "sky-indigo",
    leftBg:
      "bg-sky-400/30 dark:bg-sky-500/25 border-sky-400/40 dark:border-sky-400/30",
    stubBg:
      "bg-indigo-400/38 dark:bg-indigo-500/30 border-indigo-500/40 text-indigo-950 dark:text-indigo-100",
    ctaIdle:
      "bg-base-100 text-indigo-800 dark:text-indigo-200 border-indigo-600/30 hover:bg-indigo-600 hover:text-white hover:border-indigo-600",
    copyIcon: "text-sky-700 dark:text-sky-300",
  },
  {
    name: "coral-teal",
    leftBg:
      "bg-orange-400/28 dark:bg-orange-500/24 border-orange-400/40 dark:border-orange-400/30",
    stubBg:
      "bg-teal-400/42 dark:bg-teal-500/30 border-teal-500/40 text-teal-950 dark:text-teal-100",
    ctaIdle:
      "bg-base-100 text-teal-800 dark:text-teal-200 border-teal-600/30 hover:bg-teal-600 hover:text-white hover:border-teal-600",
    copyIcon: "text-orange-700 dark:text-orange-300",
  },
  {
    name: "teal-rose",
    leftBg:
      "bg-teal-400/28 dark:bg-teal-500/24 border-teal-400/40 dark:border-teal-400/30",
    stubBg:
      "bg-rose-400/38 dark:bg-rose-500/30 border-rose-500/40 text-rose-950 dark:text-rose-100",
    ctaIdle:
      "bg-base-100 text-rose-800 dark:text-rose-200 border-rose-600/30 hover:bg-rose-600 hover:text-white hover:border-rose-600",
    copyIcon: "text-teal-700 dark:text-teal-300",
  },
  {
    name: "amber-cyan",
    leftBg:
      "bg-amber-300/35 dark:bg-amber-500/22 border-amber-400/40 dark:border-amber-400/30",
    stubBg:
      "bg-cyan-400/40 dark:bg-cyan-500/30 border-cyan-500/40 text-cyan-950 dark:text-cyan-100",
    ctaIdle:
      "bg-base-100 text-cyan-800 dark:text-cyan-200 border-cyan-600/30 hover:bg-cyan-600 hover:text-white hover:border-cyan-600",
    copyIcon: "text-amber-700 dark:text-amber-300",
  },
];

const resolveTicketTheme = (discount = {}, colorIndex = null) => {
  if (typeof colorIndex === "number" && !Number.isNaN(colorIndex)) {
    const idx = Math.abs(colorIndex) % TICKET_COLOR_THEMES.length;
    return TICKET_COLOR_THEMES[idx];
  }
  const numId = Number(discount.id);
  if (!Number.isNaN(numId) && numId > 0) {
    return TICKET_COLOR_THEMES[(numId - 1) % TICKET_COLOR_THEMES.length];
  }
  const str = String(discount.discount_code || "PROMO");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 997;
  }
  return TICKET_COLOR_THEMES[hash % TICKET_COLOR_THEMES.length];
};

/**
 * Pixel-exact SVG serrated coupon ticket outline matching the reference stamp-cut border:
 * - Crisp square outer corners
 * - Left & right outer edges: 2 small serrated teeth + 1 centered semicircle finger-punch + 2 small serrated teeth
 * - Top & bottom V-notches aligned with the vertical dashed tear seam
 */
function TicketBorderSvg({
  width,
  height,
  seamRatio = 0.69,
  isTable = false,
  isApplied = false,
}) {
  const w = Math.max(180, Number(width) || 340);
  const h = Math.max(60, Number(height) || (isTable ? 80 : 132));
  const p = 1;
  const xL = p;
  const xR = w - p;
  const yT = p;
  const yB = h - p;
  const innerH = yB - yT;
  const midY = (yT + yB) / 2;

  const seamX = Math.round(w * seamRatio);
  const vHalf = isTable ? 5.5 : 7.5;
  const vDepth = isTable ? 5.5 : 7.5;

  // Scale teeth & center arch proportionally so geometry remains 1:1 circular and symmetrical
  const baseBig = isTable ? 7.5 : 11;
  const baseSmall = isTable ? 2.2 : 3.2;
  const baseGap = isTable ? 2.8 : 4.2;
  const baseHalfSpan = baseBig + baseGap + baseSmall * 2 + baseGap + baseSmall * 2 + 4;
  const scale = Math.min(1, Math.max(0.55, (innerH / 2 - 2) / baseHalfSpan));

  const rBig = Number((baseBig * scale).toFixed(2));
  const rSmall = Number((baseSmall * scale).toFixed(2));
  const gap = Number((baseGap * scale).toFixed(2));

  // Symmetric Y centers along vertical edges
  const bigTop = Number((midY - rBig).toFixed(2));
  const bigBot = Number((midY + rBig).toFixed(2));

  const t2Bot = Number((bigTop - gap).toFixed(2));
  const t2Top = Number((t2Bot - 2 * rSmall).toFixed(2));
  const t1Bot = Number((t2Top - gap).toFixed(2));
  const t1Top = Number((t1Bot - 2 * rSmall).toFixed(2));

  const b1Top = Number((bigBot + gap).toFixed(2));
  const b1Bot = Number((b1Top + 2 * rSmall).toFixed(2));
  const b2Top = Number((b1Bot + gap).toFixed(2));
  const b2Bot = Number((b2Top + 2 * rSmall).toFixed(2));

  // Clockwise outer perimeter with counter-clockwise (sweep=0) inward circular cuts
  const pathData = [
    `M ${xL} ${yT}`,
    `L ${seamX - vHalf} ${yT}`,
    `L ${seamX} ${yT + vDepth}`,
    `L ${seamX + vHalf} ${yT}`,
    `L ${xR} ${yT}`,
    // Right edge descending
    `L ${xR} ${t1Top}`,
    `A ${rSmall} ${rSmall} 0 0 0 ${xR} ${t1Bot}`,
    `L ${xR} ${t2Top}`,
    `A ${rSmall} ${rSmall} 0 0 0 ${xR} ${t2Bot}`,
    `L ${xR} ${bigTop}`,
    `A ${rBig} ${rBig} 0 0 0 ${xR} ${bigBot}`,
    `L ${xR} ${b1Top}`,
    `A ${rSmall} ${rSmall} 0 0 0 ${xR} ${b1Bot}`,
    `L ${xR} ${b2Top}`,
    `A ${rSmall} ${rSmall} 0 0 0 ${xR} ${b2Bot}`,
    `L ${xR} ${yB}`,
    // Bottom edge leftwards
    `L ${seamX + vHalf} ${yB}`,
    `L ${seamX} ${yB - vDepth}`,
    `L ${seamX - vHalf} ${yB}`,
    `L ${xL} ${yB}`,
    // Left edge ascending
    `L ${xL} ${b2Bot}`,
    `A ${rSmall} ${rSmall} 0 0 0 ${xL} ${b2Top}`,
    `L ${xL} ${b1Bot}`,
    `A ${rSmall} ${rSmall} 0 0 0 ${xL} ${b1Top}`,
    `L ${xL} ${bigBot}`,
    `A ${rBig} ${rBig} 0 0 0 ${xL} ${bigTop}`,
    `L ${xL} ${t2Bot}`,
    `A ${rSmall} ${rSmall} 0 0 0 ${xL} ${t2Top}`,
    `L ${xL} ${t1Bot}`,
    `A ${rSmall} ${rSmall} 0 0 0 ${xL} ${t1Top}`,
    `L ${xL} ${yT}`,
    "Z",
  ].join(" ");

  const dashStart = yT + vDepth + 2;
  const dashEnd = yB - vDepth - 2;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="pointer-events-none absolute inset-0 w-full h-full select-none"
      aria-hidden="true"
    >
      <path
        d={pathData}
        className={`fill-base-100 transition-colors ${
          isApplied
            ? "stroke-emerald-500"
            : "stroke-base-content/45 group-hover:stroke-primary/75"
        }`}
        strokeWidth={isApplied ? 1.75 : 1.25}
        strokeLinejoin="miter"
      />
      <line
        x1={seamX}
        y1={dashStart}
        x2={seamX}
        y2={dashEnd}
        className={isApplied ? "stroke-emerald-500/80" : "stroke-base-content/40"}
        strokeWidth={1.25}
        strokeDasharray="3.5 3.5"
      />
    </svg>
  );
}

/**
 * Deterministic mini SVG barcode generated from a promo/coupon code string.
 * Gives each coupon ticket a distinct, crisp visual barcode strip.
 */
export function CouponBarcodeSvg({ code = "PROMO", className = "" }) {
  const bars = useMemo(() => {
    const seedStr = String(code || "PROMO").toUpperCase();
    const list = [];
    let x = 0;

    list.push({ x, w: 1.4 });
    x += 2.6;
    list.push({ x, w: 1.4 });
    x += 3.2;

    for (let i = 0; i < Math.max(14, Math.min(24, seedStr.length * 2)); i++) {
      const charCode = seedStr.charCodeAt(i % seedStr.length);
      const val = (charCode * (i + 3) + i * 7) % 11;
      const barWidth = val % 3 === 0 ? 2.4 : val % 2 === 0 ? 1.6 : 1.0;
      const gap = val > 6 ? 2.2 : 1.3;
      list.push({ x, w: barWidth });
      x += barWidth + gap;
    }

    list.push({ x, w: 1.4 });
    x += 2.6;
    list.push({ x, w: 1.4 });
    x += 1.6;

    return { rects: list, totalWidth: Math.max(60, x) };
  }, [code]);

  return (
    <svg
      viewBox={`0 0 ${bars.totalWidth} 22`}
      className={`select-none ${className}`}
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      {bars.rects.map((bar, idx) => (
        <rect key={idx} x={bar.x} y={0} width={bar.w} height={22} rx={0.3} fill="currentColor" />
      ))}
    </svg>
  );
}

/**
 * DiscountCouponTicket Component
 * Perforated two-panel promotional coupon ticket with dynamic two-tone color themes and exact SVG serrated perimeter.
 * Supports:
 * - `variant="card"` (default): full card/picker height with campaign conditions & action slots
 * - `variant="table"`: compact inline horizontal ticket sized cleanly for table rows
 */
export default function DiscountCouponTicket({
  discount = {},
  colorIndex = null,
  variant = "card",
  isApplied = false,
  isCopied: externalCopied = false,
  onCopyCode,
  onApply,
  onInspect,
  stubFooter = null,
  compact = false,
  subtitle = "",
  className = "",
}) {
  const isTable = variant === "table";
  const seamRatio = isTable ? 0.69 : 0.68;

  const containerRef = useRef(null);
  const [dims, setDims] = useState(() => ({
    width: isTable ? 340 : 420,
    height: isTable ? 80 : compact ? 124 : 134,
  }));

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        setDims((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      }
    };

    updateSize();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [localCopied, setLocalCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const isCopied = Boolean(externalCopied || localCopied);
  const code = String(discount.discount_code || "PROMO").toUpperCase();
  const discountType = String(discount.discount_type || DISCOUNT_TYPES.PERCENTAGE).toUpperCase();
  const isFixed = discountType === DISCOUNT_TYPES.FIXED_AMOUNT;
  const rawValue = Number(discount.discount_value ?? 0);
  const valueDisplay = isFixed
    ? `₹${formatCompactNumber(rawValue)}`
    : `${formatCompactNumber(rawValue)}%`;
  const subOfferLabel = isFixed ? "FLAT OFF" : "DISCOUNT";

  const theme = resolveTicketTheme(discount, colorIndex);
  const campaignStatus = computeCampaignStatusClient(discount);
  const statusMeta = getCampaignStatusMeta(campaignStatus);
  const isMutedState =
    campaignStatus === CAMPAIGN_STATUSES.INACTIVE ||
    campaignStatus === CAMPAIGN_STATUSES.EXPIRED;

  const minQty = Number(discount.minimum_quantity ?? 0);
  const hasMinQty = minQty > 0;
  const hasMaxCap =
    discount.maximum_discount !== null &&
    discount.maximum_discount !== undefined &&
    discount.maximum_discount !== "";

  const handleCopy = (e) => {
    e.stopPropagation();
    if (onCopyCode) {
      onCopyCode(discount, e);
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code);
      toast.success(`Copied code "${code}"`);
    }
    setLocalCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setLocalCopied(false), 1800);
  };

  const handleApplyClick = (e) => {
    e.stopPropagation();
    onApply?.(discount, e);
  };

  const leftPanelBg = isMutedState ? "bg-base-200/80 border-base-300" : theme.leftBg;

  const stubPanelBg = isApplied
    ? "bg-emerald-500/35 border-emerald-500/45 text-emerald-950 dark:text-emerald-100"
    : campaignStatus === CAMPAIGN_STATUSES.INACTIVE
    ? "bg-base-200/80 border-base-300 text-base-content/50"
    : campaignStatus === CAMPAIGN_STATUSES.EXPIRED
    ? "bg-amber-500/20 border-amber-500/35 text-amber-800 dark:text-amber-200"
    : theme.stubBg;

  const windowLabel =
    discount.start_at || discount.end_at
      ? `${discount.start_at ? formatDateTimeDisplay(discount.start_at) : "Now"} → ${
          discount.end_at ? formatDateTimeDisplay(discount.end_at) : "Ongoing"
        }`
      : null;

  if (isTable) {
    return (
      <div
        ref={containerRef}
        className={`group relative drop-shadow-2xs transition-all duration-150 ${className}`}
      >
        <TicketBorderSvg
          width={dims.width}
          height={dims.height}
          seamRatio={seamRatio}
          isTable
          isApplied={isApplied}
        />

        <div className="relative z-10 grid grid-cols-[69%_31%] items-stretch min-h-[78px]">
          {/* Table Left Colored Panel */}
          <div className="py-2 pl-4 pr-2 flex flex-col">
            <div
              className={`flex-1 rounded-md border ${leftPanelBg} px-2.5 py-1.5 flex flex-col justify-between gap-1`}
            >
              <div className="min-w-0">
                {onInspect ? (
                  <button
                    type="button"
                    onClick={() => onInspect(discount)}
                    className="font-extrabold text-xs text-base-content hover:text-primary transition-colors text-left truncate block w-full cursor-pointer leading-tight"
                  >
                    {discount.discount_name || code}
                  </button>
                ) : (
                  <p className="font-extrabold text-xs text-base-content truncate leading-tight">
                    {discount.discount_name || code}
                  </p>
                )}
                <p className="text-[10px] font-medium text-base-content/65 truncate leading-tight mt-0.5">
                  {subtitle ||
                    discount.company_name ||
                    (isFixed ? "Fixed Amount" : "Percentage Offer")}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <CouponBarcodeSvg
                    code={code}
                    className="h-3.5 w-11 text-base-content/85 shrink-0"
                  />
                  <span className="font-mono text-[10px] font-extrabold tracking-wider text-base-content/80 truncate">
                    {code}
                  </span>
                </div>

                <div
                  className="tooltip tooltip-top shrink-0"
                  data-tip={isCopied ? "Code copied!" : "Copy promo code"}
                >
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shadow-2xs transition-all cursor-pointer ${
                      isCopied
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-base-100 hover:bg-base-200/80 text-base-content border-base-300"
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-2.5 h-2.5 shrink-0" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className={`w-2.5 h-2.5 shrink-0 ${theme.copyIcon}`} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Table Right Colored Offer Stub */}
          <div className="py-2 pl-2 pr-4 flex flex-col">
            <div
              className={`flex-1 rounded-md border ${stubPanelBg} px-2 py-1.5 flex flex-col items-center justify-center text-center gap-0.5`}
            >
              <div className="font-mono font-black text-base tracking-tight leading-none">
                {valueDisplay}
              </div>
              <div className="text-[8px] font-black uppercase tracking-widest opacity-85 leading-none">
                {subOfferLabel}
              </div>
              {stubFooter && (
                <div className="mt-1" onClick={(e) => e.stopPropagation()}>
                  {stubFooter}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onClick={onApply ? () => onApply(discount) : undefined}
      className={`group relative drop-shadow-2xs transition-all duration-200 ${
        onApply ? "cursor-pointer" : ""
      } ${className}`}
    >
      <TicketBorderSvg
        width={dims.width}
        height={dims.height}
        seamRatio={seamRatio}
        isTable={false}
        isApplied={isApplied}
      />

      {/* Two-panel ticket grid inset neatly inside the serrated paper border */}
      <div className="relative z-10 grid grid-cols-[68%_32%] items-stretch min-h-[126px]">
        {/* Left Main Ticket Zone */}
        <div className={`${compact ? "py-2.5 pl-4 pr-2.5" : "py-3 pl-5 pr-3"} flex flex-col`}>
          <div
            className={`flex-1 rounded-md border ${leftPanelBg} ${
              compact ? "p-2.5" : "p-3"
            } flex flex-col justify-between gap-2`}
          >
            {/* Campaign Title + Conditions */}
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold border ${statusMeta.pillClass}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor}`} />
                  {statusMeta.shortLabel}
                </span>

                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-base-100/85 text-base-content/80 border border-base-300/60">
                  P{discount.priority ?? 0}
                </span>

                {discount.is_stackable && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-primary/15 text-primary border border-primary/25">
                    <Layers className="w-2.5 h-2.5" />
                    Stack
                  </span>
                )}
              </div>

              {onInspect ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspect(discount);
                  }}
                  className={`font-black ${
                    compact ? "text-xs" : "text-sm"
                  } text-base-content hover:text-primary transition-colors text-left truncate block w-full mt-0.5 cursor-pointer`}
                >
                  {discount.discount_name || code}
                </button>
              ) : (
                <p
                  className={`font-black ${
                    compact ? "text-xs" : "text-sm"
                  } text-base-content truncate mt-0.5`}
                >
                  {discount.discount_name || code}
                </p>
              )}

              {/* Terms & Eligibility Micro-line */}
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-semibold uppercase tracking-wide text-base-content/70">
                <span>{hasMinQty ? `Min Qty ${minQty}` : "No Min Qty"}</span>
                <span>•</span>
                <span>
                  {hasMaxCap ? `Cap ${formatCurrency(discount.maximum_discount)}` : "No Max Cap"}
                </span>
                {windowLabel && !compact && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 normal-case font-medium truncate max-w-[180px]">
                      <Calendar className="w-2.5 h-2.5 shrink-0 opacity-75" />
                      <span className="truncate">{windowLabel}</span>
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Bottom Barcode + Copy Code Row */}
            <div className="flex items-end justify-between gap-2 pt-1 flex-wrap">
              <div className="min-w-0">
                <CouponBarcodeSvg
                  code={code}
                  className="h-5 w-20 sm:w-24 text-base-content/90"
                />
                <span className="block font-mono text-[10px] font-extrabold tracking-widest text-base-content/80 leading-none mt-0.5 truncate max-w-[130px]">
                  {code}
                </span>
              </div>

              <div
                className="tooltip tooltip-top"
                data-tip={isCopied ? "Code copied!" : "Copy promo code"}
              >
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border shadow-2xs transition-all cursor-pointer ${
                    isCopied
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-base-100 hover:bg-base-200/80 text-base-content border-base-300"
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 shrink-0" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className={`w-3 h-3 shrink-0 ${theme.copyIcon}`} />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Stub Zone */}
        <div className={`${compact ? "py-2.5 pl-2.5 pr-4" : "py-3 pl-3 pr-5"} flex flex-col`}>
          <div
            className={`flex-1 rounded-md border ${stubPanelBg} ${
              compact ? "p-2" : "p-2.5"
            } flex flex-col items-center justify-between text-center gap-2`}
          >
            <div className="my-auto py-0.5">
              <div
                className={`font-mono font-black ${
                  compact ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"
                } tracking-tight leading-none`}
              >
                {valueDisplay}
              </div>
              <div className="text-[9px] font-black uppercase tracking-widest opacity-85 mt-1 leading-none">
                {subOfferLabel}
              </div>
            </div>

            {onApply ? (
              <button
                type="button"
                onClick={handleApplyClick}
                className={`w-full max-w-[92px] py-1 px-2.5 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer inline-flex items-center justify-center gap-1 shadow-2xs ${
                  isApplied
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : theme.ctaIdle
                }`}
              >
                {isApplied ? (
                  <>
                    <Check className="w-3 h-3 shrink-0" />
                    <span>Applied</span>
                  </>
                ) : (
                  <span>Apply</span>
                )}
              </button>
            ) : (
              stubFooter && (
                <div
                  className="w-full flex flex-col items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  {stubFooter}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
