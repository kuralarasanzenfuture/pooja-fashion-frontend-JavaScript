import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Printer,
  Search,
  Plus,
  Trash2,
  QrCode,
  Tag,
  Info,
  Minus,
  RotateCcw,
  ScanBarcode,
  Settings2,
  Check,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { queryKeys } from "../../../../query/queryKeys.js";
import { CompanySelect } from "../../../company/components/index.js";
import { useCompany, useCompanies } from "../../../company/hooks/useCompanies.js";
import { usePosPrimaryImages } from "../../../pos/hooks/usePosPrimaryImages.js";
import imageService from "../../product-images/services/imageService.js";
import { BarcodeItemThumb } from "../components/index.js";
import {
  useProductVariants,
  useFullProductVariant,
} from "../../product-variants/hooks/useProductVariants.js";
import {
  buildBarcodeBitPattern,
  normalizeVariantImageUrl,
} from "../../product-variants/utils/variantHelper.js";
import { buildDeterministicQrMatrix, THERMAL_RECEIPT_LOGO } from "../../../pos/utils/receiptPrint.js";
import {
  DEFAULT_LABEL_CONFIG,
  LABEL_SHEET_PRESETS,
  RECOMMENDED_TEXTILE_PRESETS,
  SELLING_PRICE_GROUPS,
  formatPackingDate,
  getLabelPrintConfig,
  getPresetById,
  normalizeVariantToLabelQueueItem,
  printBarcodeLabelsSheet,
  resolveEffectiveLabelLayout,
  resolveLabelBusinessName,
  resolveLabelPriceDisplay,
  saveLabelPrintConfig,
} from "../utils/labelPrint.js";

const extractList = (resp, keys = []) => {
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

function PreviewBarcodeSvg({ code, height = 28 }) {
  const bits = useMemo(() => buildBarcodeBitPattern(code), [code]);
  const width = 160;
  const modW = bits.length > 0 ? width / bits.length : 1;
  const rects = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === "1") {
      let run = 1;
      while (i + run < bits.length && bits[i + run] === "1") run += 1;
      rects.push(
        <rect
          key={i}
          x={(i * modW).toFixed(2)}
          y="0"
          width={(run * modW).toFixed(2)}
          height={height}
          fill="#0f172a"
        />
      );
      i += run;
    } else {
      i += 1;
    }
  }
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="w-full max-w-[160px] shrink-0"
      style={{ height: `${height}px` }}
      aria-label={`Barcode ${code}`}
    >
      {rects}
    </svg>
  );
}

function PreviewQrSvg({ value, size = 34 }) {
  const grid = useMemo(() => buildDeterministicQrMatrix(value), [value]);
  const n = grid.length;
  const cell = size / n;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-label="Label QR"
    >
      {grid.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={(c * cell).toFixed(2)}
              y={(r * cell).toFixed(2)}
              width={cell.toFixed(2)}
              height={cell.toFixed(2)}
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
}

function ElementStepperRow({
  label,
  checked,
  onToggle,
  sizeValue,
  onSizeChange,
  minSize = 7,
  maxSize = 60,
  step = 1,
  unit = "px",
  showStepper = true,
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-2 border-b border-base-200/80 last:border-b-0">
      <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onToggle(e.target.checked)}
          className="toggle toggle-primary toggle-sm shrink-0"
        />
        <span className="text-xs font-semibold text-base-content leading-tight truncate">
          {label}
        </span>
      </label>

      {showStepper && (
        <div className="flex items-center gap-1 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-base-300 bg-base-100 overflow-hidden h-7">
            <button
              type="button"
              disabled={!checked || sizeValue <= minSize}
              onClick={() => onSizeChange(Math.max(minSize, Number(sizeValue) - step))}
              className="px-1.5 h-full hover:bg-base-200 text-base-content/70 disabled:opacity-35 cursor-pointer"
              aria-label={`Decrease ${label} size`}
            >
              <Minus className="w-3 h-3" />
            </button>
            <input
              type="number"
              min={minSize}
              max={maxSize}
              disabled={!checked}
              value={sizeValue}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (!Number.isNaN(n)) {
                  onSizeChange(Math.max(minSize, Math.min(maxSize, n)));
                }
              }}
              className="w-9 text-center text-[11px] font-mono font-bold bg-transparent focus:outline-none disabled:opacity-45"
            />
            <button
              type="button"
              disabled={!checked || sizeValue >= maxSize}
              onClick={() => onSizeChange(Math.min(maxSize, Number(sizeValue) + step))}
              className="px-1.5 h-full hover:bg-base-200 text-base-content/70 disabled:opacity-35 cursor-pointer"
              aria-label={`Increase ${label} size`}
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <span className="text-[11px] font-semibold text-base-content/50 w-5">{unit}</span>
        </div>
      )}
    </div>
  );
}

const PREVIEW_CAP = 150;

