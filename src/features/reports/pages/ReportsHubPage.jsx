import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  ArrowRight,
  Search,
  RefreshCw,
  TrendingUp,
  Scale,
  AlertTriangle,
  Wallet,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useReportsCatalog, useReportData } from "../shared/hooks/useReports.js";
import {
  ALL_REPORTS,
  REPORT_CATEGORIES,
  REPORTS_BY_CATEGORY,
} from "../reportCatalog.js";
import {
  extractEntity,
  formatCurrency,
  formatQty,
} from "../shared/utils/reportFormatters.js";
import { ROUTES } from "../../../constants/routes.js";

/**
 * Full-width Reports Hub (/reports):
 * Live P&L/Income/Tax/Stock pulse cards + horizontal folder filter pills + searchable report cards.
 */
export default function ReportsHubPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("all");

  const { data: catalogResp, isFetching: catalogBusy, refetch: refetchCatalog } = useReportsCatalog();
  const { data: plResp, refetch: refetchPl } = useReportData("finance/pl", { timezone: "Asia/Kolkata" });
  const { data: taxResp, refetch: refetchTax } = useReportData("tax/summary", { timezone: "Asia/Kolkata" });
  const { data: lowResp, refetch: refetchLow } = useReportData("inventory/low", {
    threshold: 10,
    limit: 5,
    timezone: "Asia/Kolkata",
  });
  const { data: incResp, refetch: refetchInc } = useReportData("finance/income", { timezone: "Asia/Kolkata" });

  const catalog = useMemo(() => extractEntity(catalogResp) || [], [catalogResp]);
  const plSummary = useMemo(() => extractEntity(plResp)?.summary || {}, [plResp]);
  const taxSummary = useMemo(() => extractEntity(taxResp)?.summary || {}, [taxResp]);
  const lowSummary = useMemo(() => extractEntity(lowResp)?.summary || {}, [lowResp]);
  const incSummary = useMemo(() => extractEntity(incResp)?.summary || {}, [incResp]);

  const visibleFolders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return REPORT_CATEGORIES.filter((cat) => selectedFolder === "all" || cat.id === selectedFolder)
      .map((cat) => {
        const apiGroup = Array.isArray(catalog)
          ? catalog.find((g) => g.id === `rep-${cat.id}`)
          : null;
        const defs = REPORTS_BY_CATEGORY[cat.id] || [];
        const items = (apiGroup?.children?.length ? apiGroup.children : defs).map((item) => {
          const def = defs.find((d) => `/reports/${d.categoryId}/${d.id}` === item.to || d.id === item.id);
          return {
            id: def?.id || item.id,
            title: item.title || def?.title,
            subtitle: def?.subtitle || "",
            to: item.to || `/reports/${cat.id}/${def?.id}`,
          };
        });
        const filtered = q
          ? items.filter(
              (m) =>
                m.title.toLowerCase().includes(q) ||
                m.subtitle.toLowerCase().includes(q) ||
                cat.title.toLowerCase().includes(q)
            )
          : items;
        return { ...cat, items: filtered };
      })
      .filter((g) => g.items.length > 0);
  }, [catalog, search, selectedFolder]);

  const handleRefresh = () => {
    refetchCatalog();
    refetchPl();
    refetchTax();
    refetchLow();
    refetchInc();
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Reports & Business Intelligence"
        subtitle="Explore sales insights, purchases, stock health, customer/vendor accounts, Profit & Loss & GST returns"
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={catalogBusy}
              onClick={handleRefresh}
            />
            <Button
              variant="outline"
              size="sm"
              icon={TrendingUp}
              onClick={() => navigate(ROUTES.SALES)}
            >
              Sales Dashboard
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Scale}
              onClick={() => navigate("/reports/tax/summary")}
            >
              GST Tax Summary
            </Button>
          </div>
        }
      />

      {/* Quick Business Health Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigate("/reports/finance/pl")}
          className="text-left rounded-3xl bg-gradient-to-br from-primary via-primary to-indigo-700 text-primary-content p-5 shadow-md hover:shadow-lg transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold opacity-85">
            <span>Net Taxable Profit</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black tabular-nums mt-2">
            {formatCurrency(plSummary.net_profit ?? 0, false)}
          </div>
          <div className="text-[11px] opacity-80 mt-1 tabular-nums">
            Gross margin {plSummary.gross_margin_percentage ?? 0}% • Net {plSummary.net_margin_percentage ?? 0}%
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/reports/finance/income")}
          className="text-left rounded-3xl border border-base-300 bg-base-100 hover:border-emerald-500/40 p-5 shadow-2xs transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-base-content/60">
            <span>Collections Received</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 tabular-nums mt-2">
            {formatCurrency(incSummary.total_collections ?? 0, false)}
          </div>
          <div className="text-[11px] text-base-content/55 mt-1 tabular-nums">
            Billed net {formatCurrency(incSummary.net_billed_income ?? 0, false)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/reports/tax/summary")}
          className="text-left rounded-3xl border border-base-300 bg-base-100 hover:border-rose-500/40 p-5 shadow-2xs transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-base-content/60">
            <span>Net GST Position</span>
            <Scale className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-base-content tabular-nums mt-2">
            {formatCurrency(taxSummary.net_gst_payable ?? 0, false)}
          </div>
          <div className="text-[11px] text-base-content/55 mt-1">
            {taxSummary.tax_position === "INPUT_CREDIT_CARRYFORWARD"
              ? "ITC Credit Carryforward"
              : "Output Tax Payable"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/reports/inventory/low")}
          className="text-left rounded-3xl border border-base-300 bg-base-100 hover:border-amber-500/40 p-5 shadow-2xs transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-base-content/60">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 tabular-nums mt-2">
            {formatQty(lowSummary.total_low_stock_variants ?? 0)}
          </div>
          <div className="text-[11px] text-base-content/55 mt-1 tabular-nums">
            {formatQty(lowSummary.out_of_stock_count ?? 0)} out of stock (&le; 10 threshold)
          </div>
        </button>
      </div>

      {/* Horizontal Filter & Search Bar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-base-content/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search any report (e.g. Daily Sales, Profit & Loss, GSTR-1, Dead Stock)..."
            className="w-full h-10 pl-10 pr-4 rounded-2xl border border-base-300 bg-base-200/40 focus:border-primary focus:outline-none text-xs sm:text-sm font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedFolder("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              selectedFolder === "all"
                ? "bg-primary text-primary-content"
                : "bg-base-200/70 text-base-content/75 hover:bg-base-200"
            }`}
          >
            All ({ALL_REPORTS.length})
          </button>
          {REPORT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedFolder(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                selectedFolder === cat.id
                  ? "bg-primary text-primary-content"
                  : "bg-base-200/70 text-base-content/75 hover:bg-base-200"
              }`}
            >
              {cat.shortTitle}
            </button>
          ))}
        </div>
      </div>

      {/* Category Catalog Grids */}
      {visibleFolders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <BarChart3 className="w-10 h-10 text-base-content/25 mx-auto mb-2" />
          <p className="text-sm font-bold text-base-content">No reports match &ldquo;{search}&rdquo;</p>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleFolders.map((group) => {
            const IconComp = group.icon;
            return (
              <section key={group.id} className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className={`p-2 rounded-xl border ${group.accent}`}>
                    <IconComp className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-base-content font-display">
                      {group.title}
                    </h2>
                    <p className="text-xs text-base-content/55">{group.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {group.items.map((rep) => (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => navigate(rep.to)}
                      className="group text-left rounded-3xl border border-base-300 bg-base-100 hover:border-primary/45 hover:shadow-md p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-extrabold text-base-content group-hover:text-primary transition-colors">
                            {rep.title}
                          </h3>
                          <ArrowRight className="w-4 h-4 text-base-content/35 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                        {rep.subtitle && (
                          <p className="text-xs text-base-content/60 mt-1.5 line-clamp-2">
                            {rep.subtitle}
                          </p>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-primary/80">
                        View Report →
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
