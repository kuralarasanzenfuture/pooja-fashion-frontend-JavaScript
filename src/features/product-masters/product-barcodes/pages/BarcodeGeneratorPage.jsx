import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Wand2,
  ScanBarcode,
  Printer,
  Copy,
  Check,
  Download,
  RefreshCw,
  Layers,
  CheckCircle2,
  AlertCircle,
  ScanLine,
  ArrowRight,
  Sparkles,
  FileCode2,
  ExternalLink,
  Save,
  PlusCircle,
  Building,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import FormSelect from "../../products/components/FormSelect.jsx";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import { usePosPrimaryImages } from "../../../pos/hooks/usePosPrimaryImages.js";
import {
  useProductBarcodesList,
  useMissingBarcodeVariants,
  useBarcodeTemplatesList,
  useBarcodeSettings,
  usePreviewBarcodeMutation,
  useAutoGenerateBarcodeMutation,
  useCreateBarcodeTemplateMutation,
  useToggleBarcodeStatusMutation,
  useSetPrimaryBarcodeMutation,
  useDeleteBarcodeMutation,
} from "../hooks/useProductBarcodes.js";
import barcodeService from "../services/barcodeService.js";
import {
  BarcodeSvgPreview,
  BarcodeItemThumb,
  ProductBarcodeTableView,
  ProductBarcodeScanModal,
  ProductBarcodeDeleteModal,
  ProductBarcodeFormModal,
} from "../components/index.js";
import { BARCODE_TYPE_OPTIONS, BARCODE_TYPE_STYLES, getBarcodeErrorMessage } from "../utils/barcodeHelper.js";
import {
  buildStickerSvgMarkup,
  printBarcodeTag,
  formatCurrency,
} from "../../product-variants/utils/variantHelper.js";

const extractList = (resp, keys = []) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  for (const k of keys) {
    if (Array.isArray(resp?.[k])) return resp[k];
    if (Array.isArray(resp?.data?.[k])) return resp.data[k];
  }
  return [];
};

const STUDIO_TABS = [
  { id: "generator", label: "Generate Studio", icon: Wand2 },
  { id: "catalog", label: "Generated Catalog", icon: Layers },
];

