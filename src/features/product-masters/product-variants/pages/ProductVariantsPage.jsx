import { useState, useMemo, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import { syncVariantMedia } from "../services/variantService.js";
import {
  Layers,
  Plus,
  RefreshCw,
  Search,
  ScanBarcode,
  DollarSign,
  Palette,
  Building,
  Package,
  ArrowUpDown,
  X,
  LayoutGrid,
  Table as TableIcon,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  AlertCircle,
  Tag,
  Calendar,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import ImageViewerModal from "../../../../common/components/ui/ImageViewerModal.jsx";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useAllColors } from "../../colors/hooks/useColors.js";
import { useAllMaterials } from "../../materials/hooks/useMaterials.js";
import { useAllSizeGroups } from "../../size_groups/hooks/useSizeGroups.js";
import {
  useProductVariants,
  useCreateProductVariant,
  useUpdateProductVariant,
  useUpdateProductVariantStatus,
  useDeleteProductVariant,
  useAutoGenerateBarcode,
  useScanBarcodeLookup,
} from "../hooks/useProductVariants.js";
import {
  VariantTableView,
  VariantCardsView,
  VariantFormModal,
  VariantDetailsModal,
  VariantDeleteModal,
  VariantFilterDropdown,
  VariantRecentSearches,
  VariantsSkeleton,
  BarcodePreviewBadge,
} from "../components/index.js";
import { formatCurrency, formatStockQty } from "../utils/variantHelper.js";

const RECENT_SEARCH_KEY = "pooja_fashion_variant_recent_searches_v1";

const extractArray = (resp, keys = []) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  for (const k of keys) {
    if (Array.isArray(resp?.[k])) return resp[k];
    if (Array.isArray(resp?.data?.[k])) return resp.data[k];
  }
  if (Array.isArray(resp?.data?.items)) return resp.data.items;
  if (Array.isArray(resp?.data?.rows)) return resp.data.rows;
  return [];
};

