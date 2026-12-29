import {
  Search,
  Building,
  GitBranch,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../../common/components/ui/date/index.js";
import { getQuickPresetDates } from "../utils/reportFormatters.js";

const MOVEMENT_TYPE_OPTIONS = [
  { value: "", label: "All Movement Types" },
  { value: "purchase_receipt", label: "Purchase Receipt (GRN)" },
  { value: "purchase_return", label: "Purchase Return" },
  { value: "sale", label: "Counter Sale" },
  { value: "sale_return", label: "Sales Return" },
  { value: "transfer_in", label: "Transfer In" },
  { value: "transfer_out", label: "Transfer Out" },
  { value: "adjustment_in", label: "Adjustment In" },
  { value: "adjustment_out", label: "Adjustment Out" },
  { value: "opening_stock", label: "Opening Stock" },
];

/**
 * Unified adaptive filter bar for all reports, showing only controls supported by the active report.
 */
export default function ReportFilterBar({
  reportDef,
  canSelectCompany,
  branchCompanyId,
  companyOptions = [],
  branchOptions = [],
  customerOptions = [],
  supplierOptions = [],
  filters,
  onChangeFilter,
  onReset,
  hasFilters,
}) {
  const extraSet = new Set(reportDef?.extraFilters || []);
  const {
    search,
    companyFilter,
    branchFilter,
    fromDate,
    toDate,
    year,
    threshold,
    deadDays,
    days,
    slowThreshold,
    groupBy,
    movementType,
    supplyType,
    purchaseReturnStatus,
    settlementType,
    includeZero,
    includeZeroSales,
    selectedCustomerId,
    selectedSupplierId,
  } = filters;

  const todayBounds = getQuickPresetDates("today");
  const sevenBounds = getQuickPresetDates("7d");
  const monthBounds = getQuickPresetDates("month");

  const activePreset =
    !fromDate && !toDate
      ? "all"
      : fromDate === todayBounds.fromDate && toDate === todayBounds.toDate
      ? "today"
      : fromDate === sevenBounds.fromDate && toDate === sevenBounds.toDate
      ? "7d"
      : fromDate === monthBounds.fromDate && toDate === monthBounds.toDate
      ? "month"
      : "";

  const applyPreset = (preset) => {
    const next = getQuickPresetDates(preset);
    onChangeFilter("dateRange", next);
  };

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-4 shadow-2xs space-y-3 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[200px]">
          {reportDef?.supportsSearch && (
            <div className="relative flex-1 min-w-[210px] max-w-md">
              <Search className="w-4 h-4 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => onChangeFilter("search", e.target.value)}
                placeholder={reportDef.searchPlaceholder || "Search report records..."}
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-base-300 bg-base-200/40 focus:border-primary focus:outline-none text-xs font-medium"
              />
            </div>
          )}

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(v) => onChangeFilter("companyFilter", v)}
              options={companyOptions}
            />
          )}

          {reportDef?.supportsBranch && branchCompanyId && (
            <MasterFilterDropdown
              label="Branch"
              icon={GitBranch}
              value={branchFilter}
              onChange={(v) => onChangeFilter("branchFilter", v)}
              options={branchOptions}
            />
          )}
        </div>

        {reportDef?.supportsDateRange && (
          <div className="flex flex-wrap items-center gap-2">
            <SlidingTabs
              variant="pill"
              size="xs"
              activeTab={activePreset}
              onChange={applyPreset}
              tabs={[
                { id: "all", label: "All Time" },
                { id: "today", label: "Today" },
                { id: "7d", label: "7 Days" },
                { id: "month", label: "This Month" },
              ]}
            />
            <DateRangePicker
              fromDate={fromDate}
              toDate={toDate}
              onChange={(range) => onChangeFilter("dateRange", range)}
              placeholder="Custom Range"
            />
          </div>
        )}
      </div>

      {/* Contextual Endpoint Controls */}
      {(extraSet.size > 0 || hasFilters) && (
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-base-200">
          {extraSet.has("year") && (
            <div className="inline-flex items-center gap-1 rounded-xl border border-base-300 bg-base-100 px-1.5 py-1 text-xs">
              <button
                type="button"
                onClick={() => onChangeFilter("year", year - 1)}
                className="p-0.5 rounded hover:bg-base-200 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 font-bold tabular-nums">{year}</span>
              <button
                type="button"
                onClick={() => onChangeFilter("year", year + 1)}
                className="p-0.5 rounded hover:bg-base-200 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {extraSet.has("groupBy") && (
            <SlidingTabs
              variant="pill"
              size="xs"
              activeTab={groupBy}
              onChange={(v) => onChangeFilter("groupBy", v)}
              tabs={[
                { id: "product", label: "By Product" },
                { id: "variant", label: "By Variant" },
                { id: "category", label: "By Category" },
                { id: "location", label: "By Location" },
              ]}
            />
          )}

          {extraSet.has("supplyType") && (
            <SlidingTabs
              variant="pill"
              size="xs"
              activeTab={supplyType}
              onChange={(v) => onChangeFilter("supplyType", v)}
              tabs={[
                { id: "all", label: "All Supply" },
                { id: "B2B", label: "B2B (GSTIN)" },
                { id: "B2C", label: "B2C" },
              ]}
            />
          )}

          {extraSet.has("movementType") && (
            <MasterFilterDropdown
              label="Movement"
              value={movementType}
              onChange={(v) => onChangeFilter("movementType", v)}
              options={MOVEMENT_TYPE_OPTIONS}
            />
          )}

          {extraSet.has("purchaseReturnStatus") && (
            <MasterFilterDropdown
              label="Status"
              value={purchaseReturnStatus}
              onChange={(v) => onChangeFilter("purchaseReturnStatus", v)}
              options={[
                { value: "", label: "All Statuses" },
                { value: "draft", label: "Draft" },
                { value: "posted", label: "Posted" },
                { value: "cancelled", label: "Cancelled" },
              ]}
            />
          )}

          {extraSet.has("settlementType") && (
            <MasterFilterDropdown
              label="Settlement"
              value={settlementType}
              onChange={(v) => onChangeFilter("settlementType", v)}
              options={[
                { value: "", label: "All Settlements" },
                { value: "supplier_credit", label: "Supplier Credit" },
                { value: "refund", label: "Refund" },
                { value: "replacement", label: "Replacement" },
              ]}
            />
          )}

          {extraSet.has("threshold") && (
            <label className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-xl border border-base-300 bg-base-100">
              <span className="text-base-content/60">Alert Threshold &le;</span>
              <input
                type="number"
                min="0"
                max="10000"
                value={threshold}
                onChange={(e) => onChangeFilter("threshold", Number(e.target.value || 0))}
                className="w-14 bg-transparent font-extrabold text-primary outline-none tabular-nums"
              />
            </label>
          )}

          {extraSet.has("deadDays") && (
            <MasterFilterDropdown
              label="Unsold Lookback"
              value={String(deadDays)}
              onChange={(v) => onChangeFilter("deadDays", Number(v || 90))}
              options={[
                { value: "30", label: "30 Days" },
                { value: "60", label: "60 Days" },
                { value: "90", label: "90 Days" },
                { value: "180", label: "180 Days" },
                { value: "365", label: "365 Days" },
              ]}
            />
          )}

          {extraSet.has("days") && (
            <MasterFilterDropdown
              label="Velocity Window"
              value={String(days)}
              onChange={(v) => onChangeFilter("days", Number(v || 30))}
              options={[
                { value: "7", label: "Last 7 Days" },
                { value: "15", label: "Last 15 Days" },
                { value: "30", label: "Last 30 Days" },
                { value: "60", label: "Last 60 Days" },
                { value: "90", label: "Last 90 Days" },
              ]}
            />
          )}

          {extraSet.has("slowThreshold") && (
            <label className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-xl border border-base-300 bg-base-100">
              <span className="text-base-content/60">Max Units Sold &le;</span>
              <input
                type="number"
                min="0"
                max="1000"
                value={slowThreshold}
                onChange={(e) => onChangeFilter("slowThreshold", Number(e.target.value || 0))}
                className="w-12 bg-transparent font-extrabold text-primary outline-none tabular-nums"
              />
            </label>
          )}

          {extraSet.has("includeZero") && (
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-base-300 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={includeZero}
                onChange={(e) => onChangeFilter("includeZero", e.target.checked)}
                className="checkbox checkbox-primary checkbox-xs"
              />
              <span>Show Zero Balances</span>
            </label>
          )}

          {extraSet.has("includeZeroSales") && (
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-base-300 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={includeZeroSales}
                onChange={(e) => onChangeFilter("includeZeroSales", e.target.checked)}
                className="checkbox checkbox-primary checkbox-xs"
              />
              <span>Include Zero-Sale Styles</span>
            </label>
          )}

          {extraSet.has("customerSelect") && (
            <MasterFilterDropdown
              label="Customer"
              value={selectedCustomerId}
              onChange={(v) => onChangeFilter("selectedCustomerId", v)}
              options={customerOptions}
              searchable
            />
          )}

          {extraSet.has("supplierSelect") && (
            <MasterFilterDropdown
              label="Supplier"
              value={selectedSupplierId}
              onChange={(v) => onChangeFilter("selectedSupplierId", v)}
              options={supplierOptions}
              searchable
            />
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={onReset}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
