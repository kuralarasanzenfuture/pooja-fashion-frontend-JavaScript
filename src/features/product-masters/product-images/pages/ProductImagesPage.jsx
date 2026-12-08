import React, { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import {
  Images,
  ImagePlus,
  Search,
  X,
  RefreshCw,
  Building,
  Package,
  Layers,
  Star,
  CheckCircle2,
  HardDrive,
  LayoutGrid,
  Table as TableIcon,
  ArrowUpDown,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import ImageViewerModal from "../../../../common/components/ui/ImageViewerModal.jsx";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import {
  useProductImagesList,
  useToggleImageStatusMutation,
  useSetPrimaryImageMutation,
  useReorderImagesMutation,
  useDeleteImageMutation,
} from "../hooks/useProductImages.js";
import {
  ProductImagesSkeleton,
  ProductImageUploadModal,
  ProductImageEditModal,
  ProductImageDeleteModal,
  ProductImageCardsView,
  ProductImageTableView,
} from "../components/index.js";
import {
  normalizeVariantImageUrl,
  formatFileSize,
  formatDimensions,
  getImageErrorMessage,
} from "../utils/imageHelper.js";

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
  { value: "display_order:asc", label: "Display Order (0 → 9)" },
  { value: "created_at:desc", label: "Newest Uploads" },
  { value: "created_at:asc", label: "Oldest Uploads" },
  { value: "is_primary:desc", label: "Cover Photos First" },
  { value: "product_id:asc", label: "Product ID" },
];

export default function ProductImagesPage() {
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
  const [primaryFilter, setPrimaryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("display_order");
  const [sortOrder, setSortOrder] = useState("asc");
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "table"
  const [togglingId, setTogglingId] = useState(null);
  const [settingPrimaryId, setSettingPrimaryId] = useState(null);

  // Modals
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editModal, setEditModal] = useState({ isOpen: false, data: null });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, data: null });
  const [viewer, setViewer] = useState({ isOpen: false, src: "", title: "", subtitle: "" });

  // Backend uses camelCase sortBy & sortOrder
  const queryParams = useMemo(() => {
    const p = {
      page,
      limit: Math.min(100, Math.max(1, Number(limit) || 20)),
      sortBy,
      sortOrder,
    };
    if (search.trim()) p.search = search.trim();
    if (canSelectCompany && companyFilter) p.company_id = companyFilter;
    else if (userCompanyId) p.company_id = String(userCompanyId);
    if (productFilter) p.product_id = productFilter;
    if (variantFilter) p.variant_id = variantFilter;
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
    primaryFilter,
    statusFilter,
  ]);

  const { data: imagesResp, isLoading, isFetching, refetch } = useProductImagesList(queryParams);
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

  const images = useMemo(() => extractArray(imagesResp, ["images", "items"]), [imagesResp]);
  const totalItems = imagesResp?.meta?.total ?? imagesResp?.total ?? images.length;
  const companies = useMemo(() => extractArray(companiesResp, ["companies"]), [companiesResp]);
  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);

  const toggleStatusMutation = useToggleImageStatusMutation();
  const setPrimaryMutation = useSetPrimaryImageMutation();
  const reorderMutation = useReorderImagesMutation();
  const deleteMutation = useDeleteImageMutation();

  const stats = useMemo(() => {
    const activeCount = images.filter((i) => i.is_active).length;
    const primaryCount = images.filter((i) => i.is_primary).length;
    const totalBytes = images.reduce((acc, i) => acc + (Number(i.file_size) || 0), 0);
    return { total: totalItems, activeCount, primaryCount, totalBytes };
  }, [images, totalItems]);

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const handleOpenViewer = (row) => {
    const src = normalizeVariantImageUrl(row.image_url);
    if (!src) {
      toast.error("Image URL is unavailable");
      return;
    }
    setViewer({
      isOpen: true,
      src,
      title: row.product?.name || row.alt_text || `Image #${row.id}`,
      subtitle: [
        row.variant?.name || (row.variant_id ? `Variant #${row.variant_id}` : "General Product"),
        formatDimensions(row.width, row.height),
        formatFileSize(row.file_size),
      ]
        .filter((s) => s && s !== "—")
        .join(" · "),
    });
  };

  const handleToggleStatus = async (row) => {
    setTogglingId(row.id);
    try {
      await toggleStatusMutation.mutateAsync({ id: row.id, is_active: !row.is_active });
      toast.success(`Photo #${row.id} ${!row.is_active ? "published" : "hidden"}`);
    } catch (err) {
      toast.error(getImageErrorMessage(err, "Failed to update photo status"));
    } finally {
      setTogglingId(null);
    }
  };

  const handleSetPrimary = async (row) => {
    setSettingPrimaryId(row.id);
    try {
      await setPrimaryMutation.mutateAsync(row.id);
      toast.success("Cover photo updated");
    } catch (err) {
      toast.error(getImageErrorMessage(err, "Failed to set cover photo"));
    } finally {
      setSettingPrimaryId(null);
    }
  };

  const handleMoveOrder = async (index, dir) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const current = images[index];
    const sibling = images[targetIdx];
    const orderA = Number(current.display_order ?? index);
    const orderB = Number(sibling.display_order ?? targetIdx);

    const newOrderA = orderA === orderB ? targetIdx : orderB;
    const newOrderB = orderA === orderB ? index : orderA;

    try {
      await reorderMutation.mutateAsync([
        { id: current.id, display_order: newOrderA },
        { id: sibling.id, display_order: newOrderB },
      ]);
      toast.success("Display order updated");
    } catch (err) {
      toast.error(getImageErrorMessage(err, "Failed to reorder photos"));
    }
  };

  const handleConfirmDelete = async (id) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Product photo deleted");
      setDeleteModal({ isOpen: false, data: null });
    } catch (err) {
      toast.error(getImageErrorMessage(err, "Failed to delete photo"));
    }
  };

  const hasFilters = Boolean(
    search || companyFilter || productFilter || variantFilter || primaryFilter || statusFilter
  );

  const handleResetFilters = () => {
    setSearch("");
    setCompanyFilter("");
    setProductFilter("");
    setVariantFilter("");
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

  const primaryOptions = [
    { value: "", label: "All Photos" },
    { value: "true", label: "Cover Photos Only", dotColor: "bg-amber-500" },
    { value: "false", label: "Secondary Gallery Only", dotColor: "bg-slate-400" },
  ];

  const statusOptions = [
    { value: "", label: "All Status" },
    { value: "true", label: "Visible Only", dotColor: "bg-emerald-500" },
    { value: "false", label: "Hidden Only", dotColor: "bg-slate-400" },
  ];

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Product Images Gallery Master"
        subtitle="Manage high-resolution product studio photos, variant colorways, cover selection & gallery display order."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Products", href: "/products" },
          { label: "Product Images" },
        ]}
        actions={
          <Button
            type="button"
            variant="clip-six"
            size="sm"
            icon={ImagePlus}
            onClick={() => setUploadOpen(true)}
          >
            Upload Photos
          </Button>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Total Photos
            </p>
            <p className="text-2xl font-black text-base-content mt-1">{stats.total}</p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Indexed media assets</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <Images className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Cover Photos (Page)
            </p>
            <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {stats.primaryCount}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Primary catalog thumbnails</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center">
            <Star className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Published Photos
            </p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.activeCount} / {images.length}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Active on current page</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Page Footprint
            </p>
            <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
              {formatFileSize(stats.totalBytes)}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Combined file size</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 flex items-center justify-center">
            <HardDrive className="w-5 h-5" />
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
              placeholder="Search filename, alt caption, product or SKU..."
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
            <SlidingTabs
              activeTab={viewMode}
              onChange={setViewMode}
              size="xs"
              tabs={[
                { id: "cards", label: "Gallery", icon: LayoutGrid },
                { id: "table", label: "Table", icon: TableIcon },
              ]}
            />
            <div className="tooltip tooltip-top" data-tip="Refresh gallery">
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
            icon={Layers}
          />
          <MasterFilterDropdown
            label="Sort"
            value={`${sortBy}:${sortOrder}`}
            options={SORT_OPTIONS}
            onChange={(val) => {
              const [col, ord] = String(val || "display_order:asc").split(":");
              setSortBy(col || "display_order");
              setSortOrder(ord || "asc");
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
        <ProductImagesSkeleton viewMode={viewMode} count={8} />
      ) : images.length === 0 ? (
        <div className="p-12 rounded-3xl bg-base-100 border border-base-200 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Images className="w-7 h-7" />
          </div>
          <h3 className="text-base font-extrabold text-base-content">No Product Photos Found</h3>
          <p className="text-xs text-base-content/60 max-w-md mx-auto">
            {hasFilters
              ? "Try adjusting your active search or filter criteria."
              : "Upload high-resolution photos for your sarees, suits, fabrics, and color variants."}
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
              icon={ImagePlus}
              onClick={() => setUploadOpen(true)}
            >
              Upload Photos
            </Button>
          </div>
        </div>
      ) : (
        <AnimatedTabContent activeKey={viewMode}>
          {viewMode === "cards" ? (
            <ProductImageCardsView
              images={images}
              onPreview={handleOpenViewer}
              onEdit={(row) => setEditModal({ isOpen: true, data: row })}
              onDelete={(row) => setDeleteModal({ isOpen: true, data: row })}
              onToggleStatus={handleToggleStatus}
              onSetPrimary={handleSetPrimary}
              onMoveOrder={handleMoveOrder}
              togglingId={togglingId}
              settingPrimaryId={settingPrimaryId}
              reordering={reorderMutation.isPending}
            />
          ) : (
            <ProductImageTableView
              images={images}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
              onPreview={handleOpenViewer}
              onEdit={(row) => setEditModal({ isOpen: true, data: row })}
              onDelete={(row) => setDeleteModal({ isOpen: true, data: row })}
              onToggleStatus={handleToggleStatus}
              onSetPrimary={handleSetPrimary}
              onMoveOrder={handleMoveOrder}
              togglingId={togglingId}
              settingPrimaryId={settingPrimaryId}
              reordering={reorderMutation.isPending}
            />
          )}
        </AnimatedTabContent>
      )}

      {totalItems > 0 && (
        <Pagination
          currentPage={page}
          totalItems={totalItems}
          pageSize={limit}
          pageSizeOptions={[12, 20, 40, 100]}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setLimit(Math.min(100, Number(sz) || 20));
            setPage(1);
          }}
        />
      )}

      {/* Modals */}
      <ProductImageUploadModal
        isOpen={uploadOpen}
        defaultCompanyId={companyFilter}
        defaultProductId={productFilter}
        defaultVariantId={variantFilter}
        onClose={() => setUploadOpen(false)}
      />

      <ProductImageEditModal
        isOpen={editModal.isOpen}
        image={editModal.data}
        onClose={() => setEditModal({ isOpen: false, data: null })}
      />

      <ProductImageDeleteModal
        isOpen={deleteModal.isOpen}
        image={deleteModal.data}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteModal({ isOpen: false, data: null })}
        onConfirm={handleConfirmDelete}
      />

      <ImageViewerModal
        isOpen={viewer.isOpen}
        src={viewer.src}
        title={viewer.title}
        subtitle={viewer.subtitle}
        onClose={() => setViewer({ isOpen: false, src: "", title: "", subtitle: "" })}
      />
    </div>
  );
}
