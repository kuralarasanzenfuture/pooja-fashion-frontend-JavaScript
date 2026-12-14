import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ScanBarcode,
  ScanLine,
  Wand2,
  Plus,
  Search,
  X,
  RefreshCw,
  Building,
  Package,
  Star,
  CheckCircle2,
  Tag,
  Layers,
  LayoutGrid,
  Table as TableIcon,
  ArrowUpDown,
  Printer,
} from "lucide-react";
import { ROUTES } from "../../../../constants/routes.js";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../../common/components/toast/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { usePosPrimaryImages } from "../../../pos/hooks/usePosPrimaryImages.js";
import { useProducts } from "../../products/hooks/useProducts.js";
import {
  useProductBarcodesList,
  useToggleBarcodeStatusMutation,
  useSetPrimaryBarcodeMutation,
  useDeleteBarcodeMutation,
} from "../hooks/useProductBarcodes.js";
import {
  ProductBarcodesSkeleton,
  ProductBarcodeFormModal,
  ProductBarcodeAutoGenModal,
  ProductBarcodeScanModal,
  ProductBarcodeDeleteModal,
  ProductBarcodeTableView,
  ProductBarcodeCardsView,
} from "../components/index.js";
import {
  BARCODE_TYPE_OPTIONS,
  getBarcodeErrorMessage,
} from "../utils/barcodeHelper.js";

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
  { value: "barcode:asc", label: "Barcode (A → Z)" },
  { value: "barcode:desc", label: "Barcode (Z → A)" },
  { value: "is_primary:desc", label: "Primary First" },
  { value: "barcode_type:asc", label: "Symbology Type" },
];

