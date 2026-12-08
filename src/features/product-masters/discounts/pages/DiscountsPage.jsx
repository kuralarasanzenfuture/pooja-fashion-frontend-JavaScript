import React, { useState, useMemo, useRef, useEffect } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Tag,
  Plus,
  RefreshCw,
  Sparkles,
  Calculator,
  Search,
  X,
  Building,
  CheckCircle2,
  Percent,
  Layers,
  ArrowUpDown,
  LayoutGrid,
  Table as TableIcon,
  CalendarClock,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import {
  useDiscounts,
  useDiscountStats,
  useCreateDiscount,
  useUpdateDiscount,
  useUpdateDiscountStatus,
  useDeleteDiscount,
  useSeedDefaultDiscounts,
} from "../hooks/useDiscounts.js";
import {
  DiscountTableView,
  DiscountCardsView,
  DiscountsSkeleton,
  DiscountFilterDropdown,
  DiscountRecentSearches,
  DiscountGuidanceHints,
  DiscountFormModal,
  DiscountDetailsModal,
  DiscountDeleteModal,
  DiscountCalculatorModal,
  DiscountSeedModal,
} from "../components/index.js";
import {
  DISCOUNT_TYPES,
  CAMPAIGN_STATUSES,
  getDiscountErrorMessage,
} from "../utils/discountHelper.js";

const RECENT_SEARCHES_KEY = "pooja_fashion_discount_recent_searches";

/**
 * DiscountsPage Component
 * Complete Promotional Campaigns & Checkout Discounts Dashboard
 * adhering to Pooja Fashion UI Design System.
 */
