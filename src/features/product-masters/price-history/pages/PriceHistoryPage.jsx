import React, { useState, useMemo, useRef, useEffect } from "react";
import { useSelector } from "react-redux";
import { useSearchParams, Link } from "react-router-dom";
import {
  History,
  RefreshCw,
  Download,
  Search,
  X,
  Building,
  Package,
  Layers,
  Tag,
  TrendingUp,
  TrendingDown,
  Sparkles,
  ArrowUpDown,
  LayoutList,
  Table as TableIcon,
  Calendar,
  ExternalLink,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import { useGlobalPriceHistory } from "../hooks/usePriceHistory.js";
import {
  PriceHistoryFilterDropdown,
  PriceHistoryRecentSearches,
  PriceHistorySkeleton,
  PriceHistoryTableView,
  PriceHistoryTimelineView,
  PriceHistoryDetailsModal,
  PriceQuickReviseModal,
} from "../components/index.js";
import {
  PRICE_TYPES,
  classifyHistoryEvent,
  enrichHistoryWithPriorSnapshots,
  toStartOfDayIso,
  toEndOfDayIso,
  getLocalDateInputString,
  exportPriceHistoryCsv,
} from "../utils/priceHistoryHelper.js";

const RECENT_SEARCHES_KEY = "pooja_fashion_price_history_recent_searches";

const extractArray = (resp, keys = []) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  for (const k of keys) {
    if (Array.isArray(resp?.[k])) return resp[k];
    if (Array.isArray(resp?.data?.[k])) return resp.data[k];
  }
  if (Array.isArray(resp?.data?.items)) return resp.data.items;
  return [];
};

/**
 * PriceHistoryPage Component
 * Comprehensive Pricing Audit Log & Revision Ledger at /products/price-history
 * backed by GET /api/product-master/product-prices/history.
 */
