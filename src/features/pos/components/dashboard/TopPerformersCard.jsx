import { useState, useMemo } from "react";
import { Package, Tags, Award, Loader2 } from "lucide-react";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import PosPrimaryImage from "../PosPrimaryImage.jsx";
import { formatCompactCurrency, formatCurrency, formatQty } from "../../utils/posHelper.js";

const DONUT_PALETTE = [
  "#4f46e5",
  "#10b981",
  "#0ea5e9",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
];

/**
 * Top Selling Garments, Apparel Categories (with SVG Donut breakdown) & Brands Leaderboard
 * inspired by Reference Images 3 & 4.
 */
export default function TopPerformersCard({
  products = [],
  categories = [],
  brands = [],
  resolvePrimaryImage,
  loading = false,
}) {
  const [tab, setTab] = useState("products");

  const topProducts = useMemo(() => (Array.isArray(products) ? products.slice(0, 6) : []), [products]);
  const topCategories = useMemo(
    () => (Array.isArray(categories) ? categories.slice(0, 6) : []),
    [categories]
  );
  const topBrands = useMemo(() => (Array.isArray(brands) ? brands.slice(0, 6) : []), [brands]);

  const catTotal = useMemo(
    () => topCategories.reduce((s, c) => s + Number(c.total_sales || 0), 0),
    [topCategories]
  );

  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    if (catTotal <= 0) return [];
    let offset = 0;
    return topCategories
      .filter((c) => Number(c.total_sales || 0) > 0)
      .map((c, idx) => {
        const share = Number(c.total_sales || 0) / catTotal;
        const dash = share * circumference;
        const seg = {
          ...c,
          color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
          dashArray: `${Math.max(2, dash - 2)} ${circumference}`,
          dashOffset: -offset,
        };
        offset += dash;
        return seg;
      });
  }, [topCategories, catTotal, circumference]);

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] p-5 sm:p-6 flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-base-content/65">
          <span className="p-1.5 rounded-xl bg-base-200/80 text-primary">
            {tab === "products" ? (
              <Package className="w-3.5 h-3.5" />
            ) : tab === "categories" ? (
              <Tags className="w-3.5 h-3.5" />
            ) : (
              <Award className="w-3.5 h-3.5" />
            )}
          </span>
          <span>Top Sales Mix</span>
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
        </div>

        <SlidingTabs
          variant="pill"
          size="xs"
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { id: "products", label: "Products" },
            { id: "categories", label: "Categories" },
            { id: "brands", label: "Brands" },
          ]}
        />
      </div>

      {tab === "products" && (
        <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[340px] pr-0.5">
          {topProducts.length === 0 ? (
            <div className="py-12 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              No finalized product sales in this window.
            </div>
          ) : (
            topProducts.map((item, idx) => {
              const salesAmt = Number(item.total_sales || 0);
              const marginPct =
                salesAmt > 0 ? Math.round((Number(item.gross_profit || 0) / salesAmt) * 100) : 0;
              const imgSrc = resolvePrimaryImage ? resolvePrimaryImage(item) : null;
              const sharePct = Math.min(100, Math.max(4, Number(item.share_percentage || 0)));

              return (
                <div
                  key={item.product_id || idx}
                  className="p-2.5 rounded-2xl border border-base-200/90 bg-base-200/25 hover:border-primary/35 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {imgSrc ? (
                      <PosPrimaryImage src={imgSrc} alt={item.product_name} size="sm" />
                    ) : (
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                          idx === 0
                            ? "bg-primary text-primary-content"
                            : "bg-base-200 text-base-content/75"
                        }`}
                      >
                        #{idx + 1}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-base-content truncate">
                        {item.product_name}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-base-content/55 mt-0.5">
                        <span className="font-mono">{item.product_code}</span>
                        {item.category_name && <span>• {item.category_name}</span>}
                        <span className="text-emerald-600 font-bold">+{marginPct}% margin</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-extrabold text-base-content tabular-nums">
                      {formatCurrency(salesAmt, false)}
                    </div>
                    <div className="text-[10.5px] text-base-content/55 tabular-nums">
                      {formatQty(item.net_quantity ?? item.quantity_sold)} sold
                    </div>
                    <div className="mt-1 w-16 h-1 rounded-full bg-base-300 overflow-hidden ml-auto">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${sharePct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "categories" && (
        <div className="flex-1 flex flex-col justify-between gap-4">
          {topCategories.length === 0 ? (
            <div className="py-12 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              No category breakdown recorded yet.
            </div>
          ) : (
            <>
              {/* Donut + Center Total (inspired by Ref 4 Sales by Category) */}
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.08"
                      strokeWidth="13"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.category_id}
                        cx="56"
                        cy="56"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="13"
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        strokeLinecap="round"
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-base-content/45">
                      Total
                    </span>
                    <span className="text-xs font-black text-base-content tabular-nums">
                      {formatCompactCurrency(catTotal)}
                    </span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2 max-h-56 overflow-y-auto pr-0.5">
                  {topCategories.map((c, idx) => (
                    <div
                      key={c.category_id || idx}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: DONUT_PALETTE[idx % DONUT_PALETTE.length] }}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-base-content truncate">
                            {c.category_name}
                          </div>
                          <div className="text-[10px] text-base-content/50 tabular-nums">
                            {formatQty(c.quantity_sold)} qty • {formatQty(c.invoice_count)} bills
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="font-extrabold text-base-content">
                          {formatCompactCurrency(c.total_sales)}
                        </div>
                        <div className="text-[10px] font-bold text-primary">
                          {Number(c.share_percentage || 0).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "brands" && (
        <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[340px] pr-0.5">
          {topBrands.length === 0 ? (
            <div className="py-12 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              No brand sales recorded in this period.
            </div>
          ) : (
            topBrands.map((b, idx) => {
              const share = Math.min(100, Math.max(4, Number(b.share_percentage || 0)));
              return (
                <div
                  key={b.brand_id || b.brand_code || idx}
                  className="p-2.5 rounded-2xl border border-base-200 bg-base-200/25 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-bold text-base-content truncate block">
                        {b.brand_name || "Unbranded"}
                      </span>
                      <span className="text-[10px] text-base-content/55">
                        {formatQty(b.product_count)} styles • {formatQty(b.quantity_sold)} sold
                      </span>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-extrabold text-base-content">
                        {formatCurrency(b.total_sales, false)}
                      </div>
                      <div className="text-[10px] text-emerald-600 font-bold">
                        Profit {formatCompactCurrency(b.gross_profit)}
                      </div>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-base-300/70 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
