import { useState, useMemo, useRef, useEffect } from "react";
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
  History,
  Save,
  Building,
  FileDown,
  Monitor,
  AlertTriangle,
  XCircle,
  X,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { ROUTES } from "../../../../constants/routes.js";
import { queryKeys } from "../../../../query/queryKeys.js";
import { useCompany, useCompanies } from "../../../company/hooks/useCompanies.js";
import { usePosPrimaryImages } from "../../../pos/hooks/usePosPrimaryImages.js";
import imageService from "../../product-images/services/imageService.js";
import { BarcodeItemThumb, PrinterConnectionCard } from "../components/index.js";
import {
  useProductVariants,
  useFullProductVariant,
} from "../../product-variants/hooks/useProductVariants.js";
import {
  useLabelTemplatesList,
  useCreateLabelTemplateMutation,
  useCreatePrintJobMutation,
  useUpdatePrintJobStatusMutation,
  useSyncBarcodePrintersMutation,
  useSetDefaultBarcodePrinterMutation,
  usePrintJobDetail,
} from "../hooks/useProductBarcodes.js";
import {
  cancelLocalPrintJob,
  checkPrintServiceHealth,
  discoverLocalPrinters,
  getStoredPrintServiceConfig,
  submitDirectPrintJob,
  subscribePrintJobEvents,
} from "../services/localPrintService.js";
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
  resolveLabelGeometryMetrics,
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
      className="w-full max-w-full block shrink-0"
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
  const urlCustomBarcode = searchParams.get("custom_barcode") || "";
  const urlCustomName = searchParams.get("custom_name") || "";
  const urlCustomType = searchParams.get("custom_type") || "CODE128";
  const urlQty = Math.max(1, Number(searchParams.get("qty")) || 50);
  const urlTemplateId = searchParams.get("template_id") || "";
  const urlReprintJobId = searchParams.get("reprint_job_id") || "";
  const urlWidthMm = Number(searchParams.get("w_mm")) || 0;
  const urlHeightMm = Number(searchParams.get("h_mm")) || 0;

  const [companyId, setCompanyId] = useState(userCompanyId ? String(userCompanyId) : "");
  const [searchText, setSearchText] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [manualQueue, setManualQueue] = useState([]);
  const [urlRowState, setUrlRowState] = useState(null); // null | { dismissed?: boolean, qty?, packingDate?, priceGroup? }
  const [customRowState, setCustomRowState] = useState(null);
  const [reprintRowEdits, setReprintRowEdits] = useState({});
  const [localConfig, setLocalConfig] = useState(() => getLabelPrintConfig());
  const [hasLocalConfigOverride, setHasLocalConfigOverride] = useState(false);
  const [selectedDbTemplateId, setSelectedDbTemplateId] = useState(urlTemplateId);
  const [previewScale, setPreviewScale] = useState(1);

  const updateConfig = (patch) => {
    setHasLocalConfigOverride(true);
    setLocalConfig((prev) => saveLabelPrintConfig({ ...prev, ...patch }));
  };

  // Company profile for Business Name & Logo
  const { data: companiesResp } = useCompanies(
    { limit: 50, status: "active" },
    { enabled: canSelectCompany && !userCompanyId }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);
  const activeCompanyId =
    companyId || (userCompanyId ? String(userCompanyId) : companies[0]?.id ? String(companies[0].id) : "");
  const companyOptions = useMemo(
    () =>
      companies.map((c) => ({
        value: String(c.id),
        label: c.companyName || c.company_name || `Company #${c.id}`,
      })),
    [companies]
  );

  const { resolvePrimaryImage } = usePosPrimaryImages(activeCompanyId);

  const { data: companyResp } = useCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const companyDoc = companyResp?.data || companyResp || null;
  const autoBusinessName = resolveLabelBusinessName(companyDoc);

  const { data: dbTemplatesResp } = useLabelTemplatesList(
    { ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}), is_active: true, limit: 50 },
    { enabled: Boolean(activeCompanyId) }
  );
  const dbTemplates = useMemo(
    () => extractList(dbTemplatesResp, ["templates"]),
    [dbTemplatesResp]
  );

  const { data: reprintJobResp } = usePrintJobDetail(urlReprintJobId, {
    enabled: Boolean(urlReprintJobId),
  });
  const reprintJobDoc = reprintJobResp?.data || reprintJobResp || null;

  const createPrintJobMut = useCreatePrintJobMutation();
  const updatePrintJobStatusMut = useUpdatePrintJobStatusMutation();
  const syncPrintersMut = useSyncBarcodePrintersMutation();
  const setDefaultPrinterMut = useSetDefaultBarcodePrinterMutation();
  const createLabelTplMut = useCreateLabelTemplateMutation();

  // Direct Local Print Service State
  const [serviceCfg, setServiceCfg] = useState(() => getStoredPrintServiceConfig());
  const [userSelectedPrinterId, setUserSelectedPrinterId] = useState("");
  const [languageOverride, setLanguageOverride] = useState("AUTO");
  const [activeDirectJob, setActiveDirectJob] = useState(null);
  const [submittingDirect, setSubmittingDirect] = useState(false);

  const jobUnsubRef = useRef(null);
  const toastedTerminalJobsRef = useRef(new Set());

  useEffect(() => {
    return () => {
      jobUnsubRef.current?.();
    };
  }, []);

  const healthQuery = useQuery({
    queryKey: ["localPrintService", "health", serviceCfg.url, serviceCfg.token],
    queryFn: () => checkPrintServiceHealth(serviceCfg.url, serviceCfg.token),
    retry: false,
    staleTime: 10000,
    refetchOnWindowFocus: false,
  });

  const serviceOnline = Boolean(healthQuery.data?.status === "online" && !healthQuery.isError);
  const serviceAuthenticated = Boolean(serviceOnline && healthQuery.data?.authenticated);
  const serviceErrorText = healthQuery.error?.message || "";

  const printersQuery = useQuery({
    queryKey: ["localPrintService", "printers", serviceCfg.url, serviceCfg.token],
    queryFn: () => discoverLocalPrinters({ probe: true }),
    enabled: serviceAuthenticated,
    retry: false,
    staleTime: 15000,
    refetchOnWindowFocus: false,
  });

  const discoveredPrinters = useMemo(
    () => (Array.isArray(printersQuery.data?.printers) ? printersQuery.data.printers : []),
    [printersQuery.data]
  );

  const selectedPrinterId = useMemo(() => {
    if (discoveredPrinters.length === 0) return "";
    if (
      userSelectedPrinterId &&
      discoveredPrinters.some((p) => p.id === userSelectedPrinterId)
    ) {
      return userSelectedPrinterId;
    }
    if (
      serviceCfg.defaultPrinterId &&
      discoveredPrinters.some((p) => p.id === serviceCfg.defaultPrinterId)
    ) {
      return serviceCfg.defaultPrinterId;
    }
    const def = discoveredPrinters.find((p) => p.isDefault);
    return def?.id || discoveredPrinters[0]?.id || "";
  }, [discoveredPrinters, userSelectedPrinterId, serviceCfg.defaultPrinterId]);

  const selectedPrinter = useMemo(
    () => discoveredPrinters.find((p) => p.id === selectedPrinterId) || null,
    [discoveredPrinters, selectedPrinterId]
  );

  const mapPrintersForSync = (list = []) =>
    list.map((p) => ({
      printer_name: p.printerName,
      os_printer_name: p.osPrinterName || p.printerName,
      manufacturer: p.manufacturer || null,
      model_name: p.modelName || null,
      driver_name: p.driverName || null,
      port_name: p.portName || null,
      connection_type: p.connectionType || "UNKNOWN",
      ip_address: p.ipAddress || null,
      port: p.port || null,
      command_language: p.commandLanguage || "AUTO",
      paper_mode: p.paperMode || "roll",
      dpi: p.dpi || 203,
      supports_paper_status: Boolean(p.supportsPaperStatus),
      capabilities_json: {
        supportedLanguages: p.supportedLanguages || [],
        languageConfidence: p.languageConfidence || "unknown",
        isVirtual: Boolean(p.isVirtual),
      },
      last_status: p.status || "Connected",
      last_error_message: p.errorStatus && p.errorStatus !== "None" ? p.errorStatus : null,
    }));

  const handleRefreshPrinters = async (selectPrinterId = null) => {
    const hRes = await healthQuery.refetch();
    if (hRes.data?.status === "online" && hRes.data?.authenticated) {
      const pRes = await printersQuery.refetch();
      const list = pRes.data?.printers || [];
      if (selectPrinterId) {
        setUserSelectedPrinterId(selectPrinterId);
      }
      if (activeCompanyId && list.length > 0) {
        syncPrintersMut
          .mutateAsync({
            company_id: Number(activeCompanyId),
            printers: mapPrintersForSync(list),
          })
          .catch(() => {});
      }
    }
  };

  const handleBackendDefaultPrinterSync = async (printer) => {
    if (!activeCompanyId || !printer) return;
    try {
      const list = discoveredPrinters.length > 0 ? discoveredPrinters : [printer];
      const synced = await syncPrintersMut.mutateAsync({
        company_id: Number(activeCompanyId),
        printers: mapPrintersForSync(list),
      });
      const rows = synced?.data || synced || [];
      const match = Array.isArray(rows)
        ? rows.find(
            (r) =>
              (printer.osPrinterName && r.os_printer_name === printer.osPrinterName) ||
              r.printer_name === printer.printerName
          )
        : null;
      if (match?.id) {
        await setDefaultPrinterMut.mutateAsync(match.id);
      }
    } catch {
      // Non-fatal if ERP backend DB sync is offline
    }
  };

  const tplToConfigPatch = (tpl) => ({
    presetId: tpl.preset_id || "roll_50x25",
    labelWidthMm: Number(tpl.label_width_mm) || 50,
    labelHeightMm: Number(tpl.label_height_mm) || 25,
    printTarget: tpl.print_target || "sheet",
    showBusinessImage: Boolean(tpl.show_business_image),
    businessImageSize: Number(tpl.business_image_size) || 20,
    imageSource: tpl.image_source || "company_logo",
    showBarcode: tpl.show_barcode !== false,
    barcodeHeight: Number(tpl.barcode_height) || 26,
    showQrCode: Boolean(tpl.show_qr_code),
    qrSize: Number(tpl.qr_size) || 34,
    showProductName: tpl.show_product_name !== false,
    productNameSize: Number(tpl.product_name_size) || 9,
    showSku: Boolean(tpl.show_sku),
    skuSize: Number(tpl.sku_size) || 8,
    showVariation: tpl.show_variation !== false,
    variationSize: Number(tpl.variation_size) || 8,
    showPrice: tpl.show_price !== false,
    priceSize: Number(tpl.price_size) || 10,
    showBusinessName: tpl.show_business_name !== false,
    businessNameSize: Number(tpl.business_name_size) || 9,
    customBusinessName: tpl.custom_business_name || "",
    showPackingDate: Boolean(tpl.show_packing_date),
    packingDateSize: Number(tpl.packing_date_size) || 8,
    showLabelBorder: tpl.show_label_border !== false,
  });

  const applyDbTemplateToConfig = (tpl) => {
    if (!tpl) return;
    setSelectedDbTemplateId(String(tpl.id));
    updateConfig(tplToConfigPatch(tpl));
  };

  const config = useMemo(() => {
    let base = localConfig;
    if (!hasLocalConfigOverride) {
      if (urlReprintJobId && reprintJobDoc?.config_snapshot) {
        base = {
          ...localConfig,
          ...reprintJobDoc.config_snapshot,
          presetId: reprintJobDoc.preset_id || reprintJobDoc.config_snapshot.presetId || localConfig.presetId,
          printTarget: reprintJobDoc.print_target || reprintJobDoc.config_snapshot.printTarget || localConfig.printTarget,
        };
      } else if (urlTemplateId && dbTemplates.length > 0) {
        const match = dbTemplates.find((t) => String(t.id) === String(urlTemplateId));
        if (match) {
          base = { ...localConfig, ...tplToConfigPatch(match) };
        }
      }
      if (urlWidthMm > 0 || urlHeightMm > 0) {
        const matchingPreset = LABEL_SHEET_PRESETS.find(
          (p) =>
            p.labelWidthMm === (urlWidthMm || base.labelWidthMm) &&
            p.labelHeightMm === (urlHeightMm || base.labelHeightMm)
        );
        base = {
          ...base,
          ...(matchingPreset ? { presetId: matchingPreset.id } : {}),
          ...(urlWidthMm > 0 ? { labelWidthMm: urlWidthMm } : {}),
          ...(urlHeightMm > 0 ? { labelHeightMm: urlHeightMm } : {}),
        };
      }
    }
    return base;
  }, [
    hasLocalConfigOverride,
    localConfig,
    urlReprintJobId,
    reprintJobDoc,
    urlTemplateId,
    dbTemplates,
    urlWidthMm,
    urlHeightMm,
  ]);

  const businessName = (config.customBusinessName || "").trim() || autoBusinessName;
  const businessLogoUrl = companyDoc?.logoUrl || companyDoc?.logo_url || THERMAL_RECEIPT_LOGO;

  const reprintSeedItems = useMemo(() => {
    if (!urlReprintJobId || !reprintJobDoc?.id) return [];
    return (reprintJobDoc.items || [])
      .map((it, idx) => {
        const uid = `job-${reprintJobDoc.id}-${idx}`;
        const edits = reprintRowEdits[uid];
        if (edits?.dismissed) return null;
        return {
          uid,
          variantId: it.variant_id || null,
          productId: it.product_id || null,
          companyId: reprintJobDoc.company_id || null,
          productName: it.product_name_snapshot,
          variantName: it.variant_name_snapshot || "",
          sku: it.sku_snapshot || "",
          barcode: it.barcode_snapshot || "",
          barcodeType: it.barcode_type_snapshot || "INTERNAL",
          imageUrl: it.image_url_snapshot || null,
          retailPrice: it.unit_price_snapshot ?? null,
          mrp: it.mrp_snapshot ?? null,
          wholesalePrice: it.wholesale_price_snapshot ?? null,
          minSellingPrice: it.min_selling_price_snapshot ?? null,
          qty: Number(it.quantity) || 10,
          packingDate: it.packing_date || "",
          priceGroup: it.price_group || reprintJobDoc.price_group || "RETAIL",
          ...(edits || {}),
        };
      })
      .filter(Boolean);
  }, [urlReprintJobId, reprintJobDoc, reprintRowEdits]);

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

  const customSeedItem = useMemo(() => {
    if (urlVariantId || !urlCustomBarcode || customRowState?.dismissed) return null;
    return {
      uid: `custom-${urlCustomBarcode}`,
      variantId: null,
      productId: null,
      companyId: activeCompanyId ? Number(activeCompanyId) : null,
      productName: urlCustomName || urlCustomBarcode,
      variantName: `${urlCustomType} Custom Tag`,
      sku: urlCustomBarcode,
      barcode: urlCustomBarcode,
      barcodeType: urlCustomType || "CODE128",
      imageUrl: null,
      retailPrice: null,
      mrp: null,
      wholesalePrice: null,
      minSellingPrice: null,
      qty: Number(searchParams.get("qty")) || 10,
      packingDate: "",
      priceGroup: "RETAIL",
      ...(customRowState || {}),
    };
  }, [
    urlVariantId,
    urlCustomBarcode,
    urlCustomName,
    urlCustomType,
    customRowState,
    activeCompanyId,
    searchParams,
  ]);

  const queue = useMemo(() => {
    const list = [];
    if (urlSeedItem && !manualQueue.some((m) => m.variantId === urlSeedItem.variantId)) {
      list.push(urlSeedItem);
    }
    if (customSeedItem && !manualQueue.some((m) => m.uid === customSeedItem.uid)) {
      list.push(customSeedItem);
    }
    for (const rItem of reprintSeedItems) {
      if (!list.some((x) => x.uid === rItem.uid)) {
        list.push(rItem);
      }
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
  }, [urlSeedItem, customSeedItem, reprintSeedItems, manualQueue, resolvePrimaryImage]);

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
    } else if (customSeedItem && item.uid === customSeedItem.uid) {
      setCustomRowState((prev) => ({ ...(prev || {}), ...patch }));
    } else if (reprintSeedItems.some((r) => r.uid === item.uid)) {
      setReprintRowEdits((prev) => ({
        ...prev,
        [item.uid]: { ...(prev[item.uid] || {}), ...patch },
      }));
    } else {
      setManualQueue((prev) => prev.map((r) => (r.uid === item.uid ? { ...r, ...patch } : r)));
    }
  };

  const handleRemoveQueueItem = (item) => {
    if (urlSeedItem && item.uid === urlSeedItem.uid) {
      setUrlRowState({ dismissed: true });
    } else if (customSeedItem && item.uid === customSeedItem.uid) {
      setCustomRowState({ dismissed: true });
    } else if (reprintSeedItems.some((r) => r.uid === item.uid)) {
      setReprintRowEdits((prev) => ({ ...prev, [item.uid]: { dismissed: true } }));
    } else {
      setManualQueue((prev) => prev.filter((r) => r.uid !== item.uid));
    }
  };

  const preset = getPresetById(config.presetId);
  const effectiveWidthMm = Math.max(
    15,
    Math.min(210, Number(config.labelWidthMm) || preset.labelWidthMm || 50)
  );
  const effectiveHeightMm = Math.max(
    10,
    Math.min(297, Number(config.labelHeightMm) || preset.labelHeightMm || 25)
  );
  const effectiveConfig = useMemo(
    () => ({
      ...config,
      labelWidthMm: effectiveWidthMm,
      labelHeightMm: effectiveHeightMm,
    }),
    [config, effectiveWidthMm, effectiveHeightMm]
  );
  const layout = useMemo(
    () =>
      resolveEffectiveLabelLayout(preset, config.printTarget, {
        widthMm: effectiveWidthMm,
        heightMm: effectiveHeightMm,
        gapMm: config.sheetGapMm,
      }),
    [preset, config.printTarget, effectiveWidthMm, effectiveHeightMm, config.sheetGapMm]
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
      labelWidthMm: recPreset.labelWidthMm,
      labelHeightMm: recPreset.labelHeightMm,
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

  const buildPrintableDbItems = (printableItems) =>
    printableItems.map((it) => ({
      product_id: it.productId || null,
      variant_id: it.variantId || null,
      product_name_snapshot: it.productName || "Item",
      variant_name_snapshot: it.variantName || null,
      sku_snapshot: it.sku || null,
      barcode_snapshot: it.barcode || null,
      barcode_type_snapshot: it.barcodeType || "INTERNAL",
      quantity: Math.max(1, Math.floor(Number(it.qty) || 1)),
      price_group: it.priceGroup || "RETAIL",
      unit_price_snapshot: it.retailPrice ?? null,
      mrp_snapshot: it.mrp ?? null,
      wholesale_price_snapshot: it.wholesalePrice ?? null,
      min_selling_price_snapshot: it.minSellingPrice ?? null,
      packing_date: it.packingDate || null,
      image_url_snapshot: it.imageUrl || null,
    }));

  const handleBrowserFallbackPrint = (channel = "browser") => {
    if (totalLabels <= 0) {
      toast.error("Add at least 1 product with a positive label count to print.");
      return;
    }
    printBarcodeLabelsSheet({
      items: queue,
      config: effectiveConfig,
      businessName,
      businessLogoUrl,
    });

    const printableItems = queue.filter((it) => Number(it.qty) > 0);
    if (activeCompanyId && printableItems.length > 0) {
      createPrintJobMut
        .mutateAsync({
          company_id: Number(activeCompanyId),
          label_template_id: selectedDbTemplateId ? Number(selectedDbTemplateId) : null,
          preset_id: preset.id,
          template_name:
            effectiveWidthMm !== preset.labelWidthMm || effectiveHeightMm !== preset.labelHeightMm
              ? `${effectiveWidthMm} × ${effectiveHeightMm} mm Custom`
              : preset.label,
          print_target: layout.isSheetMode ? "sheet" : "roll",
          print_channel: channel,
          paper_size_label: `${effectiveWidthMm} × ${effectiveHeightMm} mm`,
          label_width_mm: effectiveWidthMm,
          label_height_mm: effectiveHeightMm,
          total_sheets: Math.max(1, totalSheets),
          price_group: printableItems[0]?.priceGroup || "RETAIL",
          business_name_snapshot: businessName,
          config_snapshot: effectiveConfig,
          status: "completed",
          submitted_labels: totalLabels,
          completed_labels: null,
          items: buildPrintableDbItems(printableItems),
        })
        .catch(() => {});
    }
  };

  const handleDirectPrint = async () => {
    if (totalLabels <= 0) {
      toast.error("Add at least 1 product with a positive label count to print.");
      return;
    }
    if (!serviceOnline) {
      toast.error("Local Print Service is not running. Please start the service.");
      return;
    }
    if (!serviceAuthenticated) {
      toast.error("Local Print Service pairing token is missing or invalid. Click Printer Settings to pair.");
      return;
    }
    if (!selectedPrinter) {
      toast.error("Select a connected printer in the Printer Connection card.");
      return;
    }
    if (["Disconnected", "Paper Out", "Printer Error"].includes(selectedPrinter.status)) {
      toast.error(
        `Barcode printer is ${selectedPrinter.status.toLowerCase()}. Check the USB or network connection.`
      );
      return;
    }
    if (selectedPrinter.status === "Busy") {
      toast.error("Printer is busy. Please wait.");
      return;
    }

    const effectiveLang =
      languageOverride !== "AUTO"
        ? languageOverride
        : selectedPrinter.commandLanguage || selectedPrinter.detectedLanguage;

    if (
      !effectiveLang ||
      effectiveLang === "UNSUPPORTED" ||
      (Array.isArray(selectedPrinter.supportedLanguages) &&
        selectedPrinter.supportedLanguages.length > 0 &&
        !selectedPrinter.supportedLanguages.includes(effectiveLang))
    ) {
      toast.error("Selected printer does not support the configured print language.");
      return;
    }

    const printableItems = queue.filter((it) => Number(it.qty) > 0);
    setSubmittingDirect(true);

    let dbJobId = null;
    if (activeCompanyId && printableItems.length > 0) {
      try {
        const createdResp = await createPrintJobMut.mutateAsync({
          company_id: Number(activeCompanyId),
          label_template_id: selectedDbTemplateId ? Number(selectedDbTemplateId) : null,
          preset_id: preset.id,
          template_name:
            effectiveWidthMm !== preset.labelWidthMm || effectiveHeightMm !== preset.labelHeightMm
              ? `${effectiveWidthMm} × ${effectiveHeightMm} mm Custom`
              : preset.label,
          print_target: layout.isSheetMode ? "sheet" : "roll",
          print_channel: "direct",
          printer_name: selectedPrinter.printerName,
          printer_connection_type: selectedPrinter.connectionType,
          command_language: effectiveLang,
          paper_size_label: `${effectiveWidthMm} × ${effectiveHeightMm} mm`,
          label_width_mm: effectiveWidthMm,
          label_height_mm: effectiveHeightMm,
          total_sheets: Math.max(1, totalSheets),
          price_group: printableItems[0]?.priceGroup || "RETAIL",
          business_name_snapshot: businessName,
          config_snapshot: effectiveConfig,
          status: "queued",
          submitted_labels: 0,
          completed_labels: null,
          failed_labels: 0,
          started_at: new Date().toISOString(),
          items: buildPrintableDbItems(printableItems),
        });
        dbJobId = createdResp?.data?.id || createdResp?.id || null;
      } catch {
        // Proceed with local print even if backend history log fails
      }
    }

    const mappedItems = printableItems.map((it) => {
      const { label: priceLabel, mrpLabel } = resolveLabelPriceDisplay(it, it.priceGroup);
      return {
        productName: it.productName,
        variantName: it.variantName,
        sku: it.sku,
        barcode: it.barcode,
        barcodeType: it.barcodeType || "INTERNAL",
        qty: Math.max(1, Math.floor(Number(it.qty) || 1)),
        priceLabel,
        mrpLabel,
        sellingPrice: it.retailPrice ?? null,
        packingDate: it.packingDate ? formatPackingDate(it.packingDate) : "",
      };
    });

    try {
      const submitRes = await submitDirectPrintJob({
        printerId: selectedPrinter.id,
        items: mappedItems,
        layoutCfg: {
          widthMm: effectiveWidthMm,
          heightMm: effectiveHeightMm,
          gapMm: layout.gapMm ?? 2,
          pageMarginMm: layout.pageMarginMm ?? 6,
          cols: layout.cols || 1,
          rows: layout.rows || 1,
          paddingMm: effectiveConfig.labelPaddingMm,
          elementGapPx: effectiveConfig.elementGapPx,
          barcodeNumGapPx: effectiveConfig.barcodeNumGapPx,
          contentAlign: effectiveConfig.contentAlign,
          printTarget: layout.isSheetMode ? "sheet" : "roll",
          showBusinessName: effectiveConfig.showBusinessName,
          businessName,
          businessNameSize: effectiveConfig.businessNameSize,
          showProductName: effectiveConfig.showProductName,
          productNameSize: effectiveConfig.productNameSize,
          showVariation: effectiveConfig.showVariation,
          variationSize: effectiveConfig.variationSize,
          showPrice: effectiveConfig.showPrice,
          priceSize: effectiveConfig.priceSize,
          showBarcode: effectiveConfig.showBarcode,
          barcodeHeightPx: effectiveConfig.barcodeHeight,
          showText: true,
          showQrCode: effectiveConfig.showQrCode,
          showSku: effectiveConfig.showSku,
          showPackingDate: effectiveConfig.showPackingDate,
          showLabelBorder: effectiveConfig.showLabelBorder,
          dpi: selectedPrinter.dpi || 203,
          density: selectedPrinter.printDensity || 8,
        },
        commandLanguage: languageOverride,
      });

      const localJob = submitRes?.job;
      if (localJob) {
        setActiveDirectJob({ ...localJob, dbJobId });
        jobUnsubRef.current?.();
        jobUnsubRef.current = subscribePrintJobEvents(localJob.jobId, {
          onUpdate: (liveJob) => {
            setActiveDirectJob({ ...liveJob, dbJobId });
            const isTerminal =
              ["SUBMITTED", "COMPLETED", "PARTIALLY_COMPLETED", "FAILED", "CANCELLED"].includes(
                liveJob.status
              ) && Boolean(liveJob.endTime);

            if (isTerminal && !toastedTerminalJobsRef.current.has(liveJob.jobId)) {
              toastedTerminalJobsRef.current.add(liveJob.jobId);
              if (liveJob.status === "SUBMITTED" || liveJob.status === "COMPLETED") {
                toast.success("Print job submitted successfully.");
              } else if (liveJob.status === "PARTIALLY_COMPLETED") {
                toast.error(
                  `Partial submission: ${liveJob.submittedLabels}/${liveJob.totalLabels} sent. ${
                    liveJob.errorMessage || ""
                  }`
                );
              } else if (liveJob.status === "CANCELLED") {
                toast.info("Print job cancelled.");
              } else {
                toast.error(liveJob.errorMessage || "Print job failed at printer spooler.");
              }

              if (dbJobId) {
                updatePrintJobStatusMut
                  .mutateAsync({
                    id: dbJobId,
                    status: liveJob.status.toLowerCase(),
                    submitted_labels: liveJob.submittedLabels ?? 0,
                    completed_labels: liveJob.completedLabels ?? null,
                    failed_labels: liveJob.failedLabels ?? 0,
                    completed_at: liveJob.endTime || new Date().toISOString(),
                    error_message: liveJob.errorMessage || null,
                    spooler_meta: {
                      externalJobId: liveJob.jobId,
                      transports: liveJob.transports,
                      confirmedBySpooler: liveJob.confirmedBySpooler,
                    },
                  })
                  .catch(() => {});
              }
            }
          },
        });
      }
    } catch (err) {
      const msg = err?.message || "Direct print job failed.";
      toast.error(msg);
      if (dbJobId) {
        updatePrintJobStatusMut
          .mutateAsync({
            id: dbJobId,
            status: "failed",
            failed_labels: totalLabels,
            completed_at: new Date().toISOString(),
            error_message: msg,
          })
          .catch(() => {});
      }
    } finally {
      setSubmittingDirect(false);
    }
  };

  const handleCancelDirectJob = async () => {
    if (!activeDirectJob?.jobId) return;
    try {
      const res = await cancelLocalPrintJob(activeDirectJob.jobId);
      if (res?.job) {
        setActiveDirectJob((prev) => ({ ...res.job, dbJobId: prev?.dbJobId }));
      }
      toast.info("Cancellation requested for active print job.");
    } catch (err) {
      toast.error(err?.message || "Could not cancel print job.");
    }
  };

  const handleSaveAsTemplate = async () => {
    if (!activeCompanyId) return;
    try {
      const created = await createLabelTplMut.mutateAsync({
        company_id: Number(activeCompanyId),
        template_name: `${effectiveWidthMm}×${effectiveHeightMm} mm Custom (${new Date().toLocaleDateString("en-IN")})`,
        category: "custom",
        preset_id: preset.id,
        print_target: config.printTarget || "sheet",
        label_width_mm: effectiveWidthMm,
        label_height_mm: effectiveHeightMm,
        cols: layout.cols || 1,
        rows: layout.rows || 1,
        gap_mm: layout.gapMm ?? 2,
        page_margin_mm: layout.pageMarginMm ?? 6,
        price_group: queue[0]?.priceGroup || "RETAIL",
        show_business_image: Boolean(config.showBusinessImage),
        business_image_size: Number(config.businessImageSize) || 20,
        image_source: config.imageSource || "company_logo",
        show_barcode: config.showBarcode !== false,
        barcode_height: Number(config.barcodeHeight) || 26,
        show_qr_code: Boolean(config.showQrCode),
        qr_size: Number(config.qrSize) || 34,
        show_product_name: config.showProductName !== false,
        product_name_size: Number(config.productNameSize) || 9,
        show_sku: Boolean(config.showSku),
        sku_size: Number(config.skuSize) || 8,
        show_variation: config.showVariation !== false,
        variation_size: Number(config.variationSize) || 8,
        show_price: config.showPrice !== false,
        price_size: Number(config.priceSize) || 10,
        show_business_name: config.showBusinessName !== false,
        business_name_size: Number(config.businessNameSize) || 9,
        custom_business_name: config.customBusinessName || null,
        show_packing_date: Boolean(config.showPackingDate),
        packing_date_size: Number(config.packingDateSize) || 8,
        show_label_border: config.showLabelBorder !== false,
      });
      const tpl = created?.data || created;
      if (tpl?.id) setSelectedDbTemplateId(String(tpl.id));
      toast.success("Saved current layout to Label Templates!");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save label template");
    }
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
            {canSelectCompany && companyOptions.length > 0 && (
              <MasterFilterDropdown
                label="Company"
                icon={Building}
                value={activeCompanyId}
                minWidth="min-w-[190px]"
                options={companyOptions}
                onChange={(val) => setCompanyId(val)}
              />
            )}
            <div className="tooltip tooltip-bottom" data-tip="View saved label print logs">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={History}
                onClick={() => navigate(ROUTES.BARCODE_PRINT_HISTORY)}
              >
                Print History
              </Button>
            </div>
            <div className="tooltip tooltip-bottom" data-tip="Return to Barcode Generator Studio">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={ArrowLeft}
                onClick={() => navigate(ROUTES.BARCODE_GENERATOR)}
              >
                Barcode Generator
              </Button>
            </div>
            <div
              className="tooltip tooltip-bottom"
              data-tip="Fallback: Print using Chrome browser dialog"
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Monitor}
                disabled={totalLabels <= 0}
                onClick={() => handleBrowserFallbackPrint("browser")}
              >
                Browser Print
              </Button>
            </div>
            <div
              className="tooltip tooltip-bottom tooltip-primary"
              data-tip={`Send ${totalLabels || 0} labels directly to connected printer without Chrome dialog`}
            >
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                icon={Printer}
                loading={submittingDirect}
                disabled={totalLabels <= 0}
                onClick={handleDirectPrint}
              >
                PRINT LABELS DIRECTLY
              </Button>
            </div>
          </div>
        }
      />

      {/* PRINTER CONNECTION & DISCOVERY PANEL */}
      <PrinterConnectionCard
        serviceOnline={serviceOnline}
        serviceAuthenticated={serviceAuthenticated}
        serviceError={serviceErrorText}
        printers={discoveredPrinters}
        selectedPrinterId={selectedPrinterId}
        selectedPrinter={selectedPrinter}
        isDiscovering={healthQuery.isFetching || printersQuery.isFetching}
        selectedLanguageOverride={languageOverride}
        onSelectPrinter={(id) => {
          setUserSelectedPrinterId(id);
          setLanguageOverride("AUTO");
        }}
        onLanguageOverrideChange={setLanguageOverride}
        onRefreshPrinters={() => handleRefreshPrinters()}
        onServiceConfigChanged={(cfg) => setServiceCfg(cfg)}
        onPrinterUpdated={(newId) => handleRefreshPrinters(newId)}
        onSetDefaultPrinterBackend={handleBackendDefaultPrinterSync}
        selectedLabelText={`${effectiveWidthMm} × ${effectiveHeightMm} mm (${
          layout.isSheetMode ? "A4 Sheet" : "Thermal Roll"
        })`}
        labelLayoutConfig={{
          widthMm: effectiveWidthMm,
          heightMm: effectiveHeightMm,
          gapMm: layout.gapMm ?? 2,
          dpi: selectedPrinter?.dpi || 203,
          density: selectedPrinter?.printDensity || 8,
          businessName,
          printTarget: layout.isSheetMode ? "sheet" : "roll",
        }}
      />

      {/* LIVE DIRECT PRINT JOB PROGRESS & SPOOLER TELEMETRY */}
      {activeDirectJob && (
        <div className="rounded-3xl bg-base-100 border border-base-300 shadow-xs p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono font-black text-primary text-sm">
                {activeDirectJob.jobId}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase border ${
                  activeDirectJob.status === "FAILED"
                    ? "bg-rose-500/15 text-rose-700 border-rose-500/30"
                    : activeDirectJob.status === "PARTIALLY_COMPLETED"
                    ? "bg-amber-500/15 text-amber-700 border-amber-500/30"
                    : activeDirectJob.status === "CANCELLED"
                    ? "bg-slate-500/15 text-slate-600 border-slate-500/30"
                    : activeDirectJob.status === "COMPLETED" ||
                      (activeDirectJob.status === "SUBMITTED" && activeDirectJob.endTime)
                    ? "bg-emerald-500/15 text-emerald-700 border-emerald-500/30"
                    : "bg-indigo-500/15 text-indigo-700 border-indigo-500/30"
                }`}
              >
                {activeDirectJob.status}
              </span>
              <span className="text-base-content/70 font-semibold">
                {activeDirectJob.printerName} ({activeDirectJob.commandLanguage}) ·{" "}
                {activeDirectJob.labelDimensions}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!activeDirectJob.endTime && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  icon={XCircle}
                  onClick={handleCancelDirectJob}
                >
                  Cancel Print Job
                </Button>
              )}
              {activeDirectJob.endTime && (
                <button
                  type="button"
                  onClick={() => setActiveDirectJob(null)}
                  className="btn btn-xs btn-ghost btn-circle"
                  aria-label="Dismiss Job Status"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="w-full h-2.5 rounded-full bg-base-200 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                activeDirectJob.status === "FAILED"
                  ? "bg-rose-500"
                  : activeDirectJob.status === "PARTIALLY_COMPLETED"
                  ? "bg-amber-500"
                  : "bg-emerald-500"
              }`}
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    ((activeDirectJob.submittedLabels || 0) /
                      Math.max(1, activeDirectJob.totalLabels || 1)) *
                      100
                  )
                )}%`,
              }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1 text-[11px]">
            <div className="p-2 rounded-xl bg-base-200/40">
              <span className="text-base-content/50 block">Total Labels</span>
              <span className="font-mono font-black text-base-content">
                {activeDirectJob.totalLabels}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-base-200/40">
              <span className="text-base-content/50 block">Submitted to Spooler</span>
              <span className="font-mono font-black text-emerald-600">
                {activeDirectJob.submittedLabels ?? 0}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-base-200/40">
              <span className="text-base-content/50 block">Physical Confirm</span>
              <span className="font-mono font-bold text-base-content/80">
                {activeDirectJob.completedLabels != null
                  ? activeDirectJob.completedLabels
                  : "Spooler Accepted"}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-base-200/40">
              <span className="text-base-content/50 block">Failed Labels</span>
              <span className="font-mono font-black text-rose-600">
                {activeDirectJob.failedLabels ?? 0}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-base-200/40">
              <span className="text-base-content/50 block">Start Time</span>
              <span className="font-mono font-semibold text-base-content">
                {activeDirectJob.startTime
                  ? new Date(activeDirectJob.startTime).toLocaleTimeString("en-IN")
                  : "—"}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-base-200/40">
              <span className="text-base-content/50 block">End Time</span>
              <span className="font-mono font-semibold text-base-content">
                {activeDirectJob.endTime
                  ? new Date(activeDirectJob.endTime).toLocaleTimeString("en-IN")
                  : "In Progress..."}
              </span>
            </div>
          </div>

          {activeDirectJob.errorMessage && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{activeDirectJob.errorMessage}</span>
            </div>
          )}
        </div>
      )}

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
                        <FormSelect
                          size="sm"
                          required
                          searchable={false}
                          minMenuWidth={190}
                          value={item.priceGroup}
                          options={SELLING_PRICE_GROUPS.map((g) => ({
                            value: g.value,
                            label: g.label,
                          }))}
                          onChange={(val) =>
                            handleUpdateQueueItem(item, { priceGroup: val })
                          }
                        />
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
            <div className="flex items-center gap-2">
              <div className="tooltip tooltip-top tooltip-primary" data-tip="Save current layout to Label Templates">
                <button
                  type="button"
                  onClick={handleSaveAsTemplate}
                  disabled={createLabelTplMut.isPending}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                >
                  <Save className="w-3 h-3" />
                  Save
                </button>
              </div>
              <div className="tooltip tooltip-left" data-tip="Reset all label settings to defaults">
                <button
                  type="button"
                  onClick={() => {
                    setHasLocalConfigOverride(true);
                    setLocalConfig(saveLabelPrintConfig({ ...DEFAULT_LABEL_CONFIG }));
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-base-content/60 hover:text-primary cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
            </div>
          </div>

          {dbTemplates.length > 0 && (
            <FormSelect
              size="sm"
              label="Load Saved Label Template"
              value={selectedDbTemplateId}
              placeholder="Choose Saved Template..."
              searchPlaceholder="Search saved templates..."
              options={dbTemplates.map((t) => ({
                value: String(t.id),
                label: t.template_name,
                sub: `${t.label_width_mm} × ${t.label_height_mm} mm · ${t.print_target}`,
              }))}
              onChange={(val) => {
                const found = dbTemplates.find((t) => String(t.id) === String(val));
                if (found) applyDbTemplateToConfig(found);
                else setSelectedDbTemplateId("");
              }}
            />
          )}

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

          {/* All 26+ Standard Barcode Sheet / Roll Sizes Selector + Manual Width / Height (mm) */}
          <div className="pt-1 space-y-3">
            <FormSelect
              size="sm"
              required
              searchable={true}
              label="All Label Sizes (Thermal Roll & A4 Sheet)"
              value={config.presetId}
              searchPlaceholder="Search 25×15, 50×25, A4 sheet..."
              options={[
                ...RECOMMENDED_TEXTILE_PRESETS.map((p) => ({
                  value: p.id,
                  label: p.firstChoice ? `★ ${p.label}` : p.label,
                  sub: "Recommended Textile Size",
                })),
                ...thermalCatalogPresets.map((p) => ({
                  value: p.id,
                  label: p.label,
                  sub: "Standard Thermal Roll",
                })),
                ...multiRollPresets.map((p) => ({
                  value: p.id,
                  label: p.label,
                  sub: "Multi-Up Roll",
                })),
                ...a4SheetPresets.map((p) => ({
                  value: p.id,
                  label: p.label,
                  sub: "A4 Sticker Sheet",
                })),
              ]}
              onChange={(val) => handleSelectPreset(val, false)}
            />

            <div className="rounded-2xl border border-base-300 bg-base-200/35 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-base-content/80">One Sticker Measure (mm)</span>
                <span className="font-mono font-black text-primary">
                  {effectiveWidthMm} × {effectiveHeightMm} mm
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-base-content/65 block mb-1">
                    Width (mm)
                  </label>
                  <label className="input input-xs input-bordered flex items-center gap-1 rounded-lg font-mono font-bold">
                    <input
                      type="number"
                      min={15}
                      max={210}
                      step="0.5"
                      value={config.labelWidthMm ?? effectiveWidthMm}
                      onChange={(e) => updateConfig({ labelWidthMm: e.target.value })}
                      onBlur={() => updateConfig({ labelWidthMm: effectiveWidthMm })}
                      className="w-full bg-transparent focus:outline-none"
                    />
                    <span className="text-[10px] text-base-content/50">mm</span>
                  </label>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-base-content/65 block mb-1">
                    Height (mm)
                  </label>
                  <label className="input input-xs input-bordered flex items-center gap-1 rounded-lg font-mono font-bold">
                    <input
                      type="number"
                      min={10}
                      max={297}
                      step="0.5"
                      value={config.labelHeightMm ?? effectiveHeightMm}
                      onChange={(e) => updateConfig({ labelHeightMm: e.target.value })}
                      onBlur={() => updateConfig({ labelHeightMm: effectiveHeightMm })}
                      className="w-full bg-transparent focus:outline-none"
                    />
                    <span className="text-[10px] text-base-content/50">mm</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Label Spacing & Content Alignment Controls */}
            <div className="rounded-2xl border border-base-300 bg-base-200/35 p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-base-content/80">Spacing &amp; Alignment</span>
                <div className="tooltip tooltip-top" data-tip="Align text & barcode inside sticker">
                  <div className="join rounded-lg border border-base-300 bg-base-100 p-0.5">
                    {["left", "center", "right"].map((al) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() => updateConfig({ contentAlign: al })}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize cursor-pointer transition-colors ${
                          (config.contentAlign || "center") === al
                            ? "bg-primary text-primary-content shadow-2xs"
                            : "text-base-content/65 hover:text-base-content"
                        }`}
                      >
                        {al}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-base-content/65 block mb-1">
                    Inner Pad (mm)
                  </label>
                  <input
                    type="number"
                    min={0.4}
                    max={6}
                    step="0.2"
                    value={config.labelPaddingMm ?? 1.5}
                    onChange={(e) => updateConfig({ labelPaddingMm: e.target.value })}
                    onBlur={() =>
                      updateConfig({
                        labelPaddingMm: Math.max(0.4, Math.min(6, Number(config.labelPaddingMm) || 1.5)),
                      })
                    }
                    className="input input-xs input-bordered w-full rounded-lg font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-base-content/65 block mb-1">
                    Line Gap (px)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={8}
                    step="0.5"
                    value={config.elementGapPx ?? 2}
                    onChange={(e) => updateConfig({ elementGapPx: e.target.value })}
                    onBlur={() =>
                      updateConfig({
                        elementGapPx: Math.max(0, Math.min(8, Number(config.elementGapPx) || 0)),
                      })
                    }
                    className="input input-xs input-bordered w-full rounded-lg font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-base-content/65 block mb-1">
                    Code-Number Gap (px)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={6}
                    step="0.5"
                    value={config.barcodeNumGapPx ?? 2}
                    onChange={(e) => updateConfig({ barcodeNumGapPx: e.target.value })}
                    onBlur={() =>
                      updateConfig({
                        barcodeNumGapPx: Math.max(
                          0.5,
                          Math.min(6, Number(config.barcodeNumGapPx) || 2)
                        ),
                      })
                    }
                    className="input input-xs input-bordered w-full rounded-lg font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-base-content/65 block mb-1">
                    Sticker Sheet Gap (mm)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step="0.5"
                    value={config.sheetGapMm ?? 2.5}
                    onChange={(e) => updateConfig({ sheetGapMm: e.target.value })}
                    onBlur={() =>
                      updateConfig({
                        sheetGapMm: Math.max(0, Math.min(10, Number(config.sheetGapMm) || 0)),
                      })
                    }
                    className="input input-xs input-bordered w-full rounded-lg font-mono font-bold"
                  />
                </div>
              </div>
            </div>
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
                    <FormSelect
                      size="sm"
                      required
                      searchable={false}
                      minMenuWidth={200}
                      label="Image Source"
                      value={config.imageSource}
                      options={[
                        { value: "company_logo", label: "Store / Company Logo" },
                        { value: "product_image", label: "Product Variant Photo" },
                      ]}
                      onChange={(val) => updateConfig({ imageSource: val })}
                    />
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
                One label:{" "}
                <span className="font-mono font-bold text-primary">
                  {effectiveWidthMm} × {effectiveHeightMm} mm
                </span>{" "}
                · {totalLabels} total label(s) queued
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="tooltip tooltip-top"
                data-tip="Switch between 1:1 physical mm or zoomed preview"
              >
                <div className="join rounded-xl border border-base-300 bg-base-200/40 p-0.5">
                  {[1, 1.25, 1.5].map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setPreviewScale(sc)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                        previewScale === sc
                          ? "bg-primary text-primary-content shadow-2xs"
                          : "text-base-content/65 hover:text-base-content"
                      }`}
                    >
                      {sc === 1 ? "1:1 mm" : `${sc}×`}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                icon={Printer}
                loading={submittingDirect}
                disabled={totalLabels <= 0}
                onClick={handleDirectPrint}
              >
                PRINT LABELS DIRECTLY
              </Button>
              <div
                className="tooltip tooltip-top"
                data-tip="Fallback: Print using Chrome browser print dialog"
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Monitor}
                  disabled={totalLabels <= 0}
                  onClick={() => handleBrowserFallbackPrint("browser")}
                >
                  Browser Print
                </Button>
              </div>
              <div
                className="tooltip tooltip-top"
                data-tip="Fallback: Save / export printable A4 or label sheet as PDF via print preview"
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={FileDown}
                  disabled={totalLabels <= 0}
                  onClick={() => handleBrowserFallbackPrint("pdf")}
                >
                  PDF
                </Button>
              </div>
              <div
                className="tooltip tooltip-top tooltip-primary"
                data-tip="Switch between A4 Sheet Packing vs 1-Up Direct Thermal Roll"
              >
                <button
                  type="button"
                  onClick={() =>
                    updateConfig({
                      printTarget: config.printTarget === "roll" ? "sheet" : "roll",
                    })
                  }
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
              </div>
              <div className="tooltip tooltip-top" data-tip="Toggle 2D QR Code beside barcode">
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
          </div>

          {/* Info Summary Banner */}
          <div className="px-4 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-800 dark:text-sky-200 text-xs font-semibold flex items-center justify-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            {totalLabels > 0 ? (
              <span>
                Showing {Math.min(totalLabels, PREVIEW_CAP)}
                {totalLabels > PREVIEW_CAP ? ` of ${totalLabels}` : ""} labels ·{" "}
                {!layout.isSheetMode
                  ? `Direct Thermal Roll (${effectiveWidthMm} × ${effectiveHeightMm} mm, 1 tag per feed)`
                  : `Packed ${layout.cols} × ${layout.rows} of ${effectiveWidthMm} × ${effectiveHeightMm} mm (${layout.perSheet}/A4 sheet · ${totalSheets} A4 page${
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
              <div className="bg-white text-slate-900 rounded-xl shadow-sm p-3 mx-auto w-fit min-w-full flex flex-col items-center">
                {(() => {
                  const previewCols = layout.isSheetMode
                    ? Math.min(layout.cols, previewScale > 1.2 ? 3 : layout.cols)
                    : effectiveWidthMm >= 70
                    ? 2
                    : effectiveWidthMm <= 26
                    ? 4
                    : 3;
                  const geo = resolveLabelGeometryMetrics(
                    effectiveConfig,
                    effectiveWidthMm,
                    effectiveHeightMm
                  );
                  const previewGapMm =
                    config.sheetGapMm != null && config.sheetGapMm !== ""
                      ? Math.max(0, Math.min(12, Number(config.sheetGapMm)))
                      : layout.gapMm || 2;

                  return (
                    <div
                      className="grid justify-center"
                      style={{
                        gridTemplateColumns: `repeat(${previewCols}, ${effectiveWidthMm * previewScale}mm)`,
                        gap: `${previewGapMm}mm`,
                      }}
                    >
                      {previewItems.map(({ key, item, priceInfo, packDateStr }) => {
                        const imgSrc =
                          config.imageSource === "product_image"
                            ? item.imageUrl || ""
                            : businessLogoUrl || THERMAL_RECEIPT_LOGO;
                        const hasTopBlock =
                          (config.showBusinessImage && imgSrc) ||
                          config.showBusinessName ||
                          config.showProductName ||
                          (config.showVariation && item.variantName) ||
                          (config.showPrice && priceInfo.label);
                        const hasFooter =
                          (config.showSku && item.sku) ||
                          (config.showPackingDate && packDateStr);

                        return (
                          <div
                            key={key}
                            style={{
                              width: `${effectiveWidthMm * previewScale}mm`,
                              height: `${effectiveHeightMm * previewScale}mm`,
                            }}
                            className="relative shrink-0"
                          >
                            <div
                              style={{
                                width: `${effectiveWidthMm}mm`,
                                height: `${effectiveHeightMm}mm`,
                                transform: `scale(${previewScale})`,
                                transformOrigin: "top left",
                                boxSizing: "border-box",
                                padding: geo.padCss,
                                alignItems: geo.flexAlign,
                                textAlign: geo.align,
                                gap: `${Math.max(1, geo.elementGapPx)}px`,
                              }}
                              className={`rounded-sm flex flex-col justify-between bg-white overflow-hidden ${
                                config.showLabelBorder
                                  ? "border border-dashed border-slate-400"
                                  : "border border-slate-200"
                              }`}
                            >
                              {hasTopBlock && (
                                <div
                                  className="flex flex-col w-full shrink-0"
                                  style={{
                                    alignItems: geo.flexAlign,
                                    gap: `${geo.elementGapPx}px`,
                                  }}
                                >
                                  {((config.showBusinessImage && imgSrc) || config.showBusinessName) && (
                                    <div
                                      className="flex items-center gap-1 w-full shrink-0 overflow-hidden"
                                      style={{ justifyContent: geo.justifyCss }}
                                    >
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
                                          className="font-black uppercase tracking-tight text-slate-900 leading-[1.15] truncate"
                                          style={{ fontSize: `${config.businessNameSize}px` }}
                                        >
                                          {businessName}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {config.showProductName && (
                                    <div
                                      className="font-bold text-slate-800 leading-[1.15] truncate max-w-full shrink-0"
                                      style={{ fontSize: `${config.productNameSize}px` }}
                                    >
                                      {item.productName}
                                    </div>
                                  )}

                                  {config.showVariation && item.variantName && (
                                    <div
                                      className="font-semibold text-slate-500 leading-[1.14] truncate max-w-full shrink-0"
                                      style={{ fontSize: `${config.variationSize}px` }}
                                    >
                                      {item.variantName}
                                    </div>
                                  )}

                                  {config.showPrice && priceInfo.label && (
                                    <div
                                      className="font-extrabold text-slate-900 leading-[1.15] flex items-baseline gap-1.5 whitespace-nowrap shrink-0 max-w-full overflow-hidden"
                                      style={{
                                        fontSize: `${config.priceSize}px`,
                                        justifyContent: geo.justifyCss,
                                      }}
                                    >
                                      <span>{priceInfo.label}</span>
                                      {priceInfo.mrpLabel && (
                                        <span className="text-[0.78em] text-slate-400 line-through font-semibold">
                                          {priceInfo.mrpLabel}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}

                              {(config.showBarcode || config.showQrCode) && (
                                <div
                                  className={`flex items-center gap-1.5 w-full max-w-full shrink-0 ${
                                    !hasTopBlock ? "my-auto" : !hasFooter ? "mt-auto" : ""
                                  }`}
                                  style={{ justifyContent: geo.justifyCss }}
                                >
                                  {config.showBarcode && item.barcode && (
                                    <div
                                      className="flex flex-col max-w-full shrink-0"
                                      style={{
                                        width: config.showQrCode ? "74%" : "94%",
                                        alignItems: geo.flexAlign,
                                        gap: `${geo.barcodeNumGapPx}px`,
                                      }}
                                    >
                                      <PreviewBarcodeSvg
                                        code={item.barcode}
                                        height={geo.barHeightPx}
                                      />
                                      <span
                                        className="font-mono font-bold tracking-wider text-slate-900 leading-[1.05] whitespace-nowrap w-full"
                                        style={{
                                          fontSize: `${geo.codeNumFontPx}px`,
                                          textAlign: geo.align,
                                        }}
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

                              {hasFooter && (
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
                              )}
                            </div>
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