export default function ProductBarcodesPage() {
  const navigate = useNavigate();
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
  const [barcodeTypeFilter, setBarcodeTypeFilter] = useState("");
  const [primaryFilter, setPrimaryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [viewMode, setViewMode] = useState("table");
  const [copiedKey, setCopiedKey] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [settingPrimaryId, setSettingPrimaryId] = useState(null);

  // Modals
  const [formModal, setFormModal] = useState({ isOpen: false, data: null });
  const [autoGenOpen, setAutoGenOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, data: null });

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
    if (barcodeTypeFilter) p.barcode_type = barcodeTypeFilter;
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
    barcodeTypeFilter,
    primaryFilter,
    statusFilter,
  ]);

  const {
    data: barcodesResp,
    isLoading,
    isFetching,
    refetch,
  } = useProductBarcodesList(queryParams);

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const { data: productsResp } = useProducts({
    limit: 100,
    ...(canSelectCompany && companyFilter ? { company_id: companyFilter } : {}),
  });

  const barcodes = useMemo(
    () => extractArray(barcodesResp, ["barcodes", "items"]),
    [barcodesResp]
  );
  const totalItems = barcodesResp?.meta?.total ?? barcodesResp?.total ?? barcodes.length;
  const companies = useMemo(() => extractArray(companiesResp, ["companies"]), [companiesResp]);
  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);

  const toggleStatusMutation = useToggleBarcodeStatusMutation();
  const setPrimaryMutation = useSetPrimaryBarcodeMutation();
  const deleteMutation = useDeleteBarcodeMutation();
  const { resolvePrimaryImage } = usePosPrimaryImages(
    canSelectCompany ? companyFilter : userCompanyId || ""
  );

  const stats = useMemo(() => {
    const activeCount = barcodes.filter((b) => b.is_active).length;
    const primaryCount = barcodes.filter((b) => b.is_primary).length;
    const eanOrInternal = barcodes.filter(
      (b) => b.barcode_type === "INTERNAL" || b.barcode_type === "EAN13" || b.barcode_type === "EAN"
    ).length;
    return { total: totalItems, activeCount, primaryCount, eanOrInternal };
  }, [barcodes, totalItems]);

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
      });
      toast.success(`Barcode ${row.barcode} ${!row.is_active ? "activated" : "disabled"}`);
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Failed to update barcode status"));
    } finally {
      setTogglingId(null);
    }
  };

  const handleSetPrimary = async (row) => {
    setSettingPrimaryId(row.id);
    try {
      await setPrimaryMutation.mutateAsync(row.id);
      toast.success(`${row.barcode} is now the primary POS label`);
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Failed to set primary barcode"));
    } finally {
      setSettingPrimaryId(null);
    }
  };

  const handleConfirmDelete = async (id) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Barcode deleted");
      setDeleteModal({ isOpen: false, data: null });
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Failed to delete barcode"));
    }
  };

  const hasFilters = Boolean(
    search ||
      companyFilter ||
      productFilter ||
      variantFilter ||
      barcodeTypeFilter ||
      primaryFilter ||
      statusFilter
  );

  const handleResetFilters = () => {
    setSearch("");
    setCompanyFilter("");
    setProductFilter("");
    setVariantFilter("");
    setBarcodeTypeFilter("");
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

  const formatOptions = useMemo(
    () => [
      { value: "", label: "All Formats" },
      ...BARCODE_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.value })),
    ],
    []
  );

  const primaryOptions = [
    { value: "", label: "All Labels" },
    { value: "true", label: "Primary Only", dotColor: "bg-amber-500" },
    { value: "false", label: "Secondary Only", dotColor: "bg-slate-400" },
  ];

  const statusOptions = [
    { value: "", label: "All Status" },
    { value: "true", label: "Active Only", dotColor: "bg-emerald-500" },
    { value: "false", label: "Disabled Only", dotColor: "bg-slate-400" },
  ];

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Product Barcodes Master"
        subtitle="Manage POS-ready GS1 EAN-13, Code 128, QR, custom labels & thermal hang-tag printing."
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Products", href: "/products" },
          { label: "Product Barcodes" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-bottom" data-tip="Print sheet or custom qty barcode labels">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Printer}
                onClick={() => navigate(ROUTES.PRINT_LABELS)}
              >
                Print Labels
              </Button>
            </div>
            <div className="tooltip tooltip-bottom" data-tip="Verify handheld POS scan lookup">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={ScanLine}
                onClick={() => setScanOpen(true)}
              >
                POS Scan Test
              </Button>
            </div>
            <div className="tooltip tooltip-bottom" data-tip="Generate conflict-free GS1 barcode">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Wand2}
                onClick={() => setAutoGenOpen(true)}
              >
                Auto-Generate
              </Button>
            </div>
            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ isOpen: true, data: null })}
            >
              Add Barcode
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Total Barcodes
            </p>
            <p className="text-2xl font-black text-base-content mt-1">{stats.total}</p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Indexed across catalog</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <ScanBarcode className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Active on Page
            </p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.activeCount} / {barcodes.length}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Scannable at POS</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              Primary Labels
            </p>
            <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {stats.primaryCount}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Default print hang-tags</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center">
            <Star className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-base-100 border border-base-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
              GS1 / Internal
            </p>
            <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
              {stats.eanOrInternal}
            </p>
            <p className="text-[11px] text-base-content/50 mt-0.5">Retail standard labels</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 flex items-center justify-center">
            <Tag className="w-5 h-5" />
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
              placeholder="Search barcode number, SKU, product or variant..."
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
                { id: "table", label: "Table", icon: TableIcon },
                { id: "cards", label: "Cards", icon: LayoutGrid },
              ]}
            />
            <div className="tooltip tooltip-top" data-tip="Refresh barcodes">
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
            label="Format"
            value={barcodeTypeFilter}
            options={formatOptions}
            onChange={(val) => {
              setBarcodeTypeFilter(val);
              setPage(1);
            }}
            icon={Tag}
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
        <ProductBarcodesSkeleton viewMode={viewMode} count={6} />
      ) : barcodes.length === 0 ? (
        <div className="p-12 rounded-3xl bg-base-100 border border-base-200 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <ScanBarcode className="w-7 h-7" />
          </div>
          <h3 className="text-base font-extrabold text-base-content">No Barcodes Found</h3>
          <p className="text-xs text-base-content/60 max-w-md mx-auto">
            {hasFilters
              ? "Try adjusting your search or filter criteria."
              : "Assign custom barcodes or auto-generate conflict-free GS1 EAN-13 codes for your variants."}
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            {hasFilters && (
              <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                Clear Filters
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={Wand2}
              onClick={() => setAutoGenOpen(true)}
            >
              Auto-Generate
            </Button>
            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ isOpen: true, data: null })}
            >
              Add Barcode
            </Button>
          </div>
        </div>
      ) : (
        <AnimatedTabContent activeKey={viewMode}>
          {viewMode === "table" ? (
            <ProductBarcodeTableView
              barcodes={barcodes}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
              onEdit={(row) => setFormModal({ isOpen: true, data: row })}
              onDelete={(row) => setDeleteModal({ isOpen: true, data: row })}
              onToggleStatus={handleToggleStatus}
              onSetPrimary={handleSetPrimary}
              onOpenPrintStudio={(row) =>
                navigate(
                  `${ROUTES.PRINT_LABELS}?variant_id=${row.variant_id}&barcode=${encodeURIComponent(
                    row.barcode
                  )}`
                )
              }
              resolveImage={resolvePrimaryImage}
              togglingId={togglingId}
              settingPrimaryId={settingPrimaryId}
              copiedKey={copiedKey}
              onCopyText={handleCopyText}
            />
          ) : (
            <ProductBarcodeCardsView
              barcodes={barcodes}
              onEdit={(row) => setFormModal({ isOpen: true, data: row })}
              onDelete={(row) => setDeleteModal({ isOpen: true, data: row })}
              onToggleStatus={handleToggleStatus}
              onSetPrimary={handleSetPrimary}
              onOpenPrintStudio={(row) =>
                navigate(
                  `${ROUTES.PRINT_LABELS}?variant_id=${row.variant_id}&barcode=${encodeURIComponent(
                    row.barcode
                  )}`
                )
              }
              resolveImage={resolvePrimaryImage}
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
      <ProductBarcodeFormModal
        isOpen={formModal.isOpen}
        initialData={formModal.data}
        defaultCompanyId={companyFilter}
        onClose={() => setFormModal({ isOpen: false, data: null })}
      />

      <ProductBarcodeAutoGenModal
        isOpen={autoGenOpen}
        defaultCompanyId={companyFilter}
        onClose={() => setAutoGenOpen(false)}
      />

      <ProductBarcodeScanModal
        isOpen={scanOpen}
        defaultCompanyId={companyFilter}
        onClose={() => setScanOpen(false)}
      />

      <ProductBarcodeDeleteModal
        isOpen={deleteModal.isOpen}
        barcode={deleteModal.data}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteModal({ isOpen: false, data: null })}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
