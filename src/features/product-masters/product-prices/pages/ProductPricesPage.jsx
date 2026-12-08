import React, { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import {
  IndianRupee,
  Plus,
  Search,
  X,
  RefreshCw,
  Calculator,
  History,
  Building,
  Package,
  Tag,
  CheckCircle2,
  Percent,
  Layers,
  LayoutGrid,
  Table as TableIcon,
  ArrowUpDown,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useProducts } from "../../products/hooks/useProducts.js";
import {
  useProductPricesList,
  useTogglePriceStatusMutation,
  useDeletePriceMutation,
} from "../hooks/useProductPricesMaster.js";
import {
  ProductPricesSkeleton,
  ProductPriceFormModal,
  ProductPriceDeleteModal,
  ProductPriceResolverModal,
  ProductPriceTableView,
  ProductPriceCardsView,
} from "../components/index.js";
import {
  PRICE_TYPE_OPTIONS,
  CURRENCY_OPTIONS,
  calculateMarginPercentage,
  calculateDiscountPercentage,
  getPriceErrorMessage,
} from "../utils/priceHelper.js";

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

const SORT_OPTIONS = [
  { value: "created_at:desc", label: "Newest First" },
  { value: "created_at:asc", label: "Oldest First" },
  { value: "selling_price:desc", label: "Selling Price (High → Low)" },
  { value: "selling_price:asc", label: "Selling Price (Low → High)" },
  { value: "mrp:desc", label: "MRP (High → Low)" },
  { value: "effective_from:desc", label: "Effective From (Latest)" },
];

export default function ProductPricesPage() {
  const [searchParams] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  // Query State
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [productFilter, setProductFilter] = useState(() => searchParams.get("product_id") || "");
  const [variantFilter, setVariantFilter] = useState(() => searchParams.get("variant_id") || "");
  const [priceTypeFilter, setPriceTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  // Modals
  const [formModal, setFormModal] = useState({ isOpen: false, data: null });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, data: null });
  const [resolverOpen, setResolverOpen] = useState(false);

  const queryParams = useMemo(() => {
    const p = {
      page,
      limit: Math.min(100, Math.max(1, Number(limit) || 20)),
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (search.trim()) p.search = search.trim();
    if (canSelectCompany && companyFilter) p.company_id = companyFilter;
    else if (userCompanyId) p.company_id = String(userCompanyId);
    if (productFilter) p.product_id = productFilter;
    if (variantFilter) p.variant_id = variantFilter;
    if (priceTypeFilter) p.price_type = priceTypeFilter;
    if (statusFilter === "true" || statusFilter === "false") p.is_active = statusFilter;
    if (currencyFilter) p.currency_code = currencyFilter;
    return p;
  }, [
    page,
    limit,
    sortBy,
    sortOrder,
    search,
    canSelectCompany,
    companyFilter,
    userCompanyId,
    productFilter,
    variantFilter,
    priceTypeFilter,
    statusFilter,
    currencyFilter,
  ]);

  const {
    data: pricesResp,
    isLoading,
    isFetching,
    refetch,
  } = useProductPricesList(queryParams);

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const { data: productsResp } = useProducts({
    limit: 100,
    ...(canSelectCompany && companyFilter ? { company_id: companyFilter } : {}),
  });

  const prices = useMemo(() => extractArray(pricesResp, ["prices", "items"]), [pricesResp]);
  const totalItems = pricesResp?.meta?.total ?? pricesResp?.total ?? prices.length;
  const companies = useMemo(() => extractArray(companiesResp, ["companies"]), [companiesResp]);
  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);

  const toggleStatusMutation = useTogglePriceStatusMutation();
  const deleteMutation = useDeletePriceMutation();

  const stats = useMemo(() => {
    const activeCount = prices.filter((r) => r.is_active).length;
    const margins = prices
      .map((r) => calculateMarginPercentage(r.cost_price, r.selling_price))
      .filter((v) => v !== null)
      .map(Number);
    const discounts = prices
      .map((r) => calculateDiscountPercentage(r.mrp, r.selling_price))
      .filter((v) => v !== null && v > 0);
    const avgMargin =
      margins.length > 0
        ? (margins.reduce((a, b) => a + b, 0) / margins.length).toFixed(1)
        : "—";
    const avgDiscount =
      discounts.length > 0
        ? Math.round(discounts.reduce((a, b) => a + b, 0) / discounts.length)
        : 0;
    return { total: totalItems, activeCount, avgMargin, avgDiscount };
  }, [prices, totalItems]);

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const handleCopyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      toast.error("Copy failed");
    }
  };

  const handleToggleStatus = async (row) => {
    setTogglingId(row.id);
    try {
      await toggleStatusMutation.mutateAsync({
        id: row.id,
        is_active: !row.is_active,
        reason: `Status toggled to ${!row.is_active ? "Active" : "Inactive"} from Prices Master`,
      });
      toast.success(`Price #${row.id} ${!row.is_active ? "activated" : "paused"}`);
    } catch (err) {
      toast.error(getPriceErrorMessage(err, "Failed to toggle price status"));
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async (id) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Price rule deleted");
      setDeleteModal({ isOpen: false, data: null });
    } catch (err) {
      toast.error(getPriceErrorMessage(err, "Failed to delete price rule"));
    }
  };

  const hasFilters = Boolean(
    search ||
      companyFilter ||
      productFilter ||
      variantFilter ||
      priceTypeFilter ||
      statusFilter ||
      currencyFilter
  );

  const handleResetFilters = () => {
    setSearch("");
    setCompanyFilter("");
    setProductFilter("");
    setVariantFilter("");
    setPriceTypeFilter("");
    setStatusFilter("");
    setCurrencyFilter("");
    setPage(1);
  };

  const companyOptions = useMemo(
    () => [
      { value: "", label: "All Companies" },
      ...companies.map((c) => ({
        value: String(c.id),
        label: c.companyName || c.company_name || c.name || `Company #${c.id}`,
        badge: c.companyCode || c.company_code || "",
      })),
    ],
    [companies]
  );

  const productOptions = useMemo(
    () => [
      { value: "", label: "All Products" },
      ...products.map((p) => ({
        value: String(p.id),
        label: p.product_name || p.name || `Product #${p.id}`,
        badge: p.product_code || "",
      })),
    ],
    [products]
  );

  const tierOptions = useMemo(
    () => [
      { value: "", label: "All Tiers" },
      ...PRICE_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.value })),
    ],
    []
  );

  const currencyOptions = useMemo(
    () => [
      { value: "", label: "All Currencies" },
      ...CURRENCY_OPTIONS.map((c) => ({ value: c.value, label: c.value })),
    ],
    []
  );

  const statusOptions = [
    { value: "", label: "All Status" },
    { value: "true", label: "Active Only", dotColor: "bg-emerald-500" },
    { value: "false", label: "Paused Only", dotColor: "bg-slate-400" },
  ];

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Product Prices Master"
        subtitle="Manage retail MRP, POS checkout prices, wholesale slabs, profit margins & effective schedules."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Products", href: "/products" },
          { label: "Product Prices" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-bottom" data-tip="Simulate POS active rate lookup">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Calculator}
                onClick={() => setResolverOpen(true)}
              >
                POS Price Check
              </Button>
            </div>
            <Link to="/products/price-history">
              <Button type="button" variant="outline" size="sm" icon={History}>
                Audit Ledger
              </Button>
            </Link>
            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ isOpen: true, data: null })}
            >
              Add Price Tier
            </Button>
          </div>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Total Price Rules
            </p>
            <p className="text-2xl font-black text-base-content mt-1">{stats.total}</p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Matched catalog tiers</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Active on Page
            </p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.activeCount} / {prices.length}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Live POS eligible</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Avg Profit Margin
            </p>
            <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
              {stats.avgMargin !== "—" ? `${stats.avgMargin}%` : "—"}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Based on cost price</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 flex items-center justify-center">
            <Percent className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Avg MRP Discount
            </p>
            <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {stats.avgDiscount}%
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Selling vs MRP spread</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center">
            <Tag className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters & Toolbar */}
      <div className="p-4 rounded-3xl bg-base-100 border border-base-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-base-content/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search product, variant, SKU, or size..."
              className="input input-sm input-bordered w-full pl-9 pr-8 rounded-full bg-base-200/40 focus:bg-base-100"
            />
            {search && (
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                <div className="tooltip tooltip-left" data-tip="Clear search">
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    className="text-base-content/40 hover:text-base-content cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* View Mode & Refresh */}
          <div className="flex items-center gap-2 self-end lg:self-auto">
            <SlidingTabs
              activeTab={viewMode}
              onChange={setViewMode}
              size="xs"
              tabs={[
                { id: "table", label: "Table", icon: TableIcon },
                { id: "cards", label: "Cards", icon: LayoutGrid },
              ]}
            />
            <div className="tooltip tooltip-top" data-tip="Refresh prices">
              <button
                type="button"
                onClick={() => refetch()}
                className="btn btn-sm btn-circle btn-ghost border border-base-200"
                disabled={isFetching}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Dropdown Filter Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              value={companyFilter}
              options={companyOptions}
              onChange={(val) => {
                setCompanyFilter(val);
                setProductFilter("");
                setPage(1);
              }}
              icon={Building}
            />
          )}
          <MasterFilterDropdown
            label="Product"
            value={productFilter}
            options={productOptions}
            onChange={(val) => {
              setProductFilter(val);
              setPage(1);
            }}
            icon={Package}
          />
          <MasterFilterDropdown
            label="Tier"
            value={priceTypeFilter}
            options={tierOptions}
            onChange={(val) => {
              setPriceTypeFilter(val);
              setPage(1);
            }}
            icon={Tag}
          />
          <MasterFilterDropdown
            label="Currency"
            value={currencyFilter}
            options={currencyOptions}
            onChange={(val) => {
              setCurrencyFilter(val);
              setPage(1);
            }}
            icon={IndianRupee}
          />
          <MasterFilterDropdown
            label="Status"
            value={statusFilter}
            options={statusOptions}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            icon={Layers}
          />
          <MasterFilterDropdown
            label="Sort"
            value={`${sortBy}:${sortOrder}`}
            options={SORT_OPTIONS}
            onChange={(val) => {
              const [col, ord] = String(val || "created_at:desc").split(":");
              setSortBy(col || "created_at");
              setSortOrder(ord || "desc");
              setPage(1);
            }}
            icon={ArrowUpDown}
          />

          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <ProductPricesSkeleton viewMode={viewMode} count={6} />
      ) : prices.length === 0 ? (
        <div className="p-12 rounded-3xl bg-base-100 border border-base-200 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <IndianRupee className="w-7 h-7" />
          </div>
          <h3 className="text-base font-extrabold text-base-content">No Price Rules Found</h3>
          <p className="text-xs text-base-content/60 max-w-md mx-auto">
            {hasFilters
              ? "Try adjusting your active filters or search keywords."
              : "Create your first product price tier to configure retail MRP, POS rate, or wholesale slabs."}
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            {hasFilters && (
              <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                Clear Filters
              </Button>
            )}
            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ isOpen: true, data: null })}
            >
              Add Price Tier
            </Button>
          </div>
        </div>
      ) : (
        <AnimatedTabContent activeKey={viewMode}>
          {viewMode === "table" ? (
            <ProductPriceTableView
              prices={prices}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
              onEdit={(row) => setFormModal({ isOpen: true, data: row })}
              onDelete={(row) => setDeleteModal({ isOpen: true, data: row })}
              onToggleStatus={handleToggleStatus}
              togglingId={togglingId}
              copiedKey={copiedKey}
              onCopyText={handleCopyText}
            />
          ) : (
            <ProductPriceCardsView
              prices={prices}
              onEdit={(row) => setFormModal({ isOpen: true, data: row })}
              onDelete={(row) => setDeleteModal({ isOpen: true, data: row })}
              onToggleStatus={handleToggleStatus}
              togglingId={togglingId}
              copiedKey={copiedKey}
              onCopyText={handleCopyText}
            />
          )}
        </AnimatedTabContent>
      )}

      {/* Pagination */}
      {totalItems > 0 && (
        <Pagination
          currentPage={page}
          totalItems={totalItems}
          pageSize={limit}
          pageSizeOptions={[10, 20, 50, 100]}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(Math.min(100, Number(sz) || 20));
            setPage(1);
          }}
        />
      )}

      {/* Modals */}
      <ProductPriceFormModal
        isOpen={formModal.isOpen}
        initialData={formModal.data}
        defaultCompanyId={companyFilter}
        onClose={() => setFormModal({ isOpen: false, data: null })}
      />

      <ProductPriceDeleteModal
        isOpen={deleteModal.isOpen}
        price={deleteModal.data}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteModal({ isOpen: false, data: null })}
        onConfirm={handleConfirmDelete}
      />

      <ProductPriceResolverModal
        isOpen={resolverOpen}
        onClose={() => setResolverOpen(false)}
      />
    </div>
  );
}
