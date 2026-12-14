import { useMemo } from "react";
import { PackageSearch, ChevronRight, Loader2 } from "lucide-react";
import { formatQty } from "../../pos/utils/posHelper.js";
import { formatCurrency, formatDate } from "../utils/purchaseHelper.js";

export default function MostPurchasedProductsCard({ products = [], loading = false }) {
  const rows = useMemo(() => (Array.isArray(products) ? products : []), [products]);

  const totalSpend = useMemo(
    () => rows.reduce((s, r) => s + Number(r.total_spend || 0), 0),
    [rows]
  );

  return (
    <div className="bg-base-100 rounded-xl border border-base-300/80 p-5 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-xs font-medium text-base-content/65">
            <PackageSearch className="w-4 h-4 text-base-content/45" />
            <span>Most frequently purchased products</span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
          </div>
          <span className="text-xs text-base-content/50 tabular-nums">Top {rows.length}</span>
        </div>

        <div className="flex items-baseline justify-between gap-2 mb-4">
          <div className="text-2xl font-semibold tracking-tight text-base-content tabular-nums">
            {formatCurrency(totalSpend, false)}
          </div>
          <span className="text-xs text-base-content/50">Sorted by bill frequency</span>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-lg">
          No posted purchase invoice items found in this period.
        </div>
      ) : (
        <div className="overflow-x-auto max-h-80 overflow-y-auto flex-1">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-base-100 z-10">
              <tr className="border-b border-base-200 text-[11px] font-medium text-base-content/55">
                <th className="pb-2.5 text-left font-medium">Product</th>
                <th className="pb-2.5 text-right font-medium">Bills</th>
                <th className="pb-2.5 text-right font-medium">Qty</th>
                <th className="pb-2.5 text-right font-medium">Avg rate</th>
                <th className="pb-2.5 text-right font-medium">Total spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/70">
              {rows.map((item, idx) => (
                <tr
                  key={`${item.product_id}-${item.variant_id}-${idx}`}
                  className="group hover:bg-base-200/35 transition-colors"
                >
                  <td className="py-2.5 pr-2">
                    <div className="font-medium text-base-content truncate max-w-[220px] flex items-center gap-1">
                      <span className="text-base-content/40 font-mono tabular-nums">{idx + 1}.</span>
                      <span className="truncate">{item.product_name}</span>
                      <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-60 shrink-0" />
                    </div>
                    <div className="text-[11px] text-base-content/50 font-mono truncate max-w-[220px] mt-0.5">
                      {item.variant_name || item.sku || item.product_code} ·{" "}
                      {formatDate(item.last_purchased_date)}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-medium text-base-content/80 tabular-nums whitespace-nowrap">
                    {item.purchase_count}
                  </td>
                  <td className="py-2.5 px-2 text-right text-base-content/75 tabular-nums whitespace-nowrap">
                    {formatQty(item.total_quantity)} {item.unit_code || ""}
                  </td>
                  <td className="py-2.5 px-2 text-right text-base-content/60 tabular-nums whitespace-nowrap">
                    {formatCurrency(item.avg_unit_cost, false)}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-semibold text-base-content tabular-nums whitespace-nowrap">
                    {formatCurrency(item.total_spend, false)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
