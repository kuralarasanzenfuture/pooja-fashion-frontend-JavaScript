import { useState, useMemo } from "react";
import { X, History, ArrowDownLeft, ArrowUpRight, Layers, Loader2, MapPin } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllStockLocations } from "../hooks/useStockLocations.js";
import { useStockBalancesByVariant } from "../hooks/useStockBalances.js";
import { useVariantStockCard } from "../hooks/useStockMovements.js";
import { MovementTypeBadge, LocationTypeBadge } from "./StockStatusBadge.jsx";
import {
  extractEntity,
  extractList,
  formatCurrency,
  formatDateTime,
  formatQty,
  STOCK_CODE_BADGE_CLASS,
} from "../utils/stockHelper.js";

export default function VariantStockCardModal({ isOpen = false, variant = null, onClose }) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered || !variant?.variant_id) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-5xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <VariantStockCardBody
          key={`vcard-${variant.variant_id}-${variant.stock_location_id || ""}`}
          variant={variant}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function VariantStockCardBody({ variant, handleClose }) {
  const [locationId, setLocationId] = useState(
    variant?.stock_location_id ? String(variant.stock_location_id) : ""
  );
  const [dateRange, setDateRange] = useState({ from: "", to: "" });

  const { data: locRes } = useAllStockLocations({ is_active: true });
  const locations = useMemo(() => extractList(locRes), [locRes]);

  const locationOptions = useMemo(
    () => [
      { value: "", label: "All Stock Locations" },
      ...locations.map((l) => ({
        value: String(l.id),
        label: `${l.location_name} (${l.location_code})`,
      })),
    ],
    [locations]
  );

  const queryParams = useMemo(
    () => ({
      ...(locationId ? { stock_location_id: Number(locationId) } : {}),
      ...(dateRange.from ? { from_date: `${dateRange.from}T00:00:00.000Z` } : {}),
      ...(dateRange.to ? { to_date: `${dateRange.to}T23:59:59.999Z` } : {}),
    }),
    [locationId, dateRange]
  );

  const { data: cardRes, isLoading: cardLoading } = useVariantStockCard(variant.variant_id, queryParams);
  const { data: balRes } = useStockBalancesByVariant(variant.variant_id);

  const cardData = extractEntity(cardRes) || {};
  const variantMeta = cardData.variant || variant;
  const movements = Array.isArray(cardData.movements) ? cardData.movements : [];
  const locationBalances = useMemo(() => extractList(balRes, ["balances", "stock_balances"]), [balRes]);

  const hasFilters = Boolean(locationId || dateRange.from || dateRange.to);

  return (
    <>
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-600/10 via-sky-500/5 to-transparent border-b border-base-300 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center border border-indigo-500/20">
            <History className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-extrabold text-base-content">Variant Stock Card</h3>
              {(variantMeta?.variant_code || variant?.sku) && (
                <span className={STOCK_CODE_BADGE_CLASS}>
                  {variantMeta?.variant_code || variant?.sku}
                </span>
              )}
            </div>
            <p className="text-xs text-base-content/65 mt-0.5">
              <span className="font-bold text-base-content">{variantMeta?.product_name || "Product"}</span>
              {variantMeta?.variant_name ? ` — ${variantMeta.variant_name}` : ""}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-2 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="overflow-y-auto flex-1 p-6 space-y-5">
        {/* Totals Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700/80 dark:text-emerald-300/80">
                Total Stock In
              </p>
              <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                +{formatQty(cardData.total_in ?? 0)}
              </p>
            </div>
            <ArrowDownLeft className="w-6 h-6 text-emerald-500" />
          </div>

          <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700/80 dark:text-rose-300/80">
                Total Stock Out
              </p>
              <p className="text-xl font-extrabold text-rose-700 dark:text-rose-300 tabular-nums mt-0.5">
                -{formatQty(cardData.total_out ?? 0)}
              </p>
            </div>
            <ArrowUpRight className="w-6 h-6 text-rose-500" />
          </div>

          <div className="p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700/80 dark:text-indigo-300/80">
                Net Card Change
              </p>
              <p className="text-xl font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums mt-0.5">
                {Number(cardData.net_change ?? 0) > 0
                  ? `+${formatQty(cardData.net_change)}`
                  : formatQty(cardData.net_change ?? 0)}
              </p>
            </div>
            <Layers className="w-6 h-6 text-indigo-500" />
          </div>
        </div>

        {/* Location Balances Breakdown */}
        {locationBalances.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Live Stock Balances by Location (click to filter)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {locationBalances.map((b) => {
                const active = String(locationId) === String(b.stock_location_id);
                return (
                  <button
                    key={b.id || b.stock_location_id}
                    type="button"
                    onClick={() =>
                      setLocationId((prev) =>
                        String(prev) === String(b.stock_location_id) ? "" : String(b.stock_location_id)
                      )
                    }
                    className={`text-left p-3.5 rounded-2xl border transition-all ${
                      active
                        ? "border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/20"
                        : "border-base-300 bg-base-200/30 hover:border-indigo-400/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-base-content truncate">
                        {b.location_name || `Location #${b.stock_location_id}`}
                      </span>
                      <LocationTypeBadge type={b.location_type} />
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-base-content/50 block">On Hand</span>
                        <span className="font-extrabold text-base-content tabular-nums">
                          {formatQty(b.quantity_on_hand)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-base-content/50 block">Reserved</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                          {formatQty(b.quantity_reserved)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-base-content/50 block">Available</span>
                        <span className="font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatQty(b.available_quantity)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Filter toolbar */}
        <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-2xl bg-base-200/40 border border-base-300">
          <div className="w-full sm:w-64">
            <FormSelect
              options={locationOptions}
              value={locationId}
              onChange={setLocationId}
              placeholder="Filter location..."
              searchable
            />
          </div>
          <div className="w-full sm:w-64">
            <DateRangePicker
              fromDate={dateRange.from}
              toDate={dateRange.to}
              onChange={({ fromDate: nextFrom, toDate: nextTo }) =>
                setDateRange({ from: nextFrom || "", to: nextTo || "" })
              }
              placeholder="Filter date range..."
            />
          </div>
          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setLocationId("");
                setDateRange({ from: "", to: "" });
              }}
            >
              Reset Filters
            </Button>
          )}
        </div>

        {/* Chronological Ledger */}
        {cardLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-base-content/60 text-sm">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <span>Loading stock card ledger...</span>
          </div>
        ) : movements.length === 0 ? (
          <div className="py-12 text-center text-sm text-base-content/60 border border-dashed border-base-300 rounded-2xl">
            No stock movements recorded for the selected filters.
          </div>
        ) : (
          <div className="rounded-2xl border border-base-300 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                  <tr>
                    <th className="px-4 py-3 text-left">Movement # / Date</th>
                    <th className="px-4 py-3 text-left">Type</th>
                    <th className="px-4 py-3 text-left">Location</th>
                    <th className="px-4 py-3 text-right">In (+)</th>
                    <th className="px-4 py-3 text-right">Out (-)</th>
                    <th className="px-4 py-3 text-right">Bal After</th>
                    <th className="px-4 py-3 text-right">Unit Cost</th>
                    <th className="px-4 py-3 text-left">Source / Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {movements.map((m) => (
                    <tr key={m.id} className="hover:bg-base-200/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                          {m.movement_number}
                        </span>
                        <span className="text-[11px] text-base-content/55">
                          {formatDateTime(m.movement_date)}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <MovementTypeBadge movementType={m.movement_type} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-base-content text-xs">{m.location_name || "—"}</div>
                        {m.location_code && (
                          <div className="font-mono text-[10px] text-base-content/50">{m.location_code}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {Number(m.quantity_in) > 0 ? `+${formatQty(m.quantity_in)}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {Number(m.quantity_out) > 0 ? `-${formatQty(m.quantity_out)}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-base-content tabular-nums">
                        {formatQty(m.balance_after)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold text-base-content/80 tabular-nums">
                        {formatCurrency(m.unit_cost)}
                      </td>
                      <td className="px-4 py-3 text-xs text-base-content/70 max-w-[220px]">
                        {m.source_type && (
                          <span className="inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-base-200 text-base-content/70 mr-1.5">
                            {m.source_type}
                            {m.source_id ? ` #${m.source_id}` : ""}
                          </span>
                        )}
                        <span className="truncate block">{m.remarks || "—"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="px-6 py-3.5 border-t border-base-300 flex items-center justify-end bg-base-100">
        <Button type="button" variant="ghost" onClick={handleClose}>
          Close
        </Button>
      </div>
    </>
  );
}