export default function ProductVariantsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  // Query state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [productFilter, setProductFilter] = useState(() => searchParams.get("product_id") || "");
  const [colorFilter, setColorFilter] = useState("");
  const [materialFilter, setMaterialFilter] = useState("");
  const [sizeGroupFilter, setSizeGroupFilter] = useState("");
  const [barcodeFilter, setBarcodeFilter] = useState("");
  const [priceFilter, setPriceFilter] = useState("");
  const [stockFilter, setStockFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);

  // Recent searches
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = localStorage.getItem(RECENT_SEARCH_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modals & Scanner state
  const [formModal, setFormModal] = useState({ open: false, mode: "add", data: null });
  const [detailsModal, setDetailsModal] = useState({ open: false, data: null });
  const [toDelete, setToDelete] = useState(null);
  const [imageViewer, setImageViewer] = useState({ isOpen: false, src: "", title: "" });
  const [scanOpen, setScanOpen] = useState(false);
  const [scanInput, setScanInput] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [isSavingVariant, setIsSavingVariant] = useState(false);
  const searchTimeoutRef = useRef(null);

  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(searchTimeoutRef.current);
  }, [search]);

  const effectiveCompanyId = companyFilter || userCompanyId || "";

  // Reference options
  const { data: companiesResp } = useCompanies({ limit: 100, status: "active" }, { enabled: canSelectCompany });
  const companies = useMemo(() => extractArray(companiesResp, ["companies"]), [companiesResp]);

  const { data: productsResp } = useProducts({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
  });
  const products = useMemo(() => extractArray(productsResp, ["products"]), [productsResp]);

  const { data: colorsResp } = useAllColors({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
  });
  const colors = useMemo(() => extractArray(colorsResp, ["colors"]), [colorsResp]);

  const { data: materialsResp } = useAllMaterials({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
  });
  const materials = useMemo(() => extractArray(materialsResp, ["materials"]), [materialsResp]);

  const { data: sizeGroupsResp } = useAllSizeGroups({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
  });
  const sizeGroups = useMemo(() => extractArray(sizeGroupsResp, ["size_groups", "sizeGroups"]), [sizeGroupsResp]);

  // Main Query
  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch || undefined,
      company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
      product_id: productFilter ? Number(productFilter) : undefined,
      color_id: colorFilter ? Number(colorFilter) : undefined,
      material_id: materialFilter ? Number(materialFilter) : undefined,
      size_group_id: sizeGroupFilter ? Number(sizeGroupFilter) : undefined,
      has_barcode: barcodeFilter === "yes" ? "true" : barcodeFilter === "no" ? "false" : undefined,
      has_price: priceFilter === "yes" ? "true" : priceFilter === "no" ? "false" : undefined,
      stock_status: stockFilter || undefined,
      is_active: statusFilter === "active" ? "true" : statusFilter === "inactive" ? "false" : undefined,
      sortBy,
      sortOrder,
    }),
    [
      page,
      limit,
      debouncedSearch,
      effectiveCompanyId,
      productFilter,
      colorFilter,
      materialFilter,
      sizeGroupFilter,
      barcodeFilter,
      priceFilter,
      stockFilter,
      statusFilter,
      sortBy,
      sortOrder,
    ]
  );

  const { data: variantsResp, isLoading, isFetching, refetch } = useProductVariants(queryParams);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);
  const pagination = variantsResp?.meta || variantsResp?.pagination || {
    page,
    limit,
    total: variants.length,
    totalPages: 1,
  };

  // Mutations
  const createMutation = useCreateProductVariant();
  const updateMutation = useUpdateProductVariant();
  const statusMutation = useUpdateProductVariantStatus();
  const deleteMutation = useDeleteProductVariant();
  const autoGenBarcodeMutation = useAutoGenerateBarcode();
  const scanLookupMutation = useScanBarcodeLookup();

  // Stats
  const stats = useMemo(() => {
    const barcoded = variants.filter((v) => Boolean(v.primary_barcode)).length;
    const pricedList = variants
      .map((v) => v.active_retail_price)
      .filter((p) => p !== null && p !== undefined);
    const avgPrice =
      pricedList.length > 0
        ? pricedList.reduce((acc, val) => acc + Number(val), 0) / pricedList.length
        : null;
    const totalSkus = variants.reduce(
      (sum, v) => sum + Number(v.items_count ?? (Array.isArray(v.items) ? v.items.length : 0)),
      0
    );
    const totalAvailableStock = variants.reduce(
      (sum, v) => sum + Number(v.stock_available ?? 0),
      0
    );
    const lowStockCount = variants.filter(
      (v) => v.track_stock !== false && Number(v.stock_available ?? 0) > 0 && Number(v.stock_available ?? 0) <= 10
    ).length;
    const outOfStockCount = variants.filter(
      (v) => v.track_stock !== false && Number(v.stock_available ?? 0) <= 0
    ).length;
    return {
      total: pagination.total ?? variants.length,
      barcoded,
      missingBarcodes: variants.length - barcoded,
      pricedCount: pricedList.length,
      avgPrice,
      totalSkus,
      totalAvailableStock,
      lowStockCount,
      outOfStockCount,
    };
  }, [variants, pagination.total]);

  const handleSaveRecentSearch = (term) => {
    const clean = term.trim();
    if (!clean) return;
    const updated = [clean, ...recentSearches.filter((t) => t !== clean)].slice(0, 6);
    setRecentSearches(updated);
    try {
      localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const handleCopy = (text, key) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    toast.success(`Copied ${text}`);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  const handleFormSubmit = async (payload, media = null) => {
    setIsSavingVariant(true);
    try {
      const hasMediaChanges =
        Boolean(media?.images?.length) || Boolean(media?.removedImageIds?.length);

      if (formModal.mode === "edit" && formModal.data?.id) {
        const res = await updateMutation.mutateAsync({ id: formModal.data.id, data: payload });
        const updated = res?.data || res || formModal.data;
        if (hasMediaChanges) {
          await syncVariantMedia({
            companyId: updated.company_id || formModal.data.company_id,
            productId: updated.product_id || formModal.data.product_id,
            variantId: formModal.data.id,
            images: media?.images || [],
            removedImageIds: media?.removedImageIds || [],
          });
          queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
          queryClient.invalidateQueries({ queryKey: queryKeys.productImages.all });
        }
        toast.success(
          hasMediaChanges
            ? "Variant & colorway gallery updated successfully."
            : "Variant updated successfully."
        );
      } else {
        const res = await createMutation.mutateAsync(payload);
        const created = res?.data || res;
        if (created?.id && media?.images?.length > 0) {
          await syncVariantMedia({
            companyId: created.company_id || payload.company_id,
            productId: created.product_id || payload.product_id,
            variantId: created.id,
            images: media.images,
          });
          queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
          queryClient.invalidateQueries({ queryKey: queryKeys.productImages.all });
        }
        toast.success(
          `Variant created with automatic SKU matrix, GS1 barcode${
            created?.primary_barcode ? ` (${created.primary_barcode})` : ""
          }${media?.images?.length ? ` & ${media.images.length} photo(s)` : ""}!`
        );
      }
      setFormModal({ open: false, mode: "add", data: null });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save variant.");
    } finally {
      setIsSavingVariant(false);
    }
  };

  const handleToggleStatus = async (variant) => {
    try {
      const next = !variant.is_active;
      await statusMutation.mutateAsync({ id: variant.id, is_active: next });
      toast.success(`Variant ${next ? "activated" : "deactivated"}.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to toggle variant status.");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!toDelete) return;
    try {
      await deleteMutation.mutateAsync(toDelete.id);
      toast.success("Variant deleted successfully.");
      setToDelete(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Cannot delete variant with recorded pricing history.");
    }
  };

  const handleSingleAutoBarcode = async (variant) => {
    try {
      const res = await autoGenBarcodeMutation.mutateAsync({
        company_id: variant.company_id,
        product_id: variant.product_id,
        variant_id: variant.id,
        barcode_type: "INTERNAL",
        is_primary: true,
      });
      const bc = res?.data?.barcode || res?.barcode || "";
      toast.success(`Backend generated GS1 barcode: ${bc}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to generate barcode.");
    }
  };

  const handleBulkAutoGenerateBarcodes = async () => {
    try {
      const compId = effectiveCompanyId || variants[0]?.company_id || 1;
      const res = await autoGenBarcodeMutation.mutateAsync({
        company_id: Number(compId),
        product_id: productFilter ? Number(productFilter) : undefined,
        barcode_type: "INTERNAL",
      });
      const data = res?.data || res;
      toast.success(
        data?.generated_count > 0
          ? `Generated ${data.generated_count} automatic GS1 barcode(s) on backend.`
          : "All variants already have POS barcodes assigned."
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Bulk barcode auto-generation failed.");
    }
  };

  const handleScanLookup = async (e) => {
    e.preventDefault();
    const code = scanInput.trim();
    if (!code) return;
    const compId = Number(effectiveCompanyId || variants[0]?.company_id || companies[0]?.id || 1);
    setScanResult(null);
    try {
      const res = await scanLookupMutation.mutateAsync({ companyId: compId, barcode: code });
      setScanResult({ found: true, item: res?.data || res });
    } catch (err) {
      setScanResult({
        found: false,
        error: err?.response?.data?.message || `No variant registered for barcode "${code}"`,
      });
    }
  };

  const hasFilters = Boolean(
    search ||
      companyFilter ||
      productFilter ||
      colorFilter ||
      materialFilter ||
      sizeGroupFilter ||
      barcodeFilter ||
      priceFilter ||
      stockFilter ||
      statusFilter
  );

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Product Variants Master"
        subtitle="Manage color/fabric variations, Size SKUs, automatic GS1 barcodes, multi-tier pricing & audit history"
        icon={Layers}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-bottom" data-tip="Verify POS barcode scan lookup">
              <Button
                variant="outline"
                size="sm"
                icon={ScanBarcode}
                onClick={() => {
                  setScanOpen((p) => !p);
                  setScanResult(null);
                }}
              >
                POS Scan Test
              </Button>
            </div>
            {stats.missingBarcodes > 0 && (
              <div
                className="tooltip tooltip-bottom tooltip-primary"
                data-tip="Auto-generate GS1-13 barcodes for all unbarcoded variants"
              >
                <Button
                  variant="outline"
                  size="sm"
                  icon={Sparkles}
                  loading={autoGenBarcodeMutation.isPending}
                  onClick={handleBulkAutoGenerateBarcodes}
                >
                  Auto-Gen Missing ({stats.missingBarcodes})
                </Button>
              </div>
            )}
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, mode: "add", data: null })}
            >
              Add Variant
            </Button>
          </div>
        }
      />

      {/* Interactive POS Barcode Scanner Strip */}
      {scanOpen && (
        <div className="rounded-3xl border border-primary/30 bg-primary/5 p-5 space-y-4 animate-in fade-in-50 duration-150">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                <ScanBarcode className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-base-content">POS Barcode Quick Lookup</h3>
                <p className="text-xs text-base-content/60">
                  Scan or paste any auto-generated GS1-13 (`890...`) or brand barcode to verify checkout resolution.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setScanOpen(false)}
              className="p-1.5 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleScanLookup} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Scan barcode e.g. 8900010001234..."
              className="flex-1 px-4 py-2 text-sm rounded-2xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:border-primary"
              autoFocus
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={Search}
              loading={scanLookupMutation.isPending}
            >
              Lookup Barcode
            </Button>
          </form>

          {scanResult && (
            <div
              className={`p-4 rounded-2xl border ${
                scanResult.found
                  ? "bg-base-100 border-emerald-500/30"
                  : "bg-rose-500/10 border-rose-500/25"
              }`}
            >
              {scanResult.found ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      POS Scan Match Found
                    </span>
                    <h4 className="text-sm font-extrabold text-base-content">
                      {scanResult.item?.product?.name || scanResult.item?.product_name} —{" "}
                      {scanResult.item?.variant?.name || scanResult.item?.variant_name}
                    </h4>
                    <p className="text-xs font-mono text-base-content/65">
                      SKU: {scanResult.item?.variant?.sku || "—"} • Barcode: {scanResult.item?.barcode}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <BarcodePreviewBadge
                      barcode={scanResult.item?.barcode}
                      barcodeType={scanResult.item?.barcode_type}
                      size="sm"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      icon={ExternalLink}
                      onClick={() => navigate(`/products/variants/${scanResult.item?.variant_id}`)}
                    >
                      Open Variant
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{scanResult.error}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5 KPI Summary Bento Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              Total Variants
            </span>
            <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-base-content mt-2">{stats.total}</p>
          <p className="text-[11px] text-base-content/55 mt-0.5">
            {variants.filter((v) => v.is_active).length} active in catalog
          </p>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              Sellable Size SKUs
            </span>
            <span className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-base-content mt-2">{stats.totalSkus}</p>
          <p className="text-[11px] text-base-content/55 mt-0.5">
            Across current view ({variants.length} variants)
          </p>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              POS Barcodes
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <ScanBarcode className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2">
            {stats.barcoded} / {variants.length}
          </p>
          <p className="text-[11px] text-base-content/55 mt-0.5">
            {stats.missingBarcodes === 0 ? "100% POS scan-ready" : `${stats.missingBarcodes} need auto-gen`}
          </p>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              Stock Available
            </span>
            <span className="w-8 h-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-primary mt-2">
            {formatStockQty(stats.totalAvailableStock)}
          </p>
          <p className="text-[11px] text-base-content/55 mt-0.5">
            {stats.lowStockCount} low · {stats.outOfStockCount} out in view
          </p>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              Avg Retail Price
            </span>
            <span className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-base-content mt-2">
            {stats.avgPrice !== null ? formatCurrency(stats.avgPrice, "INR", false) : "—"}
          </p>
          <p className="text-[11px] text-base-content/55 mt-0.5">
            {stats.pricedCount} of {variants.length} priced
          </p>
        </div>
      </div>

      {/* Search + Multi-Facet Filters + View Mode */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 space-y-3 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && search.trim()) handleSaveRecentSearch(search);
              }}
              placeholder="Search by variant name, SKU, barcode (890...), or product..."
              className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm rounded-xl bg-base-200/70 border border-base-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-base-100 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* View Mode & Refresh */}
          <div className="flex items-center gap-2.5 self-end lg:self-auto">
            <SlidingTabs
              variant="segmented"
              size="xs"
              activeTab={viewMode}
              onChange={setViewMode}
              tabs={[
                { id: "table", label: "Table", icon: TableIcon },
                { id: "cards", label: "Cards", icon: LayoutGrid },
              ]}
            />
            <div className="tooltip tooltip-bottom" data-tip="Refresh Variants Catalog">
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="p-2 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                aria-label="Refresh Variants Catalog"
              >
                <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin text-primary" : ""}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Chips Row */}
        <div className="flex flex-wrap items-center gap-2">
          {canSelectCompany && (
            <VariantFilterDropdown
              label="All Companies"
              value={companyFilter}
              icon={Building}
              minWidth="min-w-[150px]"
              searchPlaceholder="Search company..."
              options={[
                { value: "", label: "All Companies", icon: Building },
                ...companies.map((c) => ({
                  value: String(c.id),
                  label:
                    c.companyName ||
                    c.displayName ||
                    c.company_name ||
                    c.name ||
                    `Company #${c.id}`,
                  badge: c.companyCode || c.company_code || c.code || null,
                  icon: Building,
                })),
              ]}
              onChange={(val) => {
                setCompanyFilter(val);
                setProductFilter("");
                setPage(1);
              }}
            />
          )}

          <VariantFilterDropdown
            label="All Products"
            value={productFilter}
            icon={Package}
            minWidth="min-w-[150px]"
            searchable
            searchPlaceholder="Search product..."
            options={[
              { value: "", label: "All Products", icon: Package },
              ...products.map((p) => ({
                value: String(p.id),
                label:
                  p.product_name ||
                  p.productName ||
                  p.name ||
                  `Product #${p.id}`,
                badge: p.product_code || p.productCode || p.code || null,
                icon: Package,
              })),
            ]}
            onChange={(val) => {
              setProductFilter(val);
              setPage(1);
            }}
          />

          <VariantFilterDropdown
            label="All Colors"
            value={colorFilter}
            icon={Palette}
            minWidth="min-w-[140px]"
            searchable
            searchPlaceholder="Search color..."
            options={[
              { value: "", label: "All Colors", icon: Palette },
              ...colors.map((c) => ({
                value: String(c.id),
                label: c.colorName || c.color_name || c.name || `Color #${c.id}`,
                badge: c.colorCode || c.color_code || c.code || null,
                colorHex: c.hexCode || c.hex_code || null,
              })),
            ]}
            onChange={(val) => {
              setColorFilter(val);
              setPage(1);
            }}
          />

          <VariantFilterDropdown
            label="All Materials"
            value={materialFilter}
            icon={Tag}
            minWidth="min-w-[145px]"
            searchable
            searchPlaceholder="Search material..."
            options={[
              { value: "", label: "All Materials", icon: Tag },
              ...materials.map((m) => ({
                value: String(m.id),
                label: m.materialName || m.material_name || m.name || `Material #${m.id}`,
                badge: m.materialCode || m.material_code || m.code || null,
                icon: Tag,
              })),
            ]}
            onChange={(val) => {
              setMaterialFilter(val);
              setPage(1);
            }}
          />

          <VariantFilterDropdown
            label="All Size Groups"
            value={sizeGroupFilter}
            icon={Layers}
            minWidth="min-w-[150px]"
            searchPlaceholder="Search size group..."
            options={[
              { value: "", label: "All Size Groups", icon: Layers },
              ...sizeGroups.map((sg) => ({
                value: String(sg.id),
                label:
                  sg.sizeGroupName ||
                  sg.size_group_name ||
                  sg.name ||
                  `Size Group #${sg.id}`,
                badge: sg.sizeGroupCode || sg.size_group_code || sg.code || null,
                icon: Layers,
              })),
            ]}
            onChange={(val) => {
              setSizeGroupFilter(val);
              setPage(1);
            }}
          />

          <VariantFilterDropdown
            label="All Barcodes"
            value={barcodeFilter}
            icon={ScanBarcode}
            minWidth="min-w-[140px]"
            options={[
              { value: "", label: "All Barcodes", icon: ScanBarcode },
              { value: "yes", label: "Has Barcode", dotColor: "bg-emerald-500" },
              { value: "no", label: "Missing Barcode", dotColor: "bg-amber-500" },
            ]}
            onChange={(val) => {
              setBarcodeFilter(val);
              setPage(1);
            }}
          />

          <VariantFilterDropdown
            label="All Pricing"
            value={priceFilter}
            icon={DollarSign}
            minWidth="min-w-[135px]"
            options={[
              { value: "", label: "All Pricing", icon: DollarSign },
              { value: "yes", label: "Priced Only", dotColor: "bg-emerald-500" },
              { value: "no", label: "Unpriced Only", dotColor: "bg-rose-500" },
            ]}
            onChange={(val) => {
              setPriceFilter(val);
              setPage(1);
            }}
          />

          <VariantFilterDropdown
            label="All Stock"
            value={stockFilter}
            icon={Package}
            minWidth="min-w-[140px]"
            options={[
              { value: "", label: "All Stock", icon: Package },
              { value: "in_stock", label: "In Stock (> 0)", dotColor: "bg-emerald-500" },
              { value: "low_stock", label: "Low Stock (1–10)", dotColor: "bg-amber-500" },
              { value: "out_of_stock", label: "Out of Stock (0)", dotColor: "bg-rose-500" },
            ]}
            onChange={(val) => {
              setStockFilter(val);
              setPage(1);
            }}
          />

          <VariantFilterDropdown
            label="All Statuses"
            value={statusFilter}
            minWidth="min-w-[135px]"
            options={[
              { value: "", label: "All Statuses" },
              { value: "active", label: "Active", dotColor: "bg-emerald-500" },
              { value: "inactive", label: "Inactive", dotColor: "bg-rose-500" },
            ]}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          />

          <VariantFilterDropdown
            label="Sort By"
            value={`${sortBy}:${sortOrder}`}
            icon={ArrowUpDown}
            minWidth="min-w-[155px]"
            align="right"
            options={[
              { value: "created_at:desc", label: "Newest First", icon: Calendar },
              { value: "variant_name:asc", label: "Name (A → Z)", icon: Layers },
              { value: "stock_available:desc", label: "Stock Qty (High → Low)", icon: Package },
              { value: "stock_available:asc", label: "Stock Qty (Low → High)", icon: Package },
              { value: "selling_price:desc", label: "Retail Price (High → Low)", icon: DollarSign },
              { value: "selling_price:asc", label: "Retail Price (Low → High)", icon: DollarSign },
              { value: "mrp:desc", label: "MRP (High → Low)", icon: Tag },
            ]}
            onChange={(val) => {
              if (!val) {
                setSortBy("created_at");
                setSortOrder("desc");
                return;
              }
              const [sb, so] = val.split(":");
              setSortBy(sb || "created_at");
              setSortOrder(so || "desc");
              setPage(1);
            }}
          />

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCompanyFilter("");
                setProductFilter("");
                setColorFilter("");
                setMaterialFilter("");
                setSizeGroupFilter("");
                setBarcodeFilter("");
                setPriceFilter("");
                setStockFilter("");
                setStatusFilter("");
                setPage(1);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        <VariantRecentSearches
          searches={recentSearches}
          onSelect={(term) => setSearch(term)}
          onRemove={(term) => {
            const next = recentSearches.filter((t) => t !== term);
            setRecentSearches(next);
            try {
              localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
            } catch {
              // ignore
            }
          }}
          onClearAll={() => {
            setRecentSearches([]);
            try {
              localStorage.removeItem(RECENT_SEARCH_KEY);
            } catch {
              // ignore
            }
          }}
        />
      </div>

      {/* Main Content */}
      {isLoading ? (
        <VariantsSkeleton viewMode={viewMode} />
      ) : (
        <AnimatedTabContent activeTab={viewMode}>
          {viewMode === "table" ? (
            <VariantTableView
              variants={variants}
              copiedKey={copiedKey}
              onCopyCode={handleCopy}
              onToggleStatus={handleToggleStatus}
              isStatusPending={statusMutation.isPending}
              onGenerateBarcode={handleSingleAutoBarcode}
              isGeneratingBarcode={autoGenBarcodeMutation.isPending}
              onImageClick={(img) => setImageViewer({ isOpen: true, ...img })}
              onViewDetails={(v) => setDetailsModal({ open: true, data: v })}
              onNavigateFullPage={(id) => navigate(`/products/variants/${id}`)}
              onEdit={(v) => setFormModal({ open: true, mode: "edit", data: v })}
              onDelete={(v) => setToDelete(v)}
              onAddVariant={() => setFormModal({ open: true, mode: "add", data: null })}
            />
          ) : (
            <VariantCardsView
              variants={variants}
              copiedKey={copiedKey}
              onCopyCode={handleCopy}
              onToggleStatus={handleToggleStatus}
              isStatusPending={statusMutation.isPending}
              onGenerateBarcode={handleSingleAutoBarcode}
              isGeneratingBarcode={autoGenBarcodeMutation.isPending}
              onImageClick={(img) => setImageViewer({ isOpen: true, ...img })}
              onViewDetails={(v) => setDetailsModal({ open: true, data: v })}
              onNavigateFullPage={(id) => navigate(`/products/variants/${id}`)}
              onEdit={(v) => setFormModal({ open: true, mode: "edit", data: v })}
              onDelete={(v) => setToDelete(v)}
              onAddVariant={() => setFormModal({ open: true, mode: "add", data: null })}
            />
          )}
        </AnimatedTabContent>
      )}

      {/* Pagination */}
      {pagination.total > 0 && (
        <Pagination
          currentPage={pagination.page || page}
          totalPages={pagination.totalPages || pagination.total_pages || 1}
          totalItems={pagination.total}
          pageSize={pagination.limit || limit}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setLimit(nextSize);
            setPage(1);
          }}
        />
      )}

      {/* Modals */}
      <VariantFormModal
        isOpen={formModal.open}
        mode={formModal.mode}
        initialData={formModal.data}
        defaultProductId={productFilter}
        defaultCompanyId={effectiveCompanyId}
        onClose={() => setFormModal({ open: false, mode: "add", data: null })}
        onSubmit={handleFormSubmit}
        isSaving={isSavingVariant || createMutation.isPending || updateMutation.isPending}
      />

      <VariantDetailsModal
        isOpen={detailsModal.open}
        variant={detailsModal.data}
        onClose={() => setDetailsModal({ open: false, data: null })}
        onOpenCommandCenter={(id) => navigate(`/products/variants/${id}`)}
        onEdit={(v) => setFormModal({ open: true, mode: "edit", data: v })}
        onImageClick={(img) => setImageViewer({ isOpen: true, ...img })}
      />

      <VariantDeleteModal
        isOpen={Boolean(toDelete)}
        variant={toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={deleteMutation.isPending}
      />

      <ImageViewerModal
        isOpen={imageViewer.isOpen}
        src={imageViewer.src}
        title={imageViewer.title}
        onClose={() => setImageViewer({ isOpen: false, src: "", title: "" })}
      />
    </div>
  );
}