export default function DiscountsPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id;
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  // Query & Filter State
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [campaignStatusFilter, setCampaignStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [stackableFilter, setStackableFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [sortBy, setSortBy] = useState("priority");
  const [sortOrder, setSortOrder] = useState("desc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  // Modals State
  const [formModal, setFormModal] = useState({ open: false, mode: "add", data: null });
  const [detailsModal, setDetailsModal] = useState({ isOpen: false, data: null });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, data: null });
  const [calculatorModal, setCalculatorModal] = useState({ isOpen: false, discount: null });
  const [seedModalOpen, setSeedModalOpen] = useState(false);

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

  // Query params matching backend getDiscountsQuerySchema
  const queryParams = useMemo(() => {
    const p = {
      page,
      limit,
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (search.trim()) p.search = search.trim();
    if (campaignStatusFilter) p.campaign_status = campaignStatusFilter;
    if (typeFilter) p.discount_type = typeFilter;
    if (stackableFilter === "true") p.is_stackable = "true";
    if (stackableFilter === "false") p.is_stackable = "false";
    if (canSelectCompany && companyFilter) {
      p.company_id = Number(companyFilter);
    } else if (userCompanyId) {
      p.company_id = Number(userCompanyId);
    }
    return p;
  }, [
    page,
    limit,
    sortBy,
    sortOrder,
    search,
    campaignStatusFilter,
    typeFilter,
    stackableFilter,
    canSelectCompany,
    companyFilter,
    userCompanyId,
  ]);

  const {
    data: discountsResponse,
    isLoading,
    isFetching,
    refetch,
  } = useDiscounts(queryParams);

  const statsParams = useMemo(() => {
    const p = {};
    if (canSelectCompany && companyFilter) {
      p.company_id = Number(companyFilter);
    } else if (userCompanyId) {
      p.company_id = Number(userCompanyId);
    }
    return p;
  }, [canSelectCompany, companyFilter, userCompanyId]);

  const { data: statsResponse } = useDiscountStats(statsParams);

  const { data: companiesResponse } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );

  // Mutations
  const createMutation = useCreateDiscount();
  const updateMutation = useUpdateDiscount();
  const updateStatusMutation = useUpdateDiscountStatus();
  const deleteMutation = useDeleteDiscount();
  const seedDefaultsMutation = useSeedDefaultDiscounts();

  const discountsList = useMemo(() => {
    const list =
      discountsResponse?.data?.discounts ||
      discountsResponse?.discounts ||
      discountsResponse?.data ||
      [];
    return Array.isArray(list) ? list : [];
  }, [discountsResponse]);

  const rawMeta = discountsResponse?.data?.meta || discountsResponse?.meta || {};
  const totalItems = Number(rawMeta.total ?? rawMeta.totalItems ?? discountsList.length);
  const paginationMeta = {
    page: Number(rawMeta.page) || page,
    limit: Number(rawMeta.limit) || limit,
    total: totalItems,
    totalPages:
      Number(rawMeta.totalPages ?? rawMeta.total_pages) ||
      Math.max(1, Math.ceil(totalItems / limit)),
  };

  const stats = statsResponse?.data || statsResponse || {};
  const counts = {
    total: stats.totalDiscounts ?? totalItems,
    live: stats.liveCampaigns ?? stats.activeDiscounts ?? 0,
    percentage: stats.percentageDiscounts ?? 0,
    fixed: stats.fixedAmountDiscounts ?? 0,
    stackable: stats.stackableDiscounts ?? 0,
    upcoming: stats.upcomingCampaigns ?? 0,
    expired: stats.expiredCampaigns ?? 0,
    inactive: stats.inactiveDiscounts ?? 0,
  };

  // Company filter options
  const companyOptions = useMemo(() => {
    if (!canSelectCompany) return [];
    const raw =
      companiesResponse?.data ||
      companiesResponse?.companies ||
      companiesResponse ||
      [];
    const list = Array.isArray(raw) ? raw : [];
    return [
      { value: "", label: "All Companies", icon: Building },
      ...list.map((c) => ({
        value: String(c.id),
        label: c.company_name || c.companyName || c.name || `Company #${c.id}`,
        badge: c.company_code || c.companyCode || "",
        icon: Building,
      })),
    ];
  }, [canSelectCompany, companiesResponse]);

  // Filter options
  const campaignStatusOptions = useMemo(
    () => [
      { value: "", label: "All Lifecycle States" },
      { value: CAMPAIGN_STATUSES.ACTIVE, label: "Live Now", dotColor: "bg-emerald-500" },
      { value: CAMPAIGN_STATUSES.UPCOMING, label: "Scheduled", dotColor: "bg-sky-500" },
      { value: CAMPAIGN_STATUSES.EXPIRED, label: "Expired", dotColor: "bg-amber-500" },
      { value: CAMPAIGN_STATUSES.INACTIVE, label: "Paused / Inactive", dotColor: "bg-rose-500" },
    ],
    []
  );

  const typeOptions = useMemo(
    () => [
      { value: "", label: "All Offer Types" },
      { value: DISCOUNT_TYPES.PERCENTAGE, label: "Percentage (%)", badge: "%" },
      { value: DISCOUNT_TYPES.FIXED_AMOUNT, label: "Fixed Flat (₹)", badge: "₹" },
    ],
    []
  );

  const stackableOptions = useMemo(
    () => [
      { value: "", label: "All Stack Rules" },
      { value: "true", label: "Stackable Only", dotColor: "bg-primary" },
      { value: "false", label: "Exclusive Only", dotColor: "bg-base-content/40" },
    ],
    []
  );

  const sortOptions = useMemo(
    () => [
      { value: "priority", label: "Sort: Priority" },
      { value: "discount_value", label: "Sort: Offer Value" },
      { value: "discount_name", label: "Sort: Campaign Name" },
      { value: "discount_code", label: "Sort: Promo Code" },
      { value: "start_at", label: "Sort: Start Date" },
      { value: "end_at", label: "Sort: End Date" },
      { value: "created_at", label: "Sort: Created Date" },
    ],
    []
  );

  const activeFiltersCount = [
    campaignStatusFilter,
    typeFilter,
    stackableFilter,
    companyFilter,
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setCampaignStatusFilter("");
    setTypeFilter("");
    setStackableFilter("");
    setCompanyFilter("");
    setSearch("");
    setPage(1);
  };

  const handleCopyCode = (discount, customKey = null) => {
    const code = discount?.discount_code || "";
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedKey(customKey || code);
    setTimeout(() => setCopiedKey(null), 2000);
    toast.success(`Promo code "${code}" copied to clipboard!`);
  };

  const handleToggleStatus = async (discount) => {
    const nextActive = !discount.is_active;
    setStatusUpdatingId(discount.id);
    try {
      await updateStatusMutation.mutateAsync({
        id: discount.id,
        is_active: nextActive,
      });
      toast.success(
        `Campaign "${discount.discount_name}" is now ${nextActive ? "Active" : "Paused"}.`
      );
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to update discount status"));
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleSaveForm = async (payload) => {
    try {
      if (formModal.mode === "add") {
        await createMutation.mutateAsync(payload);
        toast.success(`Discount "${payload.discount_name}" created successfully!`);
      } else {
        await updateMutation.mutateAsync({ id: formModal.data.id, ...payload });
        toast.success(`Discount "${payload.discount_name}" updated successfully!`);
      }
      setFormModal({ open: false, mode: "add", data: null });
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to save discount campaign"));
    }
  };

  const handleDeleteConfirm = async (id) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Discount campaign deleted successfully.");
      setDeleteModal({ isOpen: false, data: null });
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to delete discount campaign"));
    }
  };

  const handleSeedConfirm = async (targetCompanyId) => {
    try {
      const resp = await seedDefaultsMutation.mutateAsync(
        targetCompanyId ? { company_id: targetCompanyId } : {}
      );
      const seededCount = resp?.data?.seeded_count ?? resp?.seeded_count ?? 0;
      toast.success(
        seededCount > 0
          ? `Seeded ${seededCount} demo promotional discount${seededCount === 1 ? "" : "s"}!`
          : "All 8 demo promotional discounts already exist for this company."
      );
      setSeedModalOpen(false);
      refetch();
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to seed standard discounts"));
    }
  };

  const activeCompanyScopeId = useMemo(() => {
    if (canSelectCompany && companyFilter) return Number(companyFilter);
    return userCompanyId ? Number(userCompanyId) : null;
  }, [canSelectCompany, companyFilter, userCompanyId]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        title="Discounts & Promotions Master"
        subtitle="Manage percentage & flat promo codes, max caps, scheduled campaign windows, priority stacking, and POS simulation."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Product Master", href: "/products" },
          { label: "Discounts", active: true },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="tooltip tooltip-bottom" data-tip="Refresh discounts list">
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => refetch()}
                loading={isFetching && !isLoading}
              />
            </div>

            <div
              className="tooltip tooltip-bottom"
              data-tip="Seed SUMMER10, FESTIVE15, SHIRT100, BUY2GET10, CLEARANCE20, FLAT200, KIDS5 & FABRIC50"
            >
              <Button
                variant="outline"
                size="sm"
                icon={Sparkles}
                onClick={() => setSeedModalOpen(true)}
              >
                Seed Defaults
              </Button>
            </div>

            <div className="tooltip tooltip-bottom" data-tip="Launch POS & Stacking Simulator">
              <Button
                variant="outline"
                size="sm"
                icon={Calculator}
                onClick={() => setCalculatorModal({ isOpen: true, discount: null })}
              >
                POS Simulator
              </Button>
            </div>

            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, mode: "add", data: null })}
            >
              Create Discount
            </Button>
          </div>
        }
      />

      {/* Metric KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs hover:border-primary/40 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-base-content/60 uppercase tracking-wider">
              Total Campaigns
            </span>
            <div className="w-9 h-9 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Tag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-base-content tracking-tight">
              {counts.total}
            </span>
          </div>
          <span className="text-[11px] text-base-content/55 mt-1 block">
            {counts.percentage} % Off · {counts.fixed} ₹ Flat rules
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs hover:border-emerald-500/40 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-base-content/60 uppercase tracking-wider">
              Live Now
            </span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
              {counts.live}
            </span>
          </div>
          <span className="text-[11px] text-base-content/55 mt-1 block">
            Valid right now within POS window
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs hover:border-indigo-500/40 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-base-content/60 uppercase tracking-wider">
              Stackable Rules
            </span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight">
              {counts.stackable}
            </span>
          </div>
          <span className="text-[11px] text-base-content/55 mt-1 block">
            Combinable multi-promo rules
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs hover:border-amber-500/40 transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-base-content/60 uppercase tracking-wider">
              Scheduled / Ended
            </span>
            <div className="w-9 h-9 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight">
              {counts.upcoming}
            </span>
            <span className="text-xs font-semibold text-base-content/50 ml-1.5">upcoming</span>
          </div>
          <span className="text-[11px] text-base-content/55 mt-1 block">
            {counts.expired} expired · {counts.inactive} paused
          </span>
        </div>
      </div>

      {/* Collapsible Rules & Templates Guidance */}
      <DiscountGuidanceHints defaultOpen={false} collapsible />

      {/* Search & Filter Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-xs space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px] max-w-lg" ref={searchBoxRef}>
            <div className="relative">
              <Search className="w-4 h-4 text-base-content/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by promo code, campaign name, or type (e.g. SUMMER10)..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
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
                      onClick={() => {
                        setSearch("");
                        setPage(1);
                      }}
                      className="text-base-content/40 hover:text-base-content p-0.5 rounded-full hover:bg-base-300/50 transition-colors cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="relative">
                <DiscountRecentSearches
                  isOpen={isRecentSearchesOpen}
                  items={recentSearches}
                  onSelect={(item) => {
                    const q = item.name || item.query || item;
                    setSearch(q);
                    setPage(1);
                    setIsRecentSearchesOpen(false);
                    handleAddRecentSearch(item);
                  }}
                  onClearAll={handleClearRecentSearches}
                  onRemoveItem={handleRemoveRecentItem}
                />
              </div>
            </div>
          </div>

          {/* Custom Filter Dropdowns + View Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <DiscountFilterDropdown
              label="Lifecycle State"
              value={campaignStatusFilter}
              options={campaignStatusOptions}
              onChange={(val) => {
                setCampaignStatusFilter(val);
                setPage(1);
              }}
              minWidth="min-w-[145px]"
            />

            <DiscountFilterDropdown
              label="Offer Type"
              value={typeFilter}
              options={typeOptions}
              onChange={(val) => {
                setTypeFilter(val);
                setPage(1);
              }}
              icon={Percent}
              minWidth="min-w-[135px]"
            />

            <DiscountFilterDropdown
              label="Stack Rules"
              value={stackableFilter}
              options={stackableOptions}
              onChange={(val) => {
                setStackableFilter(val);
                setPage(1);
              }}
              icon={Layers}
              minWidth="min-w-[135px]"
            />

            {canSelectCompany && companyOptions.length > 0 && (
              <DiscountFilterDropdown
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

            <DiscountFilterDropdown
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
                sortOrder === "asc" ? "Descending (High → Low)" : "Ascending (Low → High)"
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
                { id: "cards", icon: LayoutGrid, label: "Cards" },
              ]}
              activeTab={viewMode}
              onChange={setViewMode}
              variant="segmented"
              size="xs"
            />
          </div>
        </div>

        {/* Active Filter Chips */}
        {(activeFiltersCount > 0 || search.trim()) && (
          <div className="pt-2.5 border-t border-base-200 flex items-center justify-between gap-2 flex-wrap text-xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/50 mr-1">
                Active Filters:
              </span>

              {search.trim() && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>Search: &ldquo;{search}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {campaignStatusFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>State: {campaignStatusFilter}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCampaignStatusFilter("");
                      setPage(1);
                    }}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {typeFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>
                    Type: {typeFilter === DISCOUNT_TYPES.FIXED_AMOUNT ? "Fixed (₹)" : "Percentage (%)"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("");
                      setPage(1);
                    }}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {stackableFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>Stacking: {stackableFilter === "true" ? "Stackable" : "Exclusive"}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStackableFilter("");
                      setPage(1);
                    }}
                    className="p-0.5 hover:bg-primary/20 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {companyFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 font-medium">
                  <span>Company #{companyFilter}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCompanyFilter("");
                      setPage(1);
                    }}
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
        <DiscountsSkeleton viewMode={viewMode} count={limit} />
      ) : discountsList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center mx-auto">
            <Tag className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-black text-base-content">No discount campaigns found</h3>
            <p className="text-xs text-base-content/60 max-w-md mx-auto">
              {search.trim() || activeFiltersCount > 0
                ? "No promotional campaigns match your current filters. Clear filters or create a new rule."
                : "Seed demo retail promotions (SUMMER10, FESTIVE15, SHIRT100, BUY2GET10, CLEARANCE20, FLAT200, KIDS5, FABRIC50) or create a custom offer."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            {search.trim() || activeFiltersCount > 0 ? (
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                Clear All Filters
              </Button>
            ) : (
              <Button
                variant="clip-six"
                size="sm"
                icon={Sparkles}
                onClick={() => setSeedModalOpen(true)}
              >
                Seed Demo Discounts
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, mode: "add", data: null })}
            >
              Create Custom Discount
            </Button>
          </div>
        </div>
      ) : (
        <AnimatedTabContent activeTab={viewMode}>
          {viewMode === "table" ? (
            <DiscountTableView
              discounts={discountsList}
              onInspect={(d) => setDetailsModal({ isOpen: true, data: d })}
              onOpenPage={(d) => navigate(`/products/discounts/${d.id}`)}
              onEdit={(d) => setFormModal({ open: true, mode: "edit", data: d })}
              onDelete={(d) => setDeleteModal({ isOpen: true, data: d })}
              onToggleStatus={handleToggleStatus}
              onCopyCode={handleCopyCode}
              onCalculate={(d) => setCalculatorModal({ isOpen: true, discount: d })}
              copiedKey={copiedKey}
              statusUpdatingId={statusUpdatingId}
            />
          ) : (
            <DiscountCardsView
              discounts={discountsList}
              onInspect={(d) => setDetailsModal({ isOpen: true, data: d })}
              onOpenPage={(d) => navigate(`/products/discounts/${d.id}`)}
              onEdit={(d) => setFormModal({ open: true, mode: "edit", data: d })}
              onDelete={(d) => setDeleteModal({ isOpen: true, data: d })}
              onToggleStatus={handleToggleStatus}
              onCopyCode={handleCopyCode}
              onCalculate={(d) => setCalculatorModal({ isOpen: true, discount: d })}
              copiedKey={copiedKey}
              statusUpdatingId={statusUpdatingId}
            />
          )}
        </AnimatedTabContent>
      )}

      {/* Pagination */}
      {!isLoading && discountsList.length > 0 && (
        <div className="pt-2">
          <Pagination
            currentPage={paginationMeta.page}
            totalPages={paginationMeta.totalPages}
            totalItems={paginationMeta.total}
            pageSize={limit}
            onPageChange={setPage}
            onPageSizeChange={(newSize) => {
              setLimit(newSize === "All" ? 100 : Number(newSize));
              setPage(1);
            }}
            pageSizeOptions={[10, 25, 50, "All"]}
          />
        </div>
      )}

      {/* Modals */}
      <DiscountFormModal
        isOpen={formModal.open}
        mode={formModal.mode}
        initialData={formModal.data}
        onClose={() => setFormModal({ open: false, mode: "add", data: null })}
        onSubmit={handleSaveForm}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <DiscountDetailsModal
        isOpen={detailsModal.isOpen}
        discount={detailsModal.data}
        onClose={() => setDetailsModal({ isOpen: false, data: null })}
        onOpenPage={(d) => navigate(`/products/discounts/${d.id}`)}
        onEdit={(d) => setFormModal({ open: true, mode: "edit", data: d })}
        onOpenCalculator={(d) => setCalculatorModal({ isOpen: true, discount: d })}
        onCopyCode={handleCopyCode}
        copiedKey={copiedKey}
      />

      <DiscountDeleteModal
        isOpen={deleteModal.isOpen}
        discount={deleteModal.data}
        onClose={() => setDeleteModal({ isOpen: false, data: null })}
        onConfirm={handleDeleteConfirm}
        isDeleting={deleteMutation.isPending}
      />

      <DiscountCalculatorModal
        isOpen={calculatorModal.isOpen}
        initialDiscount={calculatorModal.discount}
        companyId={activeCompanyScopeId}
        onClose={() => setCalculatorModal({ isOpen: false, discount: null })}
      />

      <DiscountSeedModal
        isOpen={seedModalOpen}
        defaultCompanyId={activeCompanyScopeId}
        onClose={() => setSeedModalOpen(false)}
        onConfirm={handleSeedConfirm}
        isSeeding={seedDefaultsMutation.isPending}
      />
    </div>
  );
}
