import React, { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import {
  Tag,
  Plus,
  Layers,
  Calculator,
  Search,
  X,
  RefreshCw,
  Building,
  Package,
  Star,
  CheckCircle2,
  GitBranch,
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
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import { useAllDiscounts } from "../../discounts/hooks/useDiscounts.js";
import {
  useProductDiscounts,
  useProductDiscountStats,
  useToggleProductDiscountStatus,
  useSetPrimaryProductDiscount,
  useDeleteProductDiscount,
} from "../hooks/useProductDiscounts.js";
import {
  ProductDiscountsSkeleton,
  ProductDiscountFormModal,
  ProductDiscountBulkAssignModal,
  ProductDiscountResolverModal,
  ProductDiscountDeleteModal,
  ProductDiscountTableView,
  ProductDiscountCardsView,
} from "../components/index.js";
import { getDiscountErrorMessage } from "../utils/productDiscountHelper.js";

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
  { value: "id:desc", label: "Newest Mappings" },
  { value: "priority:desc", label: "Highest Priority" },
  { value: "is_primary:desc", label: "Primary First" },
  { value: "product_name:asc", label: "Product Name (A → Z)" },
  { value: "discount_code:asc", label: "Discount Code (A → Z)" },
  { value: "created_at:desc", label: "Created Date (Latest)" },
];

export default function ProductDiscountsPage() {
  const [searchParams] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [productFilter, setProductFilter] = useState(() => searchParams.get("product_id") || "");
  const [variantFilter, setVariantFilter] = useState(() => searchParams.get("variant_id") || "");
  const [discountFilter, setDiscountFilter] = useState(() => searchParams.get("discount_id") || "");
  const [scopeFilter, setScopeFilter] = useState(""); // "" | "product" | "variant"
  const [primaryFilter, setPrimaryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("id");
  const [sortOrder, setSortOrder] = useState("desc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [settingPrimaryId, setSettingPrimaryId] = useState(null);

  // Modals
  const [formModal, setFormModal] = useState({ isOpen: false, data: null });
  const [bulkOpen, setBulkOpen] = useState(false);
  const [resolverOpen, setResolverOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, data: null });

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
    else if (scopeFilter === "product") p.variant_id = "null";
    if (discountFilter) p.discount_id = discountFilter;
    if (primaryFilter === "true" || primaryFilter === "false") p.is_primary = primaryFilter;
    if (statusFilter === "true" || statusFilter === "false") p.is_active = statusFilter;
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
    scopeFilter,
    discountFilter,
    primaryFilter,
    statusFilter,
  ]);

  const statsParams = useMemo(() => {
    const p = {};
    if (canSelectCompany && companyFilter) p.company_id = companyFilter;
    else if (userCompanyId) p.company_id = String(userCompanyId);
    return p;
  }, [canSelectCompany, companyFilter, userCompanyId]);

  const {
    data: listResp,
    isLoading,
    isFetching,
    refetch,
  } = useProductDiscounts(queryParams);
  const { data: statsResp } = useProductDiscountStats(statsParams);

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const { data: productsResp } = useProducts({
    limit: 100,
    ...(canSelectCompany && companyFilter ? { company_id: companyFilter } : {}),
  });
  const { data: variantsResp } = useProductVariants(
    {
      limit: 100,
      ...(canSelectCompany && companyFilter ? { company_id: companyFilter } : {}),
      ...(productFilter ? { product_id: productFilter } : {}),
    },
    { enabled: Boolean(productFilter) }
  );
  const { data: discountsResp } = useAllDiscounts({
    ...(canSelectCompany && companyFilter ? { company_id: companyFilter } : {}),
  });

  const rawMappings = useMemo(
    () => extractArray(listResp, ["product_discounts", "items"]),
    [listResp]
  );

  // If Variant Override Only is requested without picking a specific variant ID, filter client-side
  const mappings = useMemo(() => {
    if (!variantFilter && scopeFilter === "variant") {
      return rawMappings.filter((m) => Boolean(m.variant_id));
    }
    return rawMappings;
  }, [rawMappings, variantFilter, scopeFilter]);

  const rawMeta = listResp?.meta || listResp?.pagination || {};
  const totalItems = Number(rawMeta.total ?? mappings.length);
  const stats = statsResp?.data || statsResp || {};

  const companies = useMemo(() => extractArray(companiesResp, ["companies"]), [companiesResp]);
  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);
  const discounts = useMemo(
    () => extractArray(discountsResp, ["discounts", "items"]),
    [discountsResp]
  );

  const toggleStatusMutation = useToggleProductDiscountStatus();
  const setPrimaryMutation = useSetPrimaryProductDiscount();
  const deleteMutation = useDeleteProductDiscount();

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const handleCopyText = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
      toast.success(`Copied "${text}"`);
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
      });
      toast.success(
        `${row.discount_code} on ${row.product_name || `#${row.product_id}`} ${
          !row.is_active ? "activated" : "paused"
        }`
      );
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to update mapping status"));
    } finally {
      setTogglingId(null);
    }
  };

  const handleSetPrimary = async (row) => {
    setSettingPrimaryId(row.id);
    try {
      await setPrimaryMutation.mutateAsync(row.id);
      toast.success(`${row.discount_code} promoted as Primary discount`);
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to set primary discount"));
    } finally {
      setSettingPrimaryId(null);
    }
  };

  const handleConfirmDelete = async (id) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Product discount mapping removed");
      setDeleteModal({ isOpen: false, data: null });
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to remove mapping"));
    }
  };

  const hasFilters = Boolean(
    search ||
      companyFilter ||
      productFilter ||
      variantFilter ||
      discountFilter ||
      scopeFilter ||
      primaryFilter ||
      statusFilter
  );

  const handleResetFilters = () => {
    setSearch("");
    setCompanyFilter("");
    setProductFilter("");
    setVariantFilter("");
    setDiscountFilter("");
    setScopeFilter("");
    setPrimaryFilter("");
    setStatusFilter("");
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

  const variantOptions = useMemo(
    () => [
      { value: "", label: "All Variants" },
      ...variants.map((v) => ({
        value: String(v.id),
        label: v.variant_name || v.name || v.sku || `Variant #${v.id}`,
        badge: v.sku || "",
      })),
    ],
    [variants]
  );

  const discountOptions = useMemo(
    () => [
      { value: "", label: "All Campaigns" },
      ...discounts.map((d) => ({
        value: String(d.id),
        label: d.discount_name || d.discount_code,
        badge: d.discount_code,
      })),
    ],
    [discounts]
  );

  const scopeOptions = [
    { value: "", label: "All Scopes" },
    { value: "product", label: "Product-Wide Only", dotColor: "bg-purple-500" },
    { value: "variant", label: "Variant Override Only", dotColor: "bg-indigo-500" },
  ];

  const primaryOptions = [
    { value: "", label: "All Priority Levels" },
    { value: "true", label: "Primary Only", dotColor: "bg-amber-500" },
    { value: "false", label: "Non-Primary Only", dotColor: "bg-slate-400" },
  ];

  const statusOptions = [
    { value: "", label: "All Status" },
    { value: "true", label: "Active Only", dotColor: "bg-emerald-500" },
    { value: "false", label: "Paused Only", dotColor: "bg-slate-400" },
  ];

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Product Discounts Mapping"
        subtitle="Assign promotional discount campaigns to individual products or variant SKUs, control priority & test POS resolution."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Products", href: "/products" },
          { label: "Discounts", href: "/products/discounts" },
          { label: "Product Discounts" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-bottom" data-tip="Refresh mappings">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => refetch()}
                loading={isFetching && !isLoading}
              />
            </div>

            <div className="tooltip tooltip-bottom" data-tip="Test winning discount at POS">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Calculator}
                onClick={() => setResolverOpen(true)}
              >
                POS Resolver
              </Button>
            </div>

            <div className="tooltip tooltip-bottom" data-tip="Assign campaign to multiple products">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Layers}
                onClick={() => setBulkOpen(true)}
              >
                Bulk Assign
              </Button>
            </div>

            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ isOpen: true, data: null })}
            >
              Assign Discount
            </Button>
          </div>
        }
      />

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Total Mappings
            </p>
            <p className="text-2xl font-black text-base-content mt-1">
              {stats.total ?? totalItems}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">
              {stats.inactive ?? 0} paused rules
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <Tag className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Active & Primary
            </p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.active ?? 0}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">
              {stats.primary_mappings ?? 0} marked Primary
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Product vs Variant
            </p>
            <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
              {stats.product_level_mappings ?? 0} / {stats.variant_level_mappings ?? 0}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">
              Product-wide / Variant overrides
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 flex items-center justify-center">
            <GitBranch className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Catalog Coverage
            </p>
            <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {stats.unique_products ?? 0} Products
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">
              Across {stats.unique_discounts ?? 0} campaigns
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center">
            <Star className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters & Toolbar */}
      <div className="p-4 rounded-3xl bg-base-100 border border-base-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-base-content/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search product name/code, promo code, variant..."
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

          <div className="flex items-center gap-2 self-end lg:self-auto">
            <Link
              to="/products/discounts"
              className="text-xs font-bold text-primary hover:underline mr-2"
            >
              Manage Campaigns →
            </Link>
            <SlidingTabs
              activeTab={viewMode}
              onChange={setViewMode}
              size="xs"
              tabs={[
                { id: "table", label: "Table", icon: TableIcon },
                { id: "cards", label: "Cards", icon: LayoutGrid },
              ]}
            />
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
                setVariantFilter("");
                setDiscountFilter("");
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
              setVariantFilter("");
              setPage(1);
            }}
            icon={Package}
          />
          {productFilter && (
            <MasterFilterDropdown
              label="Variant"
              value={variantFilter}
              options={variantOptions}
              onChange={(val) => {
                setVariantFilter(val);
                setPage(1);
              }}
              icon={Layers}
            />
          )}
          <MasterFilterDropdown
            label="Campaign"
            value={discountFilter}
            options={discountOptions}
            onChange={(val) => {
              setDiscountFilter(val);
              setPage(1);
            }}
            icon={Tag}
          />
          <MasterFilterDropdown
            label="Scope"
            value={scopeFilter}
            options={scopeOptions}
            onChange={(val) => {
              setScopeFilter(val);
              if (val === "product") setVariantFilter("");
              setPage(1);
            }}
            icon={GitBranch}
          />
          <MasterFilterDropdown
            label="Priority"
            value={primaryFilter}
            options={primaryOptions}
            onChange={(val) => {
              setPrimaryFilter(val);
              setPage(1);
            }}
            icon={Star}
          />
          <MasterFilterDropdown
            label="Status"
            value={statusFilter}
            options={statusOptions}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            icon={CheckCircle2}
          />
          <MasterFilterDropdown
            label="Sort"
            value={`${sortBy}:${sortOrder}`}
            options={SORT_OPTIONS}
            onChange={(val) => {
              const [col, ord] = String(val || "id:desc").split(":");
              setSortBy(col || "id");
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
        <ProductDiscountsSkeleton viewMode={viewMode} count={6} />
      ) : mappings.length === 0 ? (
        <div className="p-12 rounded-3xl bg-base-100 border border-dashed border-base-300 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Tag className="w-7 h-7" />
          </div>
          <h3 className="text-base font-extrabold text-base-content">
            No Product Discount Mappings Found
          </h3>
          <p className="text-xs text-base-content/60 max-w-md mx-auto">
            {hasFilters
              ? "Try adjusting your active filters or search keywords."
              : "Assign discount campaigns individually per product or colorway variant, or bulk assign across multiple products at once."}
          </p>
          <div className="pt-2 flex items-center justify-center gap-2 flex-wrap">
            {hasFilters && (
              <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                Clear Filters
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={Layers}
              onClick={() => setBulkOpen(true)}
            >
              Bulk Assign
            </Button>
            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ isOpen: true, data: null })}
            >
              Assign Discount
            </Button>
          </div>
        </div>
      ) : (
        <AnimatedTabContent activeKey={viewMode}>
          {viewMode === "table" ? (
            <ProductDiscountTableView
              mappings={mappings}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
              onEdit={(row) => setFormModal({ isOpen: true, data: row })}
              onDelete={(row) => setDeleteModal({ isOpen: true, data: row })}
              onToggleStatus={handleToggleStatus}
              onSetPrimary={handleSetPrimary}
              togglingId={togglingId}
              settingPrimaryId={settingPrimaryId}
              copiedKey={copiedKey}
              onCopyText={handleCopyText}
            />
          ) : (
            <ProductDiscountCardsView
              mappings={mappings}
              onEdit={(row) => setFormModal({ isOpen: true, data: row })}
              onDelete={(row) => setDeleteModal({ isOpen: true, data: row })}
              onToggleStatus={handleToggleStatus}
              onSetPrimary={handleSetPrimary}
              togglingId={togglingId}
              settingPrimaryId={settingPrimaryId}
              copiedKey={copiedKey}
              onCopyText={handleCopyText}
            />
          )}
        </AnimatedTabContent>
      )}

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
      <ProductDiscountFormModal
        isOpen={formModal.isOpen}
        initialData={formModal.data}
        defaultCompanyId={companyFilter}
        defaultProductId={productFilter}
        defaultVariantId={variantFilter}
        defaultDiscountId={discountFilter}
        onClose={() => setFormModal({ isOpen: false, data: null })}
      />

      <ProductDiscountBulkAssignModal
        isOpen={bulkOpen}
        defaultCompanyId={companyFilter}
        defaultDiscountId={discountFilter}
        onClose={() => setBulkOpen(false)}
      />

      <ProductDiscountResolverModal
        isOpen={resolverOpen}
        defaultCompanyId={companyFilter}
        defaultProductId={productFilter}
        defaultVariantId={variantFilter}
        onClose={() => setResolverOpen(false)}
      />

      <ProductDiscountDeleteModal
        isOpen={deleteModal.isOpen}
        mapping={deleteModal.data}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteModal({ isOpen: false, data: null })}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

