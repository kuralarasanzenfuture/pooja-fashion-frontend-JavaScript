import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Building,
  Calendar,
  GitBranch,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../../common/components/ui/date/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import {
  ANALYTICS_SECTIONS,
  ANALYTICS_WINDOW_PRESETS,
  extractPosError,
  formatShortAnalyticsDate,
} from "../utils/analyticsFormatters.js";

/**
 * Shared Analytics domain workspace shell with cross-domain tabs, period comparison pill,
 * lookback window buttons (7D / 14D / 30D / 90D / 1Y), date picker & tenant filters.
 */
export default function AnalyticsPageShell({
  sectionId,
  title,
  subtitle,
  workspace,
  period,
  supportsSearch = false,
  searchPlaceholder = "Filter analytics items...",
  supportsDateControls = true,
  isFetching = false,
  isError = false,
  error = null,
  onRefetch,
  extraControls = null,
  headerActions = null,
  children,
}) {
  const navigate = useNavigate();
  const {
    canSelectCompany,
    branchCompanyId,
    companyFilter,
    setCompanyFilter,
    branchFilter,
    setBranchFilter,
    companyOptions,
    branchOptions,
    days,
    selectDaysPreset,
    fromDate,
    toDate,
    applyDateRange,
    search,
    setSearch,
    resetFilters,
    hasCustomFilters,
  } = workspace;

  const activePeriodLabel =
    period?.from_date && period?.to_date
      ? `${formatShortAnalyticsDate(period.from_date)} – ${formatShortAnalyticsDate(period.to_date)}`
      : null;
  const comparePeriodLabel =
    period?.prev_from_date && period?.prev_to_date
      ? `vs ${formatShortAnalyticsDate(period.prev_from_date)} – ${formatShortAnalyticsDate(
          period.prev_to_date
        )}`
      : null;

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        breadcrumbs={
          sectionId === "hub"
            ? [{ label: "Analytics Hub" }]
            : [
                { label: "Analytics Hub", href: ROUTES.ANALYTICS },
                { label: title },
              ]
        }
        title={title}
        subtitle={subtitle}
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2 print:hidden">
            {headerActions}
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => onRefetch?.()}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {/* Horizontal Analytics Section Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 print:hidden">
        {ANALYTICS_SECTIONS.map((sec) => {
          const isActive = sec.id === sectionId;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => navigate(sec.to)}
              className={`px-3.5 py-1.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                isActive
                  ? "bg-primary text-primary-content border-primary shadow-xs"
                  : "bg-base-100 border-base-300 text-base-content/75 hover:border-primary/45 hover:text-primary"
              }`}
            >
              {sec.label}
            </button>
          );
        })}
      </div>

      {/* Unified Analytics Filter Bar */}
      <div className="rounded-3xl border border-base-300/90 bg-base-100 p-4 shadow-2xs space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[200px]">
            {supportsSearch && (
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-base-300 bg-base-200/40 focus:border-primary focus:outline-none text-xs font-medium"
                />
              </div>
            )}

            {canSelectCompany && (
              <MasterFilterDropdown
                label="Company"
                icon={Building}
                value={companyFilter}
                onChange={setCompanyFilter}
                options={companyOptions}
              />
            )}

            {branchCompanyId && (
              <MasterFilterDropdown
                label="Branch"
                icon={GitBranch}
                value={branchFilter}
                onChange={setBranchFilter}
                options={branchOptions}
              />
            )}

            {activePeriodLabel && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/6 border border-primary/15 text-[11px] font-semibold text-base-content/80">
                <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>{activePeriodLabel}</span>
                {comparePeriodLabel && (
                  <span className="text-base-content/50 hidden sm:inline">• {comparePeriodLabel}</span>
                )}
              </div>
            )}
          </div>

          {supportsDateControls && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-0.5 rounded-xl bg-base-200/75 border border-base-300/70 p-0.5">
                {ANALYTICS_WINDOW_PRESETS.map((p) => {
                  const isSelected = !fromDate && !toDate && Number(days) === p.days;
                  return (
                    <button
                      key={p.days}
                      type="button"
                      onClick={() => selectDaysPreset(p.days)}
                      className={`px-2.5 py-1 rounded-[10px] text-[11px] font-bold transition-all cursor-pointer tabular-nums ${
                        isSelected
                          ? "bg-primary text-primary-content shadow-xs"
                          : "text-base-content/60 hover:text-base-content hover:bg-base-100/70"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <DateRangePicker
                fromDate={fromDate}
                toDate={toDate}
                onChange={applyDateRange}
                placeholder="Custom Window"
              />
            </div>
          )}
        </div>

        {(extraControls || hasCustomFilters) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-base-200">
            <div className="flex flex-wrap items-center gap-2">{extraControls}</div>
            {hasCustomFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-1 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-500/10 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Reset Filters
              </button>
            )}
          </div>
        )}
      </div>

      {isError && (
        <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {extractPosError(error, "Unable to load analytics metrics from server.")}
          </span>
          <Button type="button" size="xs" variant="outline" onClick={() => onRefetch?.()}>
            Retry
          </Button>
        </div>
      )}

      {children}
    </div>
  );
}