export default function PriceHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id;
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  // Pagination, Server Filters & View State
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sortBy, setSortBy] = useState("changed_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [priceTypeFilter, setPriceTypeFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [productFilter, setProductFilter] = useState(() => searchParams.get("product_id") || "");
  const [variantFilter, setVariantFilter] = useState(() => searchParams.get("variant_id") || "");
  const [priceIdFilter, setPriceIdFilter] = useState(
    () => searchParams.get("product_price_id") || ""
  );
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [datePreset, setDatePreset] = useState("all"); // "all" | "today" | "7d" | "30d" | "month" | "custom"

  // Instant Client Filters & UI State
  const [search, setSearch] = useState("");
  const [directionFilter, setDirectionFilter] = useState(""); // "" | "increase" | "decrease" | "initial" | "status"
  const [viewMode, setViewMode] = useState("table"); // "table" | "timeline"
  const [copiedKey, setCopiedKey] = useState(null);

  // Modals
  const [detailsModal, setDetailsModal] = useState({ isOpen: false, entry: null });
  const [reviseModal, setReviseModal] = useState({ isOpen: false, entry: null });

  // Recent Searches Popover
  const [recentSearches, setRecentSearches] = useState([]);
  const [isRecentSearchesOpen, setIsRecentSearchesOpen] = useState(false);
  const searchBoxRef = useRef(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setIsRecentSearchesOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAddRecentSearch = (queryOrItem) => {
    const text =
      typeof queryOrItem === "string"
        ? queryOrItem.trim()
        : queryOrItem.name || queryOrItem.query;
    if (!text) return;

    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => {
        const itemText = typeof item === "string" ? item : item.name || item.query;
        return itemText.toLowerCase() !== text.toLowerCase();
      });
      const updated = [
        typeof queryOrItem === "object" ? queryOrItem : { query: text },
        ...filtered,
      ].slice(0, 8);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
  };

  const handleClearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const handleRemoveRecentItem = (index) => {
    setRecentSearches((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
  };

  // Query parameters matching backend getPriceHistoryQuerySchema (max limit 100)
  const queryParams = useMemo(() => {
    const p = {
      page,
      limit: Math.min(100, Math.max(1, Number(limit) || 20)),
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (canSelectCompany && companyFilter) {
      p.company_id = String(companyFilter);
    } else if (userCompanyId) {
      p.company_id = String(userCompanyId);
    }
    if (productFilter) p.product_id = String(productFilter);
    if (variantFilter) p.variant_id = String(variantFilter);
    if (priceIdFilter) p.product_price_id = String(priceIdFilter);
    if (priceTypeFilter) p.price_type = priceTypeFilter;
    const fromIso = toStartOfDayIso(dateFrom);
    const toIso = toEndOfDayIso(dateTo);
    if (fromIso) p.date_from = fromIso;
    if (toIso) p.date_to = toIso;
    return p;
  }, [
    page,
    limit,
    sortBy,
    sortOrder,
    canSelectCompany,
    companyFilter,
    userCompanyId,
    productFilter,
    variantFilter,
    priceIdFilter,
    priceTypeFilter,
    dateFrom,
    dateTo,
  ]);

  const {
    data: historyResponse,
    isLoading,
    isFetching,
    refetch,
  } = useGlobalPriceHistory(queryParams);

  // Reference datasets for Product / Variant / Company filter selectors
  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const { data: productsResp } = useProducts({ limit: 100 });
  const { data: variantsResp } = useProductVariants({
    limit: 100,
    ...(productFilter ? { product_id: productFilter } : {}),
  });

  const rawHistory = useMemo(
    () => enrichHistoryWithPriorSnapshots(extractArray(historyResponse, ["history"])),
    [historyResponse]
  );

  const rawMeta = historyResponse?.meta || historyResponse?.pagination || {};
  const totalLogs = Number(rawMeta.total ?? rawHistory.length);
  const paginationMeta = {
    page: Number(rawMeta.page) || page,
    limit: Number(rawMeta.limit) || limit,
    total: totalLogs,
    totalPages:
      Number(rawMeta.totalPages ?? rawMeta.total_pages) ||
      Math.max(1, Math.ceil(totalLogs / limit)),
  };

  // Client-side keyword & direction filter on fetched rows
  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawHistory.filter((entry) => {
      if (directionFilter) {
        const ev = classifyHistoryEvent(entry);
        if (ev.key !== directionFilter) return false;
      }
      if (!q) return true;
      const haystack = [
        entry.id,
        entry.product_price_id,
        entry.product_name,
        entry.product_code,
        entry.variant_name,
        entry.variant_sku,
        entry.variant_code,
        entry.price_type,
        entry.reason,
        entry.changed_by_name,
        entry.company_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rawHistory, search, directionFilter]);

  // Metrics from fetched audit window
  const pageMetrics = useMemo(() => {
    let increases = 0;
    let decreases = 0;
    let initials = 0;
    rawHistory.forEach((h) => {
      const ev = classifyHistoryEvent(h);
      if (ev.key === "increase") increases += 1;
      else if (ev.key === "decrease") decreases += 1;
      else initials += 1;
    });
    return {
      total: totalLogs,
      increases,
      decreases,
      initials,
    };
  }, [rawHistory, totalLogs]);

  // Dropdown Option Lists
  const tierOptions = useMemo(
    () => [
      { value: "", label: "All Price Tiers" },
      { value: PRICE_TYPES.RETAIL, label: "Retail Tier", dotColor: "bg-primary", badge: "RETAIL" },
      { value: PRICE_TYPES.WHOLESALE, label: "Wholesale / B2B", dotColor: "bg-indigo-500", badge: "WHOLESALE" },
      { value: PRICE_TYPES.SPECIAL, label: "Special / Promo", dotColor: "bg-amber-500", badge: "SPECIAL" },
      { value: PRICE_TYPES.ONLINE, label: "Online Store", dotColor: "bg-emerald-500", badge: "ONLINE" },
    ],
    []
  );

  const directionOptions = useMemo(
    () => [
      { value: "", label: "All Change Types" },
      { value: "increase", label: "Price Increases", dotColor: "bg-emerald-500" },
      { value: "decrease", label: "Markdowns / Drops", dotColor: "bg-rose-500" },
      { value: "initial", label: "Initial Setups", dotColor: "bg-indigo-500" },
      { value: "status", label: "Policy / Status Logs", dotColor: "bg-base-content/40" },
    ],
    []
  );

  const productOptions = useMemo(() => {
    const list = extractArray(productsResp, ["products", "items"]);
    return [
      { value: "", label: "All Products", icon: Package },
      ...list.map((p) => ({
        value: String(p.id),
        label: p.product_name || p.productName || `Product #${p.id}`,
        badge: p.product_code || p.productCode || "",
        icon: Package,
      })),
    ];
  }, [productsResp]);

  const variantOptions = useMemo(() => {
    const list = extractArray(variantsResp, ["variants", "items"]);
    return [
      { value: "", label: "All Variants", icon: Layers },
      ...list.map((v) => ({
        value: String(v.id),
        label: v.variant_name || v.color_name || `Variant #${v.id}`,
        badge: v.sku || v.variant_code || "",
        icon: Layers,
      })),
    ];
  }, [variantsResp]);

  const companyOptions = useMemo(() => {
    if (!canSelectCompany) return [];
    const list = extractArray(companiesResp, ["companies"]);
    return [
      { value: "", label: "All Companies", icon: Building },
      ...list.map((c) => ({
        value: String(c.id),
        label: c.company_name || c.companyName || c.name || `Company #${c.id}`,
        badge: c.company_code || c.companyCode || "",
        icon: Building,
      })),
    ];
  }, [canSelectCompany, companiesResp]);

  const sortOptions = useMemo(
    () => [
      { value: "changed_at", label: "Sort: Change Date" },
      { value: "price_type", label: "Sort: Price Tier" },
      { value: "id", label: "Sort: Audit ID" },
    ],
    []
  );

  const applyDatePreset = (presetKey) => {
    setDatePreset(presetKey);
    setPage(1);
    const now = new Date();
    if (presetKey === "all") {
      setDateFrom("");
      setDateTo("");
      return;
    }
    const todayStr = getLocalDateInputString(now);
    if (presetKey === "today") {
      setDateFrom(todayStr);
      setDateTo(todayStr);
    } else if (presetKey === "7d") {
      const d = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
      setDateFrom(getLocalDateInputString(d));
      setDateTo(todayStr);
    } else if (presetKey === "30d") {
      const d = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
      setDateFrom(getLocalDateInputString(d));
      setDateTo(todayStr);
    } else if (presetKey === "month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setDateFrom(getLocalDateInputString(firstDay));
      setDateTo(todayStr);
    }
  };

  const activeFiltersCount = [
    priceTypeFilter,
    productFilter,
    variantFilter,
    priceIdFilter,
    companyFilter,
    dateFrom,
    dateTo,
    directionFilter,
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setPriceTypeFilter("");
    setProductFilter("");
    setVariantFilter("");
    setPriceIdFilter("");
    setCompanyFilter("");
    setDateFrom("");
    setDateTo("");
    setDatePreset("all");
    setDirectionFilter("");
    setSearch("");
    setPage(1);
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const handleCopyText = (txt, key) => {
    if (!txt) return;
    navigator.clipboard?.writeText(txt);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
    toast.success(`Copied "${txt}" to clipboard.`);
  };

  const handleExportCsv = () => {
    if (filteredHistory.length === 0) {
      toast.warning("No price history rows to export.");
      return;
    }
    exportPriceHistoryCsv(filteredHistory);
    toast.success(`Exported ${filteredHistory.length} price audit log entries.`);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Product Price Audit History"
        subtitle="Track every Retail, Wholesale, Special & Online price revision, margin shift, actor, and effective change reason across all product variants."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Product Master", href: "/products" },
          { label: "Price History", active: true },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="tooltip tooltip-bottom" data-tip="Refresh audit logs">
              <Button
                variant="secondary"
                size="sm"
                icon={RefreshCw}
                onClick={() => refetch()}
                loading={isFetching && !isLoading}
              />
            </div>

            <div className="tooltip tooltip-bottom" data-tip="Export visible audit rows to CSV">
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                onClick={handleExportCsv}
                disabled={filteredHistory.length === 0}
              >
                Export CSV
              </Button>
            </div>

            <Link to="/products/variants">
              <Button variant="clip-six" size="sm" icon={ExternalLink}>
                Manage Variant Prices
              </Button>
            </Link>
          </div>
        }
      />

      {/* KPI Metrics Row (Clickable Quick Filters) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setDirectionFilter("")}
          className={`text-left rounded-3xl border bg-base-100 p-5 shadow-xs transition-all duration-200 cursor-pointer ${
            !directionFilter
              ? "border-primary ring-2 ring-primary/15"
              : "border-base-300 hover:border-primary/40"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-base-content/60 uppercase tracking-wider">
              Total Audit Logs
            </span>
            <div className="w-9 h-9 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <History className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-base-content tracking-tight">
              {pageMetrics.total}
            </span>
          </div>
          <span className="text-[11px] text-base-content/55 mt-1 block">
            Show all revision records
          </span>
        </button>

        <button
          type="button"
          onClick={() => setDirectionFilter((prev) => (prev === "increase" ? "" : "increase"))}
          className={`text-left rounded-3xl border bg-base-100 p-5 shadow-xs transition-all duration-200 cursor-pointer ${
            directionFilter === "increase"
              ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-500/[0.03]"
              : "border-base-300 hover:border-emerald-500/40"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-base-content/60 uppercase tracking-wider">
              Price Increases
            </span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
              {pageMetrics.increases}
            </span>
            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              ↑ Upward
            </span>
          </div>
          <span className="text-[11px] text-base-content/55 mt-1 block">
            Click to filter upward changes
          </span>
        </button>

        <button
          type="button"
          onClick={() => setDirectionFilter((prev) => (prev === "decrease" ? "" : "decrease"))}
          className={`text-left rounded-3xl border bg-base-100 p-5 shadow-xs transition-all duration-200 cursor-pointer ${
            directionFilter === "decrease"
              ? "border-rose-500 ring-2 ring-rose-500/20 bg-rose-500/[0.03]"
              : "border-base-300 hover:border-rose-500/40"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-base-content/60 uppercase tracking-wider">
              Markdowns / Drops
            </span>
            <div className="w-9 h-9 rounded-2xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 tracking-tight">
              {pageMetrics.decreases}
            </span>
            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-300">
              ↓ Reduction
            </span>
          </div>
          <span className="text-[11px] text-base-content/55 mt-1 block">
            Click to filter price drops
          </span>
        </button>

        <button
          type="button"
          onClick={() => setDirectionFilter((prev) => (prev === "initial" ? "" : "initial"))}
          className={`text-left rounded-3xl border bg-base-100 p-5 shadow-xs transition-all duration-200 cursor-pointer ${
            directionFilter === "initial"
              ? "border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-500/[0.03]"
              : "border-base-300 hover:border-indigo-500/40"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-base-content/60 uppercase tracking-wider">
              Initial / Policy Logs
            </span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight">
              {pageMetrics.initials}
            </span>
            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
              ✦ Baseline
            </span>
          </div>
          <span className="text-[11px] text-base-content/55 mt-1 block">
            Click to filter initial setups
          </span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-xs space-y-3">
        {/* Top Row: Search + Primary Dropdowns + View Toggle */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px] max-w-lg" ref={searchBoxRef}>
            <div className="relative">
              <Search className="w-4 h-4 text-base-content/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Filter loaded rows by product, SKU, reason, or staff actor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => {
                  if (recentSearches.length > 0) setIsRecentSearchesOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && search.trim()) {
                    handleAddRecentSearch(search.trim());
                    setIsRecentSearchesOpen(false);
                  }
                }}
                className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm rounded-xl border border-base-300 bg-base-200/50 hover:bg-base-200 text-base-content focus:outline-none focus:border-primary focus:bg-base-100 transition-all font-medium"
              />
              {search && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                  <div className="tooltip tooltip-left" data-tip="Clear search">
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="text-base-content/40 hover:text-base-content p-0.5 rounded-full hover:bg-base-300/50 transition-colors cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="relative">
                <PriceHistoryRecentSearches
                  isOpen={isRecentSearchesOpen}
                  items={recentSearches}
                  onSelect={(item) => {
                    const q = item.name || item.query || item;
                    setSearch(q);
                    setIsRecentSearchesOpen(false);
                    handleAddRecentSearch(item);
                  }}
                  onClearAll={handleClearRecentSearches}
                  onRemoveItem={handleRemoveRecentItem}
                />
              </div>
            </div>
          </div>

          {/* Right Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            <PriceHistoryFilterDropdown
              label="All Price Tiers"
              value={priceTypeFilter}
              options={tierOptions}
              onChange={(val) => {
                setPriceTypeFilter(val);
                setPage(1);
              }}
              icon={Tag}
              minWidth="min-w-[140px]"
            />

            <PriceHistoryFilterDropdown
              label="All Products"
              value={productFilter}
              options={productOptions}
              onChange={(val) => {
                setProductFilter(val);
                setVariantFilter("");
                setPage(1);
              }}
              icon={Package}
              minWidth="min-w-[155px]"
              searchPlaceholder="Search product..."
            />

            <PriceHistoryFilterDropdown
              label="All Variants"
              value={variantFilter}
              options={variantOptions}
              onChange={(val) => {
                setVariantFilter(val);
                setPage(1);
              }}
              icon={Layers}
              minWidth="min-w-[155px]"
              searchPlaceholder="Search variant or SKU..."
            />

            <PriceHistoryFilterDropdown
              label="All Changes"
              value={directionFilter}
              options={directionOptions}
              onChange={setDirectionFilter}
              minWidth="min-w-[145px]"
            />

            {canSelectCompany && companyOptions.length > 0 && (
              <PriceHistoryFilterDropdown
                label="All Companies"
                value={companyFilter}
                options={companyOptions}
                onChange={(val) => {
                  setCompanyFilter(val);
                  setPage(1);
                }}
                icon={Building}
                minWidth="min-w-[150px]"
                searchPlaceholder="Search company..."
              />
            )}

            <PriceHistoryFilterDropdown
              label="Sort By"
              value={sortBy}
              options={sortOptions}
              onChange={(val) => {
                setSortBy(val);
                setPage(1);
              }}
              icon={ArrowUpDown}
              minWidth="min-w-[145px]"
            />

            <div
              className="tooltip tooltip-bottom"
              data-tip={`Switch to ${
                sortOrder === "asc" ? "Newest First (DESC)" : "Oldest First (ASC)"
              }`}
            >
              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
                className="h-9 px-2.5 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200/60 text-xs font-bold text-base-content/80 flex items-center gap-1 transition-all cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-primary" />
                <span className="uppercase text-[11px]">{sortOrder}</span>
              </button>
            </div>

            <SlidingTabs
              tabs={[
                { id: "table", icon: TableIcon, label: "Table" },
                { id: "timeline", icon: LayoutList, label: "Timeline" },
              ]}
              activeTab={viewMode}
              onChange={setViewMode}
              variant="segmented"
              size="xs"
            />
          </div>
        </div>

        {/* Date Window Quick Strip & Semantic Direction Legend */}
        <div className="pt-2.5 border-t border-base-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 flex items-center gap-1 mr-1">
              <Calendar className="w-3.5 h-3.5 text-primary" /> Window:
            </span>
            {[
              { id: "all", label: "All Time" },
              { id: "today", label: "Today" },
              { id: "7d", label: "Last 7 Days" },
              { id: "30d", label: "Last 30 Days" },
              { id: "month", label: "This Month" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyDatePreset(p.id)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-all ${
                  datePreset === p.id
                    ? "bg-primary text-primary-content border-primary shadow-2xs"
                    : "bg-base-200/50 hover:bg-base-200 text-base-content/75 border-base-300"
                }`}
              >
                {p.label}
              </button>
            ))}

            <span className="hidden xl:inline-flex items-center gap-2 ml-3 pl-3 border-l border-base-300 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <TrendingUp className="w-3 h-3" /> Increase
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                <TrendingDown className="w-3 h-3" /> Decrease
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
                <Sparkles className="w-3 h-3" /> Initial
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-base-content/55">From:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setDatePreset("custom");
                  setPage(1);
                }}
                className="px-2.5 py-1 rounded-xl border border-base-300 bg-base-200/40 text-xs font-mono focus:outline-none focus:border-primary"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-base-content/55">To:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setDatePreset("custom");
                  setPage(1);
                }}
                className="px-2.5 py-1 rounded-xl border border-base-300 bg-base-200/40 text-xs font-mono focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* Active Filter Summary Chips */}
        {(activeFiltersCount > 0 || search.trim()) && (
          <div className="pt-2.5 border-t border-base-200 flex items-center justify-between gap-2 flex-wrap text-xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/50 mr-1">
                Active Filters:
              </span>

              {search.trim() && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>Keyword: &ldquo;{search}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {priceTypeFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>Tier: {priceTypeFilter}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPriceTypeFilter("");
                      setPage(1);
                    }}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {priceIdFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-mono font-bold">
                  <span>Price #{priceIdFilter}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPriceIdFilter("");
                      setPage(1);
                    }}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {productFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>Product #{productFilter}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setProductFilter("");
                      setVariantFilter("");
                      setPage(1);
                    }}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {variantFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>Variant #{variantFilter}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setVariantFilter("");
                      setPage(1);
                    }}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {directionFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>Change: {directionFilter}</span>
                  <button
                    type="button"
                    onClick={() => setDirectionFilter("")}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {(dateFrom || dateTo) && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-mono">
                  <span>
                    {dateFrom || "..."} → {dateTo || "..."}
                  </span>
                  <button
                    type="button"
                    onClick={() => applyDatePreset("all")}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[11px] font-semibold text-rose-500 hover:text-rose-600 hover:underline cursor-pointer flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      {isLoading ? (
        <PriceHistorySkeleton viewMode={viewMode} count={6} />
      ) : filteredHistory.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center mx-auto">
            <History className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-black text-base-content">
              No price history entries found
            </h3>
            <p className="text-xs text-base-content/60 max-w-md mx-auto">
              {search.trim() || activeFiltersCount > 0
                ? "No price revisions match your current date, tier, or keyword filters."
                : "Price revisions are logged automatically whenever a product variant's Retail, Wholesale, Special, or Online price is created, updated, or toggled."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            {(search.trim() || activeFiltersCount > 0) && (
              <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                Clear All Filters
              </Button>
            )}
            <Link to="/products/variants">
              <Button variant="primary" size="sm" icon={ExternalLink}>
                Open Product Variants Pricing
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <AnimatedTabContent activeTab={viewMode}>
          {viewMode === "table" ? (
            <PriceHistoryTableView
              history={filteredHistory}
              onInspect={(entry) => setDetailsModal({ isOpen: true, entry })}
              onRevisePrice={(entry) => setReviseModal({ isOpen: true, entry })}
              onFilterByPriceId={(priceId) => {
                setPriceIdFilter(String(priceId));
                setPage(1);
              }}
              onCopyText={handleCopyText}
              copiedKey={copiedKey}
            />
          ) : (
            <PriceHistoryTimelineView
              history={filteredHistory}
              onInspect={(entry) => setDetailsModal({ isOpen: true, entry })}
              onRevisePrice={(entry) => setReviseModal({ isOpen: true, entry })}
            />
          )}
        </AnimatedTabContent>
      )}

      {/* Pagination */}
      {!isLoading && rawHistory.length > 0 && (
        <div className="pt-2">
          <Pagination
            currentPage={paginationMeta.page}
            totalPages={paginationMeta.totalPages}
            totalItems={paginationMeta.total}
            pageSize={limit}
            onPageChange={setPage}
            onPageSizeChange={(newSize) => {
              setLimit(newSize === "All" ? 100 : Math.min(100, Number(newSize)));
              setPage(1);
            }}
            pageSizeOptions={[10, 20, 50, 100]}
          />
        </div>
      )}

      {/* Modals */}
      <PriceHistoryDetailsModal
        isOpen={detailsModal.isOpen}
        entry={detailsModal.entry}
        onClose={() => setDetailsModal({ isOpen: false, entry: null })}
        onRevisePrice={(entry) => setReviseModal({ isOpen: true, entry })}
      />

      <PriceQuickReviseModal
        isOpen={reviseModal.isOpen}
        entry={reviseModal.entry}
        onClose={() => setReviseModal({ isOpen: false, entry: null })}
        onRevised={() => refetch()}
      />
    </div>
  );
}