export default function BarcodeGeneratorPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedTemplateId = searchParams.get("template_id") || "";

  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [companyId, setCompanyId] = useState(userCompanyId ? String(userCompanyId) : "");
  const [activeTab, setActiveTab] = useState("generator");

  // Generator & visual style controls (pure defaults + user overrides)
  const [selectedTemplateId, setSelectedTemplateId] = useState(() =>
    preselectedTemplateId ? preselectedTemplateId : null
  );
  const [encodingOverrides, setEncodingOverrides] = useState({});
  const [styleOverrides, setStyleOverrides] = useState({});

  const [targetMode, setTargetMode] = useState("single"); // 'single' | 'missing_batch'
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [selectedMissingIds, setSelectedMissingIds] = useState([]);
  const [missingSearch, setMissingSearch] = useState("");
  const [customValueInput, setCustomValueInput] = useState("KRT2041-M");
  const [hasTypedCustomValue, setHasTypedCustomValue] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [previewScale, setPreviewScale] = useState(1);

  // Catalog tab controls
  const [catalogSearch, setCatalogSearch] = useState("");
  const [page, setPage] = useState(1);
  const [scanOpen, setScanOpen] = useState(false);
  const [formModal, setFormModal] = useState({ isOpen: false, data: null });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, data: null });
  const [togglingId, setTogglingId] = useState(null);
  const [settingPrimaryId, setSettingPrimaryId] = useState(null);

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

  const { data: settingsResp } = useBarcodeSettings(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const settings = settingsResp?.data || settingsResp || null;

  const { data: templatesResp } = useBarcodeTemplatesList(
    { ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}), is_active: true, limit: 50 },
    { enabled: Boolean(activeCompanyId) }
  );
  const templates = useMemo(() => extractList(templatesResp, ["templates"]), [templatesResp]);

  const activeTemplateObj = useMemo(() => {
    if (selectedTemplateId === "") return null;
    if (selectedTemplateId) {
      return templates.find((t) => String(t.id) === String(selectedTemplateId)) || null;
    }
    return templates.find((t) => t.is_default) || null;
  }, [templates, selectedTemplateId]);

  const effectiveSelectedTemplateId =
    selectedTemplateId !== null ? selectedTemplateId : activeTemplateObj ? String(activeTemplateObj.id) : "";

  const barcodeType =
    encodingOverrides.barcodeType ??
    activeTemplateObj?.barcode_type ??
    settings?.default_barcode_type ??
    "INTERNAL";
  const prefix =
    encodingOverrides.prefix ?? activeTemplateObj?.prefix ?? settings?.barcode_prefix ?? "890";
  const codeLength = Number(
    encodingOverrides.codeLength ?? activeTemplateObj?.code_length ?? settings?.code_length ?? 13
  );
  const separator = encodingOverrides.separator ?? activeTemplateObj?.separator ?? "";
  const includeCheckDigit =
    encodingOverrides.includeCheckDigit ?? activeTemplateObj?.include_check_digit ?? true;

  const setBarcodeType = (val) => {
    setHasTypedCustomValue(false);
    setEncodingOverrides((p) => ({ ...p, barcodeType: val }));
  };
  const setPrefix = (val) => {
    setHasTypedCustomValue(false);
    setEncodingOverrides((p) => ({ ...p, prefix: val }));
  };
  const setCodeLength = (val) => {
    setHasTypedCustomValue(false);
    setEncodingOverrides((p) => ({ ...p, codeLength: val }));
  };
  const setSeparator = (val) => {
    setHasTypedCustomValue(false);
    setEncodingOverrides((p) => ({ ...p, separator: val }));
  };

  // Live visual styling + physical mm sticker measurement (defaults to 38 × 25 mm regular clothing sticker)
  const labelWidthInput = styleOverrides.labelWidthMm ?? 38;
  const labelHeightInput = styleOverrides.labelHeightMm ?? 25;
  const labelWidthMm = Math.max(15, Math.min(210, Number(labelWidthInput) || 38));
  const labelHeightMm = Math.max(10, Math.min(297, Number(labelHeightInput) || 25));
  const showTitle = styleOverrides.showTitle ?? true;
  const barColor = styleOverrides.barColor ?? activeTemplateObj?.foreground_color ?? "#0f172a";
  const backgroundColor =
    styleOverrides.backgroundColor ?? activeTemplateObj?.background_color ?? "#ffffff";
  const barWidth = Number(styleOverrides.barWidth ?? activeTemplateObj?.bar_width_px ?? 1.5);
  const barHeight = Number(styleOverrides.barHeight ?? activeTemplateObj?.bar_height_px ?? 40);
  const fontSize = Number(styleOverrides.fontSize ?? activeTemplateObj?.font_size_px ?? 9);
  const quietZone = Number(styleOverrides.quietZone ?? activeTemplateObj?.quiet_zone_px ?? 3);
  const showNumber =
    styleOverrides.showNumber ??
    (activeTemplateObj?.show_human_readable !== undefined
      ? Boolean(activeTemplateObj.show_human_readable)
      : true);
  const textAlign = styleOverrides.textAlign ?? activeTemplateObj?.text_align ?? "center";

  const setBarStyle = (patch) => setStyleOverrides((p) => ({ ...p, ...patch }));

  const { data: missingResp, isFetching: loadingMissing } = useMissingBarcodeVariants(
    {
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
      ...(missingSearch.trim() ? { search: missingSearch.trim() } : {}),
      limit: 100,
    },
    { enabled: Boolean(activeCompanyId) }
  );
  const missingVariants = useMemo(() => extractList(missingResp), [missingResp]);

  const { data: variantsResp } = useProductVariants(
    {
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
      is_active: true,
      limit: 100,
    },
    { enabled: Boolean(activeCompanyId) }
  );
  const allVariants = useMemo(() => extractList(variantsResp, ["variants", "items"]), [variantsResp]);

  const selectedVariantObj = useMemo(
    () =>
      allVariants.find((v) => String(v.id) === String(selectedVariantId)) ||
      allVariants[0] ||
      null,
    [allVariants, selectedVariantId]
  );

  const { data: barcodesResp, isLoading: loadingBarcodes, refetch: refetchBarcodes } = useProductBarcodesList(
    {
      page,
      limit: 15,
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
      ...(catalogSearch.trim() ? { search: catalogSearch.trim() } : {}),
      sortBy: "created_at",
      sortOrder: "desc",
    },
    { enabled: Boolean(activeCompanyId) }
  );
  const barcodes = useMemo(() => extractList(barcodesResp, ["barcodes", "items"]), [barcodesResp]);
  const totalBarcodes = barcodesResp?.meta?.total ?? barcodesResp?.total ?? barcodes.length;

  const { data: livePreviewResp } = useQuery({
    queryKey: [
      "barcodeGeneratorPreview",
      activeCompanyId,
      selectedVariantObj?.id || "",
      barcodeType,
      prefix,
      codeLength,
      separator,
      includeCheckDigit,
    ],
    queryFn: () =>
      barcodeService.previewGeneratedBarcode({
        ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
        ...(selectedVariantObj?.id ? { variant_id: Number(selectedVariantObj.id) } : {}),
        ...(selectedVariantObj?.sku ? { sku: selectedVariantObj.sku } : {}),
        barcode_type: barcodeType,
        prefix,
        code_length: Number(codeLength) || 13,
        separator,
        include_check_digit: includeCheckDigit,
      }),
    enabled: Boolean(activeCompanyId),
    staleTime: 1000 * 30,
  });

  const previewCode = hasTypedCustomValue
    ? customValueInput || "8900010010247"
    : selectedVariantObj?.primary_barcode ||
      livePreviewResp?.data?.barcode ||
      livePreviewResp?.barcode ||
      customValueInput ||
      "KRT2041-M";

  const previewMut = usePreviewBarcodeMutation();
  const autoGenMut = useAutoGenerateBarcodeMutation();
  const createTemplateMut = useCreateBarcodeTemplateMutation();
  const toggleMut = useToggleBarcodeStatusMutation();
  const primaryMut = useSetPrimaryBarcodeMutation();
  const deleteMut = useDeleteBarcodeMutation();

  const handleRefreshPreview = async () => {
    try {
      const resp = await previewMut.mutateAsync({
        ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
        ...(selectedVariantObj?.id ? { variant_id: Number(selectedVariantObj.id) } : {}),
        ...(selectedVariantObj?.sku ? { sku: selectedVariantObj.sku } : {}),
        barcode_type: barcodeType,
        prefix,
        code_length: Number(codeLength) || 13,
        separator,
        include_check_digit: includeCheckDigit,
      });
      const data = resp?.data || resp;
      if (data?.barcode) {
        setCustomValueInput(data.barcode);
        setHasTypedCustomValue(true);
      }
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Failed to preview format"));
    }
  };

  const handleApplyTemplatePreset = (tplId) => {
    setSelectedTemplateId(tplId);
    setEncodingOverrides({});
    setStyleOverrides({});
    setHasTypedCustomValue(false);
  };

  const handleGenerateSingle = async () => {
    const targetVar = selectedVariantObj;
    if (!targetVar?.id) {
      toast.error("Please select a product variant to generate a barcode.");
      return;
    }
    try {
      const resp = await autoGenMut.mutateAsync({
        ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
        variant_id: Number(targetVar.id),
        ...(effectiveSelectedTemplateId ? { barcode_template_id: Number(effectiveSelectedTemplateId) } : {}),
        barcode_type: barcodeType,
        prefix,
        code_length: Number(codeLength) || 13,
        separator,
        include_check_digit: includeCheckDigit,
        is_primary: !targetVar.primary_barcode,
      });
      const created = resp?.data || resp;
      if (created?.barcode) {
        setCustomValueInput(created.barcode);
        setHasTypedCustomValue(true);
      }
      toast.success(`Generated & saved barcode ${created?.barcode || ""} for ${targetVar.sku || targetVar.variant_name}`);
      refetchBarcodes();
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Failed to generate barcode"));
    }
  };

  const handleGenerateBatchMissing = async (generateAll = false) => {
    const ids = generateAll ? missingVariants.map((m) => Number(m.variant_id || m.id)) : selectedMissingIds;
    if (ids.length === 0) {
      toast.error("Select at least one missing variant (or click Generate All Missing).");
      return;
    }
    try {
      const resp = await autoGenMut.mutateAsync({
        ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
        ...(generateAll ? {} : { variant_ids: ids }),
        ...(effectiveSelectedTemplateId ? { barcode_template_id: Number(effectiveSelectedTemplateId) } : {}),
        barcode_type: barcodeType,
        prefix,
        code_length: Number(codeLength) || 13,
        separator,
        include_check_digit: includeCheckDigit,
        is_primary: true,
      });
      const data = resp?.data || resp;
      const count = data?.generated_count ?? (Array.isArray(data?.barcodes) ? data.barcodes.length : ids.length);
      toast.success(`Generated ${count} unique barcode(s) on backend!`);
      setSelectedMissingIds([]);
      refetchBarcodes();
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Batch generation failed"));
    }
  };

  const handleCopy = (value, key = "preview") => {
    if (!value) return;
    navigator.clipboard.writeText(String(value));
    setCopiedKey(key);
    toast.success("Copied barcode to clipboard");
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const activeStickerTitle = showTitle
    ? (!hasTypedCustomValue && selectedVariantObj?.product_name) || ""
    : "";

  const buildStyledSvgMarkup = () =>
    buildStickerSvgMarkup({
      code: previewCode,
      widthMm: labelWidthMm,
      heightMm: labelHeightMm,
      title: activeStickerTitle,
      showTitle,
      height: barHeight,
      barHeight,
      barWidth,
      barColor,
      backgroundColor,
      showText: showNumber,
      fontSize,
      textAlign,
      quietZone,
    });

  const handleDownloadSvg = () => {
    const svg = buildStyledSvgMarkup();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `barcode-${previewCode}-${labelWidthMm}x${labelHeightMm}mm.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${labelWidthMm}×${labelHeightMm}mm SVG label`);
  };

  const handleOpenSvg = () => {
    const svg = buildStyledSvgMarkup();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleAddToPrintQueue = () => {
    if (!previewCode.trim()) {
      toast.error("Enter or generate a barcode value first.");
      return;
    }
    const dimParams = `&w_mm=${encodeURIComponent(labelWidthMm)}&h_mm=${encodeURIComponent(labelHeightMm)}`;
    if (selectedVariantObj?.id && !hasTypedCustomValue) {
      navigate(
        `${ROUTES.BARCODE_PRINT}?variant_id=${selectedVariantObj.id}&barcode=${encodeURIComponent(previewCode.trim())}&qty=10${dimParams}`
      );
      return;
    }
    navigate(
      `${ROUTES.BARCODE_PRINT}?custom_barcode=${encodeURIComponent(previewCode.trim())}&custom_name=${encodeURIComponent(
        selectedVariantObj?.product_name || previewCode.trim()
      )}&custom_type=${encodeURIComponent(barcodeType)}&qty=10${dimParams}`
    );
  };

  const handleSaveCurrentAsTemplate = async () => {
    if (!activeCompanyId) return;
    try {
      const resp = await createTemplateMut.mutateAsync({
        company_id: Number(activeCompanyId),
        template_name: `${barcodeType} Custom (${prefix || "AUTO"} · ${barHeight}px)`,
        barcode_type: barcodeType,
        prefix: prefix || "890",
        code_length: Number(codeLength) || 13,
        separator: separator || "",
        include_check_digit: Boolean(includeCheckDigit),
        bar_width_px: Math.min(5, Math.max(1, Number(barWidth) || 2)),
        bar_height_px: Math.min(120, Math.max(14, Math.round(Number(barHeight) || 36))),
        font_size_px: Math.min(24, Math.max(6, Math.round(Number(fontSize) || 11))),
        quiet_zone_px: Math.min(30, Math.max(0, Math.round(Number(quietZone) || 8))),
        show_human_readable: Boolean(showNumber),
        text_align: textAlign || "center",
        foreground_color: barColor,
        background_color: backgroundColor,
        description: `Custom barcode style saved from Barcode Generator (Value: ${previewCode})`,
      });
      const created = resp?.data || resp;
      if (created?.id) {
        setSelectedTemplateId(String(created.id));
      }
      toast.success("Saved barcode styling to Barcode Templates!");
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Failed to save barcode template"));
    }
  };

  const toggleSelectMissing = (id) => {
    const numId = Number(id);
    setSelectedMissingIds((prev) =>
      prev.includes(numId) ? prev.filter((x) => x !== numId) : [...prev, numId]
    );
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Barcode Generator Studio"
        subtitle="Generate GS1 EAN-13, Code 128, Code 39, UPC-A, and Smart QR codes for textile variants & batch missing SKUs."
        breadcrumbs={[
          { label: "Dashboard", href: ROUTES.DASHBOARD },
          { label: "Barcode & Labels", href: ROUTES.BARCODE_GENERATOR },
          { label: "Barcode Generator" },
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
            <div className="tooltip tooltip-bottom" data-tip="Test garment barcode with POS scanner">
              <Button type="button" variant="outline" size="sm" icon={ScanLine} onClick={() => setScanOpen(true)}>
                POS Scan Test
              </Button>
            </div>
            <div className="tooltip tooltip-bottom" data-tip="Manage saved encoding templates">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={FileCode2}
                onClick={() => navigate(ROUTES.BARCODE_TEMPLATES)}
              >
                Barcode Templates
              </Button>
            </div>
            <div className="tooltip tooltip-bottom tooltip-primary" data-tip="Open batch sticker print studio">
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                icon={Printer}
                onClick={() => navigate(ROUTES.BARCODE_PRINT)}
              >
                Print Barcodes
              </Button>
            </div>
          </div>
        }
      />

      {/* KPI Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-base-100 border border-base-300 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">Active Barcodes</p>
            <p className="text-2xl font-black text-base-content mt-0.5 tabular-nums">{totalBarcodes}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <ScanBarcode className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-base-100 border border-base-300 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">Missing Barcodes</p>
            <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
              {missingVariants.length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-base-100 border border-base-300 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">Symbology Templates</p>
            <p className="text-2xl font-black text-base-content mt-0.5 tabular-nums">{templates.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-base-100 border border-base-300 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">Default Format</p>
            <p className="text-sm font-black font-mono text-emerald-700 dark:text-emerald-400 mt-1">
              {barcodeType} ({prefix || "AUTO"})
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Studio Tabs */}
      <SlidingTabs
        tabs={STUDIO_TABS}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      <AnimatedTabContent activeKey={activeTab}>
        {activeTab === "generator" ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT: Live Encoder + Style Customizer & Variant Assignment */}
            <div className="xl:col-span-7 rounded-3xl bg-base-100 border border-base-300 shadow-xs p-5 sm:p-6 space-y-5">
              {/* Live Interactive Encoder & Style Studio */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-base-content">
                      1. Value to Encode &amp; Style Customizer
                    </h3>
                    <p className="text-[11px] text-base-content/55">
                      Type any SKU/value, pick a format, customize colors/bars and preview live.
                    </p>
                  </div>
                  <div className="tooltip tooltip-left tooltip-primary" data-tip="Generate live sample from backend rules">
                    <button
                      type="button"
                      onClick={handleRefreshPreview}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${previewMut.isPending ? "animate-spin" : ""}`} />
                      Auto-Generate Sample
                    </button>
                  </div>
                </div>

                {/* Free Value Input */}
                <div className="text-xs">
                  <label className="text-[11px] font-bold text-base-content/70 block mb-1.5">
                    Value to encode
                  </label>
                  <input
                    type="text"
                    value={hasTypedCustomValue ? customValueInput : previewCode}
                    onChange={(e) => {
                      setCustomValueInput(e.target.value);
                      setHasTypedCustomValue(true);
                    }}
                    placeholder="e.g. KRT2041-M or 8900010010247"
                    className="input input-bordered w-full rounded-xl font-mono font-bold text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                {/* Format & Colours Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs items-end">
                  <FormSelect
                    size="sm"
                    label="Apply Barcode Template"
                    value={effectiveSelectedTemplateId}
                    placeholder="Custom Style"
                    searchPlaceholder="Search templates..."
                    options={templates.map((t) => ({
                      value: String(t.id),
                      label: t.template_name,
                      sub: `${t.barcode_type} · Prefix: ${t.prefix || "AUTO"}`,
                      badge: t.template_code,
                    }))}
                    onChange={(val) => handleApplyTemplatePreset(val || "")}
                  />

                  <FormSelect
                    size="sm"
                    required
                    label="Format"
                    value={barcodeType}
                    placeholder="Select format"
                    searchPlaceholder="Search format..."
                    options={BARCODE_TYPE_OPTIONS.map((o) => ({
                      value: o.value,
                      label: o.label,
                      sub: o.value,
                    }))}
                    onChange={(val) => setBarcodeType(val)}
                  />

                  <div>
                    <label className="text-[11px] font-bold text-base-content/70 flex items-center justify-between mb-1">
                      <span>Colour &amp; Background</span>
                      <span className="font-mono text-[10px] text-base-content/50">{barColor}</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="tooltip tooltip-top flex-1 flex" data-tip="Barcode Ink Colour">
                        <input
                          type="color"
                          value={barColor}
                          onChange={(e) => setBarStyle({ barColor: e.target.value })}
                          aria-label="Bar Colour"
                          className="h-9 w-full rounded-xl border border-base-300 bg-base-100 p-1 cursor-pointer"
                        />
                      </div>
                      <div className="tooltip tooltip-top shrink-0 flex" data-tip="Sticker Background Colour">
                        <input
                          type="color"
                          value={backgroundColor}
                          onChange={(e) => setBarStyle({ backgroundColor: e.target.value })}
                          aria-label="Background Colour"
                          className="h-9 w-12 rounded-xl border border-base-300 bg-base-100 p-1 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Color Quick Swatches */}
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-bold text-base-content/55">Quick Colours:</span>
                  {[
                    ["#0f172a", "Classic Ink"],
                    ["#000000", "Pure Black"],
                    ["#1e1b4b", "Royal Indigo"],
                    ["#4c1d95", "Pooja Purple"],
                    ["#065f46", "Emerald"],
                    ["#7f1d1d", "Maroon Silk"],
                  ].map(([hex, name]) => (
                    <div key={hex} className="tooltip tooltip-top" data-tip={`Use ${name} (${hex})`}>
                      <button
                        type="button"
                        onClick={() => setBarStyle({ barColor: hex })}
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer transition-all ${
                          barColor.toLowerCase() === hex
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-base-300 bg-base-200/40 text-base-content/70 hover:border-primary/40"
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full border border-black/15" style={{ backgroundColor: hex }} />
                        {name}
                      </button>
                    </div>
                  ))}
                </div>

                {/* One Label Physical Sticker Size: Width (mm) & Height (mm) */}
                <div className="rounded-2xl border border-base-300 bg-base-200/35 p-3.5 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-base-content">
                      Sticker Size (One Label):{" "}
                      <span className="font-mono text-primary">
                        {labelWidthMm} × {labelHeightMm} mm
                      </span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {[
                        [25, 15],
                        [38, 25],
                        [50, 25],
                        [50, 30],
                        [50, 50],
                        [75, 50],
                      ].map(([w, h]) => {
                        const active = Number(labelWidthMm) === w && Number(labelHeightMm) === h;
                        return (
                          <div key={`${w}x${h}`} className="tooltip tooltip-top" data-tip={`Set sticker size to ${w} × ${h} mm`}>
                            <button
                              type="button"
                              onClick={() =>
                                setBarStyle({
                                  labelWidthMm: w,
                                  labelHeightMm: h,
                                  barHeight: h <= 16 ? 22 : h <= 26 ? 40 : h <= 35 ? 48 : 68,
                                })
                              }
                              className={`px-2 py-0.5 rounded-lg font-mono text-[10px] font-bold border cursor-pointer transition-colors ${
                                active
                                  ? "bg-primary text-primary-content border-primary"
                                  : "bg-base-100 text-base-content/75 border-base-300 hover:border-primary/50"
                              }`}
                            >
                              {w}×{h}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-base-content/70 block mb-1">
                        Width (mm)
                      </label>
                      <label className="input input-sm input-bordered flex items-center gap-1.5 rounded-xl font-mono font-bold">
                        <input
                          type="number"
                          min={15}
                          max={210}
                          step="0.5"
                          value={labelWidthInput}
                          onChange={(e) => setBarStyle({ labelWidthMm: e.target.value })}
                          onBlur={() => setBarStyle({ labelWidthMm })}
                          className="w-full bg-transparent focus:outline-none"
                        />
                        <span className="text-[10px] text-base-content/50 font-semibold">mm</span>
                      </label>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-base-content/70 block mb-1">
                        Height (mm)
                      </label>
                      <label className="input input-sm input-bordered flex items-center gap-1.5 rounded-xl font-mono font-bold">
                        <input
                          type="number"
                          min={10}
                          max={297}
                          step="0.5"
                          value={labelHeightInput}
                          onChange={(e) => setBarStyle({ labelHeightMm: e.target.value })}
                          onBlur={() => setBarStyle({ labelHeightMm })}
                          className="w-full bg-transparent focus:outline-none"
                        />
                        <span className="text-[10px] text-base-content/50 font-semibold">mm</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Sliders: Bar width & Height + Font size & Quiet zone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-xs">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-bold text-base-content/75">
                        Bar width: <span className="text-primary font-mono">{barWidth}px</span>
                      </label>
                      <span className="text-[10px] font-mono text-base-content/45">1 – 5px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={0.5}
                      value={barWidth}
                      onChange={(e) => setBarStyle({ barWidth: Number(e.target.value) })}
                      className="range range-primary range-xs w-full"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-bold text-base-content/75">
                        Height: <span className="text-primary font-mono">{barHeight}px</span>
                      </label>
                      <span className="text-[10px] font-mono text-base-content/45">14 – 120px</span>
                    </div>
                    <input
                      type="range"
                      min={14}
                      max={120}
                      step={2}
                      value={barHeight}
                      onChange={(e) => setBarStyle({ barHeight: Number(e.target.value) })}
                      className="range range-primary range-xs w-full"
                    />
                  </div>
                </div>

                {/* Show number toggle + Font size + Text align + Quiet zone + Encoding rules */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1 text-xs items-end">
                  <div>
                    <label className="text-[11px] font-bold text-base-content/65 block mb-1">Prefix</label>
                    <input
                      type="text"
                      value={prefix}
                      maxLength={12}
                      onChange={(e) => setPrefix(e.target.value)}
                      placeholder="890"
                      className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-base-content/65 block mb-1">Length</label>
                    <input
                      type="number"
                      min={6}
                      max={64}
                      value={codeLength}
                      onChange={(e) => setCodeLength(Number(e.target.value) || 13)}
                      className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-base-content/65 block mb-1">Text px</label>
                    <input
                      type="number"
                      min={7}
                      max={24}
                      value={fontSize}
                      onChange={(e) => setBarStyle({ fontSize: Number(e.target.value) || 12 })}
                      className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-base-content/65 block mb-1">Padding</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={quietZone}
                      onChange={(e) => setBarStyle({ quietZone: Number(e.target.value) || 0 })}
                      className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-base-content/65 block mb-1">Align</label>
                    <div className="tooltip tooltip-top w-full" data-tip="Text alignment under barcode">
                      <div className="join w-full">
                        {["left", "center", "right"].map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => setBarStyle({ textAlign: a })}
                            className={`btn btn-xs join-item flex-1 capitalize ${
                              textAlign === a ? "btn-primary" : "btn-ghost border border-base-300"
                            }`}
                          >
                            {a[0].toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-base-content">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-xs checkbox-primary"
                        checked={Boolean(showNumber)}
                        onChange={(e) => setBarStyle({ showNumber: e.target.checked })}
                      />
                      <span>Show number under barcode</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-base-content">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-xs checkbox-primary"
                        checked={Boolean(showTitle)}
                        onChange={(e) => setBarStyle({ showTitle: e.target.checked })}
                      />
                      <span>Show product title</span>
                    </label>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-base-content/65">
                    <span>Separator</span>
                    <input
                      type="text"
                      maxLength={3}
                      value={separator}
                      onChange={(e) => setSeparator(e.target.value)}
                      placeholder="-"
                      className="input input-xs input-bordered w-14 rounded-lg text-center font-mono font-bold"
                    />
                  </label>
                </div>

                {/* Primary Actions Row (Matching Customizer Controls) */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <div
                    className="tooltip tooltip-top tooltip-primary"
                    data-tip={`Queue ${labelWidthMm}×${labelHeightMm} mm sticker in Print Barcodes`}
                  >
                    <Button
                      type="button"
                      variant="clip-six"
                      size="sm"
                      icon={PlusCircle}
                      onClick={handleAddToPrintQueue}
                    >
                      Add to print queue
                    </Button>
                  </div>
                  <div className="tooltip tooltip-top" data-tip="Save style preset to Barcode Templates">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={Save}
                      loading={createTemplateMut.isPending}
                      onClick={handleSaveCurrentAsTemplate}
                    >
                      Save as template
                    </Button>
                  </div>
                  <div className="tooltip tooltip-top" data-tip="Open standalone vector SVG in new tab">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={ExternalLink}
                      onClick={handleOpenSvg}
                    >
                      Open SVG
                    </Button>
                  </div>
                </div>
              </div>

              {/* Target Selection Mode */}
              <div className="pt-4 border-t border-base-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-base-content">2. Target Garment / SKU Assignment</h3>
                  <div className="inline-flex rounded-xl bg-base-200 p-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setTargetMode("single")}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                        targetMode === "single" ? "bg-base-100 text-primary shadow-2xs" : "text-base-content/60"
                      }`}
                    >
                      Single Variant
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetMode("missing_batch")}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                        targetMode === "missing_batch" ? "bg-base-100 text-primary shadow-2xs" : "text-base-content/60"
                      }`}
                    >
                      <span>Missing Barcodes</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-700 dark:text-amber-300">
                        {missingVariants.length}
                      </span>
                    </button>
                  </div>
                </div>

                {targetMode === "single" ? (
                  <div className="space-y-3 text-xs">
                    <FormSelect
                      size="sm"
                      searchable={true}
                      value={selectedVariantObj?.id ? String(selectedVariantObj.id) : ""}
                      placeholder="Select product variant SKU..."
                      searchPlaceholder="Search product, SKU, color or barcode..."
                      options={allVariants.map((v) => ({
                        value: String(v.id),
                        label: `${v.product_name} — ${v.variant_name || v.sku}`,
                        sub: `SKU: ${v.sku || `#${v.id}`}${
                          v.primary_barcode ? ` · ${v.primary_barcode}` : " · No Barcode"
                        }`,
                        badge: v.sku || "",
                      }))}
                      onChange={(val) => {
                        setSelectedVariantId(val);
                        setHasTypedCustomValue(false);
                      }}
                    />

                    {selectedVariantObj && (
                      <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <BarcodeItemThumb
                            src={resolvePrimaryImage({ ...selectedVariantObj, variant_id: selectedVariantObj.id })}
                            alt={selectedVariantObj.product_name}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-base-content truncate">{selectedVariantObj.product_name}</p>
                            <p className="text-[11px] text-base-content/60 truncate">
                              {selectedVariantObj.variant_name} · SKU: <span className="font-mono font-bold">{selectedVariantObj.sku || "—"}</span>
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-black text-primary">
                            {selectedVariantObj.active_retail_price != null
                              ? formatCurrency(selectedVariantObj.active_retail_price)
                              : "—"}
                          </p>
                          <p className="text-[10px] font-mono text-base-content/60">
                            {selectedVariantObj.primary_barcode || "Ready to mint"}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="clip-six"
                        size="sm"
                        icon={Wand2}
                        loading={autoGenMut.isPending}
                        onClick={handleGenerateSingle}
                      >
                        Generate &amp; Assign Barcode
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Printer}
                        onClick={() => {
                          if (!selectedVariantObj) return;
                          navigate(
                            `${ROUTES.BARCODE_PRINT}?variant_id=${selectedVariantObj.id}&barcode=${encodeURIComponent(
                              selectedVariantObj.primary_barcode || previewCode
                            )}`
                          );
                        }}
                      >
                        Send to Print Barcodes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <input
                        type="text"
                        value={missingSearch}
                        onChange={(e) => setMissingSearch(e.target.value)}
                        placeholder="Search variants without barcodes..."
                        className="input input-sm input-bordered flex-1 min-w-[200px] rounded-xl"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={missingVariants.length === 0 || autoGenMut.isPending}
                        onClick={() => handleGenerateBatchMissing(true)}
                      >
                        Auto-Generate All ({missingVariants.length})
                      </Button>
                      <Button
                        type="button"
                        variant="clip-six"
                        size="xs"
                        loading={autoGenMut.isPending}
                        disabled={selectedMissingIds.length === 0}
                        onClick={() => handleGenerateBatchMissing(false)}
                      >
                        Generate Selected ({selectedMissingIds.length})
                      </Button>
                    </div>

                    <div className="rounded-2xl border border-base-300 max-h-64 overflow-y-auto divide-y divide-base-200">
                      {loadingMissing ? (
                        <div className="p-6 text-center text-base-content/50">Checking catalog SKUs...</div>
                      ) : missingVariants.length === 0 ? (
                        <div className="p-8 text-center text-base-content/55 space-y-1">
                          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                          <p className="font-bold text-base-content">Every SKU already has a barcode!</p>
                          <p className="text-[11px]">Switch to Single Variant mode to add additional format aliases or manage existing codes.</p>
                        </div>
                      ) : (
                        missingVariants.map((mv) => {
                          const checked = selectedMissingIds.includes(Number(mv.variant_id));
                          return (
                            <label
                              key={mv.variant_id}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-base-200/40 cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  className="checkbox checkbox-xs checkbox-primary"
                                  checked={checked}
                                  onChange={() => toggleSelectMissing(mv.variant_id)}
                                />
                                <div className="min-w-0">
                                  <p className="font-bold text-base-content truncate">{mv.product_name}</p>
                                  <p className="text-[11px] text-base-content/60 truncate">
                                    {mv.variant_name} · SKU: <span className="font-mono">{mv.sku}</span>
                                  </p>
                                </div>
                              </div>
                              <span className="font-mono font-bold text-[11px] text-base-content/70 shrink-0">
                                {mv.active_retail_price != null ? formatCurrency(mv.active_retail_price) : "—"}
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Live Crisp Render Card (Measured Physical Sticker Size in mm) */}
            <div className="xl:col-span-5 rounded-3xl bg-base-100 border border-base-300 shadow-xs p-5 sm:p-6 space-y-5 xl:sticky xl:top-20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-base-content">Live Sticker Preview</h3>
                  <p className="text-[11px] text-base-content/55">
                    Exact physical size:{" "}
                    <span className="font-mono font-bold text-primary">
                      {labelWidthMm} mm × {labelHeightMm} mm
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <div
                    className="tooltip tooltip-top"
                    data-tip="Switch 1:1 physical mm or zoomed preview"
                  >
                    <div className="join rounded-lg border border-base-300 bg-base-200/40 p-0.5">
                      {[1, 1.5, 2].map((sc) => (
                        <button
                          key={sc}
                          type="button"
                          onClick={() => setPreviewScale(sc)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold cursor-pointer transition-colors ${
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
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      BARCODE_TYPE_STYLES[barcodeType] || BARCODE_TYPE_STYLES.INTERNAL
                    }`}
                  >
                    {barcodeType}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/40 p-5 flex flex-col items-center justify-center min-h-[240px] overflow-auto">
                {/* Horizontal Width Ruler + Sticker + Vertical Height Ruler */}
                <div className="inline-flex flex-col items-center gap-2">
                  {/* Top Width Measurement Callout */}
                  <div
                    className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-primary"
                    style={{ width: `${labelWidthMm * previewScale}mm` }}
                  >
                    <span className="flex-1 border-t border-primary/50" />
                    <span className="shrink-0 px-1.5 py-0.5 rounded bg-primary/10">
                      W: {labelWidthMm} mm
                    </span>
                    <span className="flex-1 border-t border-primary/50" />
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* Left Height Measurement Callout */}
                    <div
                      className="flex flex-col items-center justify-center gap-1 text-[10px] font-mono font-bold text-primary shrink-0"
                      style={{ height: `${labelHeightMm * previewScale}mm` }}
                    >
                      <span className="flex-1 border-l border-primary/50" />
                      <span className="px-1 py-0.5 rounded bg-primary/10 whitespace-nowrap">
                        H: {labelHeightMm} mm
                      </span>
                      <span className="flex-1 border-l border-primary/50" />
                    </div>

                    {/* Exact Millimeter Sticker Footprint */}
                    <div
                      className="relative shrink-0"
                      style={{
                        width: `${labelWidthMm * previewScale}mm`,
                        height: `${labelHeightMm * previewScale}mm`,
                      }}
                    >
                      <div
                        className="rounded-lg shadow-sm border border-dashed border-slate-400 flex flex-col items-center justify-evenly text-center overflow-hidden"
                        style={{
                          width: `${labelWidthMm}mm`,
                          height: `${labelHeightMm}mm`,
                          transform: `scale(${previewScale})`,
                          transformOrigin: "top left",
                          backgroundColor,
                          boxSizing: "border-box",
                          padding: `${Math.max(0.8, Math.min(3.5, quietZone * 0.25)).toFixed(2)}mm ${Math.max(
                            1,
                            Math.min(4.5, quietZone * 0.35)
                          ).toFixed(2)}mm`,
                        }}
                      >
                        {activeStickerTitle && (
                          <p
                            className="font-bold text-slate-600 uppercase tracking-wider leading-none truncate w-full shrink-0 mb-0.5"
                            style={{ fontSize: labelHeightMm <= 18 ? "6.5px" : "8px" }}
                          >
                            {activeStickerTitle}
                          </p>
                        )}
                        <div className="w-full flex-1 min-h-0 flex items-center justify-center overflow-hidden">
                          <BarcodeSvgPreview
                            code={previewCode}
                            barcodeType={barcodeType}
                            height={Math.max(
                              14,
                              Math.min(barHeight, Math.round(labelHeightMm * 2.5))
                            )}
                            barWidth={barWidth}
                            barColor={barColor}
                            backgroundColor="transparent"
                            showText={showNumber}
                            fontSize={fontSize}
                            textAlign={textAlign}
                            quietZone={quietZone}
                            fitContainer={true}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-base-content/55 font-medium text-center mt-4">
                  One label measures <span className="font-mono font-bold">{labelWidthMm} × {labelHeightMm} mm</span>. Set print scale to 100% when printing tags.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="tooltip tooltip-top w-full" data-tip="Copy barcode string to clipboard">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={copiedKey === "preview" ? Check : Copy}
                    onClick={() => handleCopy(previewCode, "preview")}
                    className="w-full"
                  >
                    {copiedKey === "preview" ? "Copied" : "Copy Code"}
                  </Button>
                </div>
                <div
                  className="tooltip tooltip-top w-full"
                  data-tip={`Download ${labelWidthMm}×${labelHeightMm} mm vector SVG`}
                >
                  <Button type="button" variant="outline" size="sm" icon={Download} onClick={handleDownloadSvg} className="w-full">
                    Export SVG
                  </Button>
                </div>
                <div
                  className="tooltip tooltip-top tooltip-primary w-full"
                  data-tip={`Print single ${labelWidthMm}×${labelHeightMm} mm sticker`}
                >
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={Printer}
                    className="w-full"
                    onClick={() =>
                      printBarcodeTag({
                        barcode: previewCode,
                        barcodeType,
                        sku: hasTypedCustomValue ? previewCode : selectedVariantObj?.sku || "SAMPLE-SKU",
                        productName: activeStickerTitle || (!hasTypedCustomValue ? selectedVariantObj?.product_name : ""),
                        variantName: hasTypedCustomValue ? `${barcodeType} Custom` : selectedVariantObj?.variant_name || "",
                        sellingPrice: hasTypedCustomValue ? null : selectedVariantObj?.active_retail_price ?? null,
                        widthMm: labelWidthMm,
                        heightMm: labelHeightMm,
                        barColor,
                        backgroundColor,
                        showText: showNumber,
                        fontSize,
                        textAlign,
                        barWidth,
                        barHeight,
                        quietZone,
                        showTitle,
                      })
                    }
                  >
                    Test Tag
                  </Button>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-2 text-xs">
                <span className="text-base-content/70 font-medium">Ready to mass-print sticker sheets?</span>
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.BARCODE_PRINT)}
                  className="inline-flex items-center gap-1 font-extrabold text-primary hover:underline cursor-pointer"
                >
                  Print Barcodes <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-base-100 border border-base-300 shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => {
                  setCatalogSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search barcode, SKU, or product name..."
                className="input input-sm input-bordered w-full sm:w-80 rounded-xl"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => refetchBarcodes()}
              >
                Refresh
              </Button>
            </div>

            {loadingBarcodes ? (
              <div className="py-10 text-center text-xs text-base-content/50">Loading barcode records...</div>
            ) : (
              <ProductBarcodeTableView
                barcodes={barcodes}
                copiedKey={copiedKey}
                onCopy={handleCopy}
                onToggleStatus={async (row) => {
                  setTogglingId(row.id);
                  try {
                    await toggleMut.mutateAsync({ id: row.id, is_active: !row.is_active });
                    toast.success("Barcode status updated");
                  } catch (e) {
                    toast.error(getBarcodeErrorMessage(e));
                  } finally {
                    setTogglingId(null);
                  }
                }}
                togglingId={togglingId}
                onSetPrimary={async (row) => {
                  setSettingPrimaryId(row.id);
                  try {
                    await primaryMut.mutateAsync(row.id);
                    toast.success(`Primary barcode updated to ${row.barcode}`);
                  } catch (e) {
                    toast.error(getBarcodeErrorMessage(e));
                  } finally {
                    setSettingPrimaryId(null);
                  }
                }}
                settingPrimaryId={settingPrimaryId}
                onEdit={(row) => setFormModal({ isOpen: true, data: row })}
                onDelete={(row) => setDeleteModal({ isOpen: true, data: row })}
                onPrint={(row) =>
                  printBarcodeTag({
                    barcode: row.barcode,
                    barcodeType: row.barcode_type,
                    sku: row.variant?.sku || "",
                    productName: row.product?.name || "",
                    variantName: row.variant?.name || "",
                  })
                }
                onPrintLabels={(row) =>
                  navigate(
                    `${ROUTES.BARCODE_PRINT}?variant_id=${row.variant_id}&barcode=${encodeURIComponent(row.barcode)}&qty=50`
                  )
                }
              />
            )}

            <Pagination
              currentPage={page}
              totalPages={Math.max(1, Math.ceil(totalBarcodes / 15))}
              totalItems={totalBarcodes}
              itemsPerPage={15}
              onPageChange={setPage}
            />
          </div>
        )}
      </AnimatedTabContent>

      <ProductBarcodeScanModal
        isOpen={scanOpen}
        defaultCompanyId={activeCompanyId}
        onClose={() => setScanOpen(false)}
      />
      <ProductBarcodeFormModal
        isOpen={formModal.isOpen}
        initialData={formModal.data}
        onClose={() => setFormModal({ isOpen: false, data: null })}
      />
      <ProductBarcodeDeleteModal
        isOpen={deleteModal.isOpen}
        barcodeRow={deleteModal.data}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteModal({ isOpen: false, data: null })}
        onConfirm={async (row) => {
          try {
            await deleteMut.mutateAsync(row.id);
            toast.success("Barcode removed");
            setDeleteModal({ isOpen: false, data: null });
          } catch (e) {
            toast.error(getBarcodeErrorMessage(e));
          }
        }}
      />
    </div>
  );
}