export default function PrintLabelsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const urlVariantId = searchParams.get("variant_id") || "";
  const urlBarcode = searchParams.get("barcode") || "";
  const urlQty = Math.max(1, Number(searchParams.get("qty")) || 50);

  const [companyId, setCompanyId] = useState(userCompanyId ? String(userCompanyId) : "");
  const [searchText, setSearchText] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [manualQueue, setManualQueue] = useState([]);
  const [urlRowState, setUrlRowState] = useState(null); // null | { dismissed?: boolean, qty?, packingDate?, priceGroup? }
  const [config, setConfig] = useState(() => getLabelPrintConfig());

  const updateConfig = (patch) => {
    setConfig((prev) => saveLabelPrintConfig({ ...prev, ...patch }));
  };

  // Company profile for Business Name & Logo
  const { data: companiesResp } = useCompanies(
    { limit: 50, status: "active" },
    { enabled: canSelectCompany && !userCompanyId }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);
  const activeCompanyId =
    companyId || (userCompanyId ? String(userCompanyId) : companies[0]?.id ? String(companies[0].id) : "");

  const { resolvePrimaryImage } = usePosPrimaryImages(activeCompanyId);

  const { data: companyResp } = useCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const companyDoc = companyResp?.data || companyResp || null;
  const autoBusinessName = resolveLabelBusinessName(companyDoc);
  const businessName = (config.customBusinessName || "").trim() || autoBusinessName;
  const businessLogoUrl = companyDoc?.logoUrl || companyDoc?.logo_url || THERMAL_RECEIPT_LOGO;

  // Optional pre-loaded variant from query params (?variant_id=...&barcode=...)
  const { data: urlVariantResp } = useFullProductVariant(urlVariantId, {
    enabled: Boolean(urlVariantId),
  });
  const urlVariantDoc = urlVariantResp?.data || urlVariantResp;
  const urlVariantProductId = urlVariantDoc?.product_id || null;

  const { data: urlProductImagesResp } = useQuery({
    queryKey: [...queryKeys.productImages.all, "labelSeedProduct", urlVariantProductId],
    queryFn: () =>
      imageService.getImages({
        product_id: Number(urlVariantProductId),
        limit: 50,
        is_active: true,
        sortBy: "display_order",
        sortOrder: "asc",
      }),
    enabled: Boolean(urlVariantProductId),
    staleTime: 1000 * 60 * 5,
  });

  const urlSeedItem = useMemo(() => {
    if (!urlVariantId || urlRowState?.dismissed) return null;
    const vRaw = urlVariantDoc;
    if (!vRaw?.id) return null;

    const prices = Array.isArray(vRaw.prices) ? vRaw.prices : [];
    const pickPrice = (type) => {
      const match = prices.find(
        (p) => String(p.price_type || "").toUpperCase() === type && p.is_active !== false
      );
      return match?.selling_price ?? null;
    };
    const anyPrice = prices.find((p) => p.is_active !== false) || prices[0] || null;
    const barcodes = Array.isArray(vRaw.barcodes) ? vRaw.barcodes : [];
    const primaryBc =
      barcodes.find((b) => urlBarcode && b.barcode === urlBarcode) ||
      barcodes.find((b) => b.is_primary) ||
      barcodes[0] ||
      null;

    const productImgs = extractList(urlProductImagesResp, ["images", "items"]);
    const matchingVarImg =
      vRaw.images?.find((im) => im.is_primary)?.image_url ||
      vRaw.images?.[0]?.image_url ||
      productImgs.find((im) => Number(im.variant_id) === Number(vRaw.id) && im.is_primary)
        ?.image_url ||
      productImgs.find((im) => Number(im.variant_id) === Number(vRaw.id))?.image_url ||
      productImgs.find((im) => im.is_primary)?.image_url ||
      productImgs[0]?.image_url ||
      null;

    const resolvedImg =
      normalizeVariantImageUrl(matchingVarImg || vRaw.default_image) ||
      resolvePrimaryImage({
        variant_id: vRaw.id,
        product_id: vRaw.product_id,
        default_image: vRaw.default_image,
      });

    return normalizeVariantToLabelQueueItem(
      {
        ...vRaw,
        primary_barcode: urlBarcode || primaryBc?.barcode || vRaw.primary_barcode || "",
        primary_barcode_type: primaryBc?.barcode_type || vRaw.primary_barcode_type || "INTERNAL",
        default_image: resolvedImg,
        active_retail_price: pickPrice("RETAIL") ?? vRaw.active_retail_price ?? anyPrice?.selling_price ?? null,
        active_wholesale_price: pickPrice("WHOLESALE") ?? vRaw.active_wholesale_price ?? null,
        active_mrp: anyPrice?.mrp ?? vRaw.active_mrp ?? null,
        active_min_selling_price: anyPrice?.min_selling_price ?? vRaw.active_min_selling_price ?? null,
      },
      {
        uid: `url-${vRaw.id}`,
        qty: urlQty,
        ...(urlRowState || {}),
      }
    );
  }, [
    urlVariantId,
    urlVariantDoc,
    urlProductImagesResp,
    urlBarcode,
    urlQty,
    urlRowState,
    resolvePrimaryImage,
  ]);

  const queue = useMemo(() => {
    const list = [];
    if (urlSeedItem && !manualQueue.some((m) => m.variantId === urlSeedItem.variantId)) {
      list.push(urlSeedItem);
    }
    return [...list, ...manualQueue].map((item) => {
      const resolvedUrl =
        item.imageUrl ||
        resolvePrimaryImage({
          variant_id: item.variantId,
          product_id: item.productId,
        });
      return resolvedUrl && resolvedUrl !== item.imageUrl
        ? { ...item, imageUrl: resolvedUrl }
        : item;
    });
  }, [urlSeedItem, manualQueue, resolvePrimaryImage]);

  // Search catalog variants
  const { data: variantsResp, isFetching: isSearchingVariants } = useProductVariants(
    {
      limit: 30,
      ...(searchText.trim() ? { search: searchText.trim() } : {}),
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
      is_active: true,
    },
    { enabled: true }
  );
  const catalogVariants = useMemo(
    () => extractList(variantsResp, ["variants", "items"]),
    [variantsResp]
  );

  const handleAddVariant = (v) => {
    if (!v) return;
    const resolvedVariantImg = resolvePrimaryImage({
      ...v,
      variant_id: v.id,
      product_id: v.product_id,
    });
    const item = normalizeVariantToLabelQueueItem(v, {
      qty: 10,
      ...(resolvedVariantImg ? { imageUrl: resolvedVariantImg } : {}),
    });
    if (!item.barcode) {
      toast.error(
        `Variant "${v.sku || v.variant_name}" does not have a barcode yet. Generate a barcode first.`
      );
      return;
    }

    const existsInUrl = urlSeedItem && Number(urlSeedItem.variantId) === Number(v.id);
    if (existsInUrl) {
      setUrlRowState((prev) => ({
        ...(prev || {}),
        qty: (Number(prev?.qty ?? urlSeedItem.qty) || 0) + 10,
      }));
      toast.success(`Increased label count for ${item.productName}.`);
    } else {
      setManualQueue((prev) => {
        const idx = prev.findIndex((p) => Number(p.variantId) === Number(v.id));
        if (idx >= 0) {
          return prev.map((row, i) =>
            i === idx ? { ...row, qty: (Number(row.qty) || 0) + 10 } : row
          );
        }
        return [item, ...prev];
      });
      toast.success(`Added ${item.productName} (${item.barcode}) to print queue.`);
    }
    setSearchText("");
    setSearchFocused(false);
  };

  const handleUpdateQueueItem = (item, patch) => {
    if (urlSeedItem && item.uid === urlSeedItem.uid) {
      setUrlRowState((prev) => ({ ...(prev || {}), ...patch }));
    } else {
      setManualQueue((prev) => prev.map((r) => (r.uid === item.uid ? { ...r, ...patch } : r)));
    }
  };

  const handleRemoveQueueItem = (item) => {
    if (urlSeedItem && item.uid === urlSeedItem.uid) {
      setUrlRowState({ dismissed: true });
    } else {
      setManualQueue((prev) => prev.filter((r) => r.uid !== item.uid));
    }
  };

  const preset = getPresetById(config.presetId);
  const layout = useMemo(
    () => resolveEffectiveLabelLayout(preset, config.printTarget),
    [preset, config.printTarget]
  );
  const thermalCatalogPresets = useMemo(
    () => LABEL_SHEET_PRESETS.filter((p) => p.category === "thermal"),
    []
  );
  const multiRollPresets = useMemo(
    () => LABEL_SHEET_PRESETS.filter((p) => p.category === "multi_roll"),
    []
  );
  const a4SheetPresets = useMemo(
    () => LABEL_SHEET_PRESETS.filter((p) => p.category === "a4"),
    []
  );

  const handleSelectPreset = (presetId, notify = false) => {
    const recPreset = getPresetById(presetId);
    const tinyPatch =
      !recPreset.recommendedPatch && recPreset.labelHeightMm <= 18
        ? {
            barcodeHeight: Math.min(config.barcodeHeight, 18),
            productNameSize: Math.min(config.productNameSize, 8),
            priceSize: Math.min(config.priceSize, 8),
          }
        : {};
    updateConfig({
      presetId: recPreset.id,
      ...(recPreset.recommendedPatch || tinyPatch),
    });
    if (notify) {
      toast.success(`Applied ${recPreset.shortLabel} (${recPreset.useCase})`);
    }
  };

  const { totalLabels, previewItems } = useMemo(() => {
    let total = 0;
    const expanded = [];
    for (const item of queue) {
      const count = Math.max(0, Math.min(5000, Math.floor(Number(item.qty) || 0)));
      total += count;
      if (expanded.length < PREVIEW_CAP && count > 0) {
        const remaining = PREVIEW_CAP - expanded.length;
        const take = Math.min(count, remaining);
        const priceInfo = resolveLabelPriceDisplay(item, item.priceGroup);
        const packDateStr = item.packingDate ? formatPackingDate(item.packingDate) : "";
        for (let i = 0; i < take; i += 1) {
          expanded.push({
            key: `${item.uid}-${i}`,
            item,
            priceInfo,
            packDateStr,
          });
        }
      }
    }
    return { totalLabels: total, previewItems: expanded };
  }, [queue]);

  const totalSheets =
    totalLabels > 0 ? Math.ceil(totalLabels / Math.max(1, layout.perSheet)) : 0;

  const handlePrintNow = () => {
    if (totalLabels <= 0) {
      toast.error("Add at least 1 product with a positive label count to print.");
      return;
    }
    printBarcodeLabelsSheet({
      items: queue,
      config,
      businessName,
      businessLogoUrl,
    });
  };

  const handleQuickAddAll = () => {
    const withBarcode = catalogVariants.filter((v) => Boolean(v.primary_barcode)).slice(0, 6);
    if (withBarcode.length === 0) {
      toast.error("No catalog variants with barcodes found to add.");
      return;
    }
    let addedCount = 0;
    setManualQueue((prev) => {
      const next = [...prev];
      for (const v of withBarcode) {
        const already =
          (urlSeedItem && Number(urlSeedItem.variantId) === Number(v.id)) ||
          next.some((m) => Number(m.variantId) === Number(v.id));
        if (!already) {
          next.push(normalizeVariantToLabelQueueItem(v, { qty: 10 }));
          addedCount += 1;
        }
      }
      return next;
    });
    if (addedCount > 0) {
      toast.success(`Added ${addedCount} variant(s) to label print queue.`);
    } else {
      toast.info("Loaded variants are already in the print queue.");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Print Barcode Labels"
        subtitle="Select products, enter how many labels to print per variant, customize tag elements & print A4 sticker sheets or thermal garment tags."
        breadcrumbs={[
          { label: "Dashboard", href: ROUTES.DASHBOARD },
          { label: "Products", href: ROUTES.PRODUCTS },
          { label: "Product Barcodes", href: ROUTES.BARCODES },
          { label: "Print Labels" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canSelectCompany && (
              <div className="w-48">
                <CompanySelect
                  value={activeCompanyId}
                  onChange={(val) => setCompanyId(val)}
                />
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => navigate(ROUTES.BARCODES)}
            >
              Barcodes Master
            </Button>
            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Printer}
              disabled={totalLabels <= 0}
              onClick={handlePrintNow}
            >
              Print {totalLabels > 0 ? `${totalLabels} Labels` : "Labels"}
            </Button>
          </div>
        }
      />

      {/* TOP SECTION: ADD PRODUCTS TO GENERATE LABELS */}
      <div className="rounded-3xl bg-base-100 border border-base-300 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-base-content">
              Add products to generate Labels
            </h2>
            <p className="text-xs text-base-content/55">
              Search any garment SKU or scan a barcode, then set the exact number of labels to print.
            </p>
          </div>
          {catalogVariants.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              icon={Plus}
              onClick={handleQuickAddAll}
            >
              Quick Add Sample Variants
            </Button>
          )}
        </div>

        {/* Search Dropdown Bar */}
        <div className="relative max-w-2xl mx-auto">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-base-content/45 absolute left-4 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => {
                setSearchText(e.target.value);
                setSearchFocused(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const term = searchText.trim().toLowerCase();
                  if (!term || catalogVariants.length === 0) return;
                  const exact =
                    catalogVariants.find(
                      (v) =>
                        String(v.primary_barcode || "").toLowerCase() === term ||
                        String(v.sku || "").toLowerCase() === term
                    ) || catalogVariants[0];
                  if (exact) handleAddVariant(exact);
                }
              }}
              placeholder="Search product name, variant SKU, or scan barcode to add..."
              className="input input-bordered w-full pl-11 pr-24 rounded-2xl bg-base-200/40 focus:bg-base-100 text-xs sm:text-sm"
            />
            {isSearchingVariants && (
              <span className="loading loading-spinner loading-xs text-primary absolute right-4" />
            )}
          </div>

          {searchFocused && catalogVariants.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl border border-base-300 bg-base-100 shadow-2xl max-h-72 overflow-y-auto divide-y divide-base-200">
              {catalogVariants.map((v) => {
                const inQueue = queue.some((q) => Number(q.variantId) === Number(v.id));
                const vImg = resolvePrimaryImage({
                  ...v,
                  variant_id: v.id,
                  product_id: v.product_id,
                });
                return (
                  <button
                    key={v.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleAddVariant(v);
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-primary/5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <BarcodeItemThumb
                        key={vImg || v.id}
                        src={vImg}
                        alt={v.product_name || v.variant_name}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-base-content truncate">
                          {v.product_name || v.variant_name}
                          {v.variant_name && v.product_name ? ` — ${v.variant_name}` : ""}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] text-base-content/60 mt-0.5">
                          {v.sku && <span className="font-mono font-semibold">SKU: {v.sku}</span>}
                          {v.primary_barcode ? (
                            <span className="font-mono px-1.5 py-0.5 rounded bg-base-200 text-base-content font-bold">
                              {v.primary_barcode}
                            </span>
                          ) : (
                            <span className="text-amber-600 font-semibold">No Barcode</span>
                          )}
                          {v.active_retail_price != null && (
                            <span className="font-bold text-primary">
                              ₹{Number(v.active_retail_price).toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 inline-flex items-center gap-1 ${
                        inQueue
                          ? "bg-emerald-500/15 text-emerald-700"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {inQueue ? (
                        <>
                          <Check className="w-3 h-3" />
                          +10 More
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" />
                          Add
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Queue Table */}
        <div className="rounded-2xl border border-base-300 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/65">
              <tr>
                <th className="py-3 px-4 min-w-[230px]">Products</th>
                <th className="py-3 px-4 w-56">No. of Labels</th>
                <th className="py-3 px-4 w-48">Packing Date</th>
                <th className="py-3 px-4 w-52">Selling Price Group</th>
                <th className="py-3 px-3 text-right w-16">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200">
              {queue.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-base-content/50">
                    <ScanBarcode className="w-7 h-7 mx-auto mb-1.5 opacity-40" />
                    <p className="font-semibold text-xs text-base-content/70">
                      No products added yet
                    </p>
                    <p className="text-[11px] mt-0.5">
                      Use the search bar above or click &quot;Quick Add Sample Variants&quot; to begin printing labels.
                    </p>
                  </td>
                </tr>
              ) : (
                queue.map((item) => {
                  const resolved = resolveLabelPriceDisplay(item, item.priceGroup);
                  return (
                    <tr key={item.uid} className="hover:bg-base-200/30">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <BarcodeItemThumb
                            key={item.imageUrl || item.uid}
                            src={item.imageUrl}
                            alt={item.productName}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-base-content truncate">{item.productName}</p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-base-content/60">
                              {item.variantName && <span>{item.variantName}</span>}
                              {item.sku && (
                                <span className="font-mono px-1.5 py-0.5 rounded bg-base-200">
                                  {item.sku}
                                </span>
                              )}
                              <span className="font-mono font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                                {item.barcode}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="space-y-1.5">
                          <input
                            type="number"
                            min={1}
                            max={5000}
                            value={item.qty}
                            onChange={(e) => {
                              const raw = e.target.value;
                              handleUpdateQueueItem(item, {
                                qty: raw === "" ? "" : Math.max(0, Math.min(5000, Number(raw))),
                              });
                            }}
                            onBlur={(e) => {
                              if (!e.target.value || Number(e.target.value) < 1) {
                                handleUpdateQueueItem(item, { qty: 1 });
                              }
                            }}
                            className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
                          />
                          <div className="flex items-center gap-1 flex-wrap">
                            {[1, 10, 25, 50, 100].map((presetQty) => (
                              <button
                                key={presetQty}
                                type="button"
                                onClick={() => handleUpdateQueueItem(item, { qty: presetQty })}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer transition-colors ${
                                  Number(item.qty) === presetQty
                                    ? "bg-primary text-primary-content border-primary"
                                    : "bg-base-200/70 text-base-content/70 border-base-300 hover:border-primary/40"
                                }`}
                              >
                                {presetQty}
                              </button>
                            ))}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <DatePicker
                          size="sm"
                          value={item.packingDate}
                          onChange={(val) =>
                            handleUpdateQueueItem(item, { packingDate: val || "" })
                          }
                          placeholder="Optional date"
                          clearable
                          showQuickChips={false}
                        />
                      </td>

                      <td className="py-3 px-4">
                        <select
                          value={item.priceGroup}
                          onChange={(e) =>
                            handleUpdateQueueItem(item, { priceGroup: e.target.value })
                          }
                          className="select select-sm select-bordered w-full rounded-xl text-xs"
                        >
                          {SELLING_PRICE_GROUPS.map((g) => (
                            <option key={g.value} value={g.value}>
                              {g.label}
                            </option>
                          ))}
                        </select>
                        {resolved.label && (
                          <p className="text-[10px] font-bold text-primary mt-1">
                            Shows: {resolved.label}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right">
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Remove">
                          <button
                            type="button"
                            onClick={() => handleRemoveQueueItem(item)}
                            className="p-2 rounded-xl text-base-content/45 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                            aria-label="Remove product from queue"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* BOTTOM SPLIT WORKSPACE: LEFT LABEL SETTINGS (4/12) + RIGHT PREVIEW (8/12) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: LABEL SETTINGS */}
        <div className="xl:col-span-4 rounded-3xl bg-base-100 border border-base-300 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-base-200">
            <h3 className="text-sm font-extrabold text-base-content flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-primary" />
              <span>Label Settings</span>
            </h3>
            <button
              type="button"
              onClick={() => setConfig(saveLabelPrintConfig({ ...DEFAULT_LABEL_CONFIG }))}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-base-content/60 hover:text-primary cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          {/* Recommended Textile Shop Sizes (6) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-extrabold text-primary flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Recommended for Textile Shop</span>
              </label>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                Top Pick: 50×25 &amp; 50×30
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {RECOMMENDED_TEXTILE_PRESETS.map((rec) => {
                const isSelected = config.presetId === rec.id;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => handleSelectPreset(rec.id, true)}
                    className={`text-left p-2.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/30"
                        : "border-base-300 bg-base-200/35 hover:border-primary/40 hover:bg-base-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-black font-mono ${
                          isSelected ? "text-primary" : "text-base-content"
                        }`}
                      >
                        {rec.shortLabel}
                      </span>
                      {rec.firstChoice && (
                        <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          1st
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-base-content/65 font-medium leading-tight mt-0.5 truncate">
                      {rec.useCase}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* All 26+ Standard Barcode Sheet / Roll Sizes Selector */}
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-bold text-base-content/75 block">
              All Label Sizes (Thermal Roll &amp; A4 Sheet)
            </label>
            <select
              value={config.presetId}
              onChange={(e) => handleSelectPreset(e.target.value, false)}
              className="select select-sm select-bordered w-full rounded-xl text-xs font-semibold"
            >
              <optgroup label="Recommended Textile Sizes (Pooja Fashion)">
                {RECOMMENDED_TEXTILE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstChoice ? `★ ${p.label}` : p.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Standard Retail & Warehouse Thermal Rolls">
                {thermalCatalogPresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Thermal Multi-Up Rolls">
                {multiRollPresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="A4 Multi-Label Sheets">
                {a4SheetPresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="pt-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-base-content/55 mb-2">
              Label Elements
            </p>

            <div className="divide-y divide-base-200/60">
              <div className="py-1.5 space-y-2">
                <ElementStepperRow
                  label="Business Image"
                  checked={config.showBusinessImage}
                  onToggle={(val) => updateConfig({ showBusinessImage: val })}
                  sizeValue={config.businessImageSize}
                  onSizeChange={(val) => updateConfig({ businessImageSize: val })}
                  minSize={14}
                  maxSize={48}
                />
                {config.showBusinessImage && (
                  <div className="pl-11 pb-1.5">
                    <label className="text-[10px] font-bold text-base-content/55 block mb-1">
                      Image Source
                    </label>
                    <select
                      value={config.imageSource}
                      onChange={(e) => updateConfig({ imageSource: e.target.value })}
                      className="select select-xs select-bordered w-full rounded-lg text-[11px]"
                    >
                      <option value="company_logo">Store / Company Logo</option>
                      <option value="product_image">Product Variant Photo</option>
                    </select>
                  </div>
                )}
              </div>

              <ElementStepperRow
                label="Barcodes"
                checked={config.showBarcode}
                onToggle={(val) => updateConfig({ showBarcode: val })}
                sizeValue={config.barcodeHeight}
                onSizeChange={(val) => updateConfig({ barcodeHeight: val })}
                minSize={12}
                maxSize={72}
              />

              <ElementStepperRow
                label="Print QR Code"
                checked={config.showQrCode}
                onToggle={(val) => updateConfig({ showQrCode: val })}
                sizeValue={config.qrSize}
                onSizeChange={(val) => updateConfig({ qrSize: val })}
                minSize={22}
                maxSize={72}
              />

              <ElementStepperRow
                label="Product Name"
                checked={config.showProductName}
                onToggle={(val) => updateConfig({ showProductName: val })}
                sizeValue={config.productNameSize}
                onSizeChange={(val) => updateConfig({ productNameSize: val })}
                minSize={8}
                maxSize={20}
              />

              <ElementStepperRow
                label="SKU"
                checked={config.showSku}
                onToggle={(val) => updateConfig({ showSku: val })}
                sizeValue={config.skuSize}
                onSizeChange={(val) => updateConfig({ skuSize: val })}
                minSize={7}
                maxSize={16}
              />

              <ElementStepperRow
                label="Product Variation (Size / Color)"
                checked={config.showVariation}
                onToggle={(val) => updateConfig({ showVariation: val })}
                sizeValue={config.variationSize}
                onSizeChange={(val) => updateConfig({ variationSize: val })}
                minSize={7}
                maxSize={16}
              />

              <ElementStepperRow
                label="Product Price"
                checked={config.showPrice}
                onToggle={(val) => updateConfig({ showPrice: val })}
                sizeValue={config.priceSize}
                onSizeChange={(val) => updateConfig({ priceSize: val })}
                minSize={8}
                maxSize={22}
              />

              <div className="py-1.5 space-y-2">
                <ElementStepperRow
                  label="Business Name"
                  checked={config.showBusinessName}
                  onToggle={(val) => updateConfig({ showBusinessName: val })}
                  sizeValue={config.businessNameSize}
                  onSizeChange={(val) => updateConfig({ businessNameSize: val })}
                  minSize={8}
                  maxSize={18}
                />
                {config.showBusinessName && (
                  <div className="pl-11 pb-1.5">
                    <label className="text-[10px] font-bold text-base-content/55 block mb-1">
                      Label Header Text
                    </label>
                    <input
                      type="text"
                      value={config.customBusinessName || ""}
                      onChange={(e) => updateConfig({ customBusinessName: e.target.value })}
                      placeholder={autoBusinessName}
                      className="input input-xs input-bordered w-full rounded-lg text-[11px] font-semibold"
                    />
                  </div>
                )}
              </div>

              <ElementStepperRow
                label="Print Packing Date"
                checked={config.showPackingDate}
                onToggle={(val) => updateConfig({ showPackingDate: val })}
                sizeValue={config.packingDateSize}
                onSizeChange={(val) => updateConfig({ packingDateSize: val })}
                minSize={7}
                maxSize={14}
              />

              <ElementStepperRow
                label="Cut Grid Border"
                checked={config.showLabelBorder}
                onToggle={(val) => updateConfig({ showLabelBorder: val })}
                showStepper={false}
              />
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: LABEL PREVIEW */}
        <div className="xl:col-span-8 rounded-3xl bg-base-100 border border-base-300 shadow-xs p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-base-200">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-base-content">
                Label Preview
              </h3>
              <p className="text-[11px] text-base-content/55">
                {preset.label} · {totalLabels} total label(s) queued
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                icon={Printer}
                disabled={totalLabels <= 0}
                onClick={handlePrintNow}
              >
                Print Label{totalLabels === 1 ? "" : "s"}
              </Button>
              <button
                type="button"
                onClick={() =>
                  updateConfig({
                    printTarget: config.printTarget === "roll" ? "sheet" : "roll",
                  })
                }
                title="Switch between packing labels on A4 Sheet vs 1-up Direct Thermal Label Printer"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                  !layout.isSheetMode
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20"
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>
                  {!layout.isSheetMode ? "Thermal Roll Feed (1/page)" : "A4 Sheet Packing"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => updateConfig({ showQrCode: !config.showQrCode })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                  config.showQrCode
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-base-100 text-base-content/75 border-base-300 hover:border-primary/40"
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>QR Code</span>
              </button>
            </div>
          </div>

          {/* Info Summary Banner */}
          <div className="px-4 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-800 dark:text-sky-200 text-xs font-semibold flex items-center justify-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            {totalLabels > 0 ? (
              <span>
                Showing {Math.min(totalLabels, PREVIEW_CAP)}
                {totalLabels > PREVIEW_CAP ? ` of ${totalLabels}` : ""} labels ·{" "}
                {!layout.isSheetMode
                  ? `Direct Thermal Roll (${preset.shortLabel}, 1 tag per roll feed)`
                  : `Packed ${layout.cols} × ${layout.rows} (${layout.perSheet}/A4 sheet · ${totalSheets} A4 page${
                      totalSheets === 1 ? "" : "s"
                    })`}
                {totalLabels > PREVIEW_CAP ? ` — all ${totalLabels} labels print.` : ""}
              </span>
            ) : (
              <span>Add products above and enter label quantities to preview your sheet.</span>
            )}
          </div>

          {/* Printable Preview Grid Container */}
          <div className="rounded-2xl border border-base-300 bg-base-200/50 p-4 max-h-[680px] overflow-auto">
            {previewItems.length === 0 ? (
              <div className="py-16 text-center text-base-content/45 space-y-2">
                <ScanBarcode className="w-10 h-10 mx-auto opacity-35" />
                <p className="text-xs font-bold">Label sheet preview is empty</p>
              </div>
            ) : (
              <div className="bg-white text-slate-900 rounded-xl shadow-sm p-3 mx-auto min-w-[540px]">
                {(() => {
                  const previewCols = layout.isSheetMode
                    ? layout.cols
                    : preset.labelWidthMm >= 70
                    ? 2
                    : preset.labelWidthMm <= 26
                    ? 5
                    : 3;
                  const cardWidthPx = Math.max(
                    118,
                    Math.min(310, Math.round(preset.labelWidthMm * 3.8))
                  );
                  const isTiny = preset.labelHeightMm <= 16 || preset.labelWidthMm <= 26;
                  const barHeightPx = isTiny
                    ? Math.min(18, Math.max(12, Number(config.barcodeHeight) || 16))
                    : Math.max(16, Math.min(64, Number(config.barcodeHeight) || 26));

                  return (
                    <div
                      className="grid"
                      style={{
                        gridTemplateColumns: !layout.isSheetMode
                          ? `repeat(${previewCols}, minmax(${cardWidthPx}px, 1fr))`
                          : `repeat(${previewCols}, minmax(0, 1fr))`,
                        gap: "6px",
                      }}
                    >
                      {previewItems.map(({ key, item, priceInfo, packDateStr }) => {
                        const imgSrc =
                          config.imageSource === "product_image"
                            ? item.imageUrl || ""
                            : businessLogoUrl || THERMAL_RECEIPT_LOGO;

                        return (
                          <div
                            key={key}
                            style={{
                              aspectRatio: `${preset.labelWidthMm} / ${preset.labelHeightMm}`,
                            }}
                            className={`rounded ${
                              isTiny ? "p-1" : "p-1.5"
                            } flex flex-col items-center justify-evenly text-center bg-white overflow-hidden ${
                              config.showLabelBorder
                                ? "border border-dashed border-slate-300"
                                : "border border-slate-100"
                            }`}
                          >
                            {((config.showBusinessImage && imgSrc) || config.showBusinessName) && (
                              <div className="flex items-center justify-center gap-1 w-full shrink-0 overflow-hidden">
                                {config.showBusinessImage && imgSrc && (
                                  <img
                                    src={imgSrc}
                                    alt=""
                                    className="rounded-full object-cover border border-slate-200 shrink-0"
                                    style={{
                                      width: `${config.businessImageSize}px`,
                                      height: `${config.businessImageSize}px`,
                                    }}
                                  />
                                )}
                                {config.showBusinessName && (
                                  <span
                                    className="font-black uppercase tracking-tight text-slate-900 leading-none truncate"
                                    style={{ fontSize: `${config.businessNameSize}px` }}
                                  >
                                    {businessName}
                                  </span>
                                )}
                              </div>
                            )}

                            {config.showProductName && (
                              <div
                                className="font-bold text-slate-800 leading-none truncate max-w-full shrink-0"
                                style={{ fontSize: `${config.productNameSize}px` }}
                              >
                                {item.productName}
                              </div>
                            )}

                            {config.showVariation && item.variantName && (
                              <div
                                className="font-semibold text-slate-500 leading-none truncate max-w-full shrink-0"
                                style={{ fontSize: `${config.variationSize}px` }}
                              >
                                {item.variantName}
                              </div>
                            )}

                            {config.showPrice && priceInfo.label && (
                              <div
                                className="font-extrabold text-slate-900 leading-none flex items-baseline justify-center gap-1.5 whitespace-nowrap shrink-0 max-w-full overflow-hidden"
                                style={{ fontSize: `${config.priceSize}px` }}
                              >
                                <span>{priceInfo.label}</span>
                                {priceInfo.mrpLabel && (
                                  <span className="text-[0.78em] text-slate-400 line-through font-semibold">
                                    {priceInfo.mrpLabel}
                                  </span>
                                )}
                              </div>
                            )}

                            {(config.showBarcode || config.showQrCode) && (
                              <div className="flex items-center justify-center gap-1.5 w-full max-w-full shrink-0">
                                {config.showBarcode && item.barcode && (
                                  <div className="flex flex-col items-center w-[92%] max-w-full">
                                    <PreviewBarcodeSvg
                                      code={item.barcode}
                                      height={barHeightPx}
                                    />
                                    <span
                                      className={`font-mono font-bold tracking-wider text-slate-900 leading-none mt-0.5 whitespace-nowrap ${
                                        isTiny ? "text-[7px]" : "text-[8.5px]"
                                      }`}
                                    >
                                      {item.barcode}
                                    </span>
                                  </div>
                                )}
                                {config.showQrCode && (
                                  <PreviewQrSvg
                                    value={
                                      item.barcode
                                        ? `${item.barcode}|${item.sku || ""}|${item.productName || ""}`
                                        : item.sku || item.productName
                                    }
                                    size={config.qrSize}
                                  />
                                )}
                              </div>
                            )}

                            {(config.showSku && item.sku) ||
                            (config.showPackingDate && packDateStr) ? (
                              <div className="w-full flex items-center justify-between gap-1 font-mono text-slate-500 font-semibold leading-none shrink-0">
                                <span
                                  className="truncate"
                                  style={{ fontSize: `${config.skuSize}px` }}
                                >
                                  {config.showSku && item.sku ? item.sku : ""}
                                </span>
                                {config.showPackingDate && packDateStr && (
                                  <span
                                    className="shrink-0"
                                    style={{ fontSize: `${config.packingDateSize}px` }}
                                  >
                                    {packDateStr}
                                  </span>
                                )}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
