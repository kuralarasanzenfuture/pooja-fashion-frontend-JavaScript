import { Palette, Sparkles, Tag } from "lucide-react";
import InteractiveDonutChart from "../../shared/components/charts/InteractiveDonutChart.jsx";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";

/**
 * Garment attribute explorer: Category/Brand share plus true swatch-colored Colorway & Material mix.
 */
export default function ApparelAttributeMatrix({ attributes = {} }) {
  const categories = attributes?.categories || [];
  const brands = attributes?.brands || [];
  const colors = attributes?.colors || [];
  const materials = attributes?.materials || [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InteractiveDonutChart
          title="Category Revenue Mix"
          subtitle="Apparel categories ranked by turnover"
          segments={categories}
          labelKey="name"
          valueKey="total_sales"
          countKey="units_sold"
          centerLabel="Categories"
        />

        <InteractiveDonutChart
          title="Brand Sales Distribution"
          subtitle="Top fashion labels and house brands"
          segments={brands}
          labelKey="name"
          valueKey="total_sales"
          countKey="units_sold"
          centerLabel="Brands"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Swatch-Colored Colorways Breakdown */}
        <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
            <Palette className="w-4 h-4 text-primary" />
            <span>Color Palette Sell-Through</span>
          </div>
          {colors.length === 0 ? (
            <p className="text-xs text-base-content/50 py-6 text-center">No colorway data in window.</p>
          ) : (
            <div className="space-y-2.5">
              {colors.map((c, idx) => (
                <div key={c.color_id || idx} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-base-300 shrink-0"
                        style={{ backgroundColor: c.hex_code || "#64748b" }}
                      />
                      <span className="font-bold text-base-content truncate">{c.color_name}</span>
                    </div>
                    <span className="tabular-nums font-bold text-base-content">
                      {formatCurrency(c.total_sales, false)} ({formatPercent(c.share_percentage)})
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-base-200 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(4, c.share_percentage))}%`,
                        backgroundColor: c.hex_code || "var(--color-primary, #4f46e5)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fabric Material Breakdown */}
        <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>Fabric &amp; Material Preference</span>
          </div>
          {materials.length === 0 ? (
            <p className="text-xs text-base-content/50 py-6 text-center">No material sales data yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {materials.map((m, idx) => (
                <div
                  key={m.material_id || idx}
                  className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-base-content truncate">{m.material_name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-700 text-[10px] font-bold">
                      {formatPercent(m.share_percentage)}
                    </span>
                  </div>
                  <div className="text-sm font-black text-base-content tabular-nums">
                    {formatCurrency(m.total_sales, false)}
                  </div>
                  <div className="text-[11px] text-base-content/55 tabular-nums flex items-center gap-1">
                    <Tag className="w-3 h-3" /> {formatQty(m.units_sold)} units sold
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
