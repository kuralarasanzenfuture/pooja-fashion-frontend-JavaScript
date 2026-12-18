import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Wand2,
  Printer,
  ScanLine,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Search,
  Tag,
  Building,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import {
  useBarcodeSettings,
  useSaveBarcodeSettingsMutation,
  useResetBarcodeSettingsMutation,
  useBarcodeTemplatesList,
  useLabelTemplatesList,
  useBarcodePrintersList,
  useScanBarcodeMutation,
} from "../hooks/useProductBarcodes.js";
import {
  DEFAULT_LOCAL_PRINT_SERVICE_URL,
  saveStoredPrintServiceConfig,
} from "../services/localPrintService.js";
import { BARCODE_TYPE_OPTIONS, getBarcodeErrorMessage } from "../utils/barcodeHelper.js";
import {
  LABEL_SHEET_PRESETS,
  SELLING_PRICE_GROUPS,
  getLabelPrintConfig,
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
  return [];
};

const SETTINGS_TABS = [
  { id: "symbology", label: "Generation & Symbology", icon: Wand2 },
  { id: "printer", label: "Label & Printer Defaults", icon: Printer },
  { id: "scanner", label: "POS Scanner Calibration", icon: ScanLine },
];

export default function BarcodeSettingsPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [companyId, setCompanyId] = useState(userCompanyId ? String(userCompanyId) : "");
  const [activeTab, setActiveTab] = useState("symbology");
  const [draftCompanyId, setDraftCompanyId] = useState("");
  const [draftPatch, setDraftPatch] = useState({});

  // Scanner test state
  const [testBarcode, setTestBarcode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState("");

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

  const { data: settingsResp, isLoading } = useBarcodeSettings(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const serverSettings = settingsResp?.data || settingsResp || null;

  const { data: bcTemplatesResp } = useBarcodeTemplatesList(
    { ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}), limit: 50 },
    { enabled: Boolean(activeCompanyId) }
  );
  const bcTemplates = useMemo(() => extractList(bcTemplatesResp, ["templates"]), [bcTemplatesResp]);

  const { data: lblTemplatesResp } = useLabelTemplatesList(
    { ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}), limit: 50 },
    { enabled: Boolean(activeCompanyId) }
  );
  const lblTemplates = useMemo(() => extractList(lblTemplatesResp, ["templates"]), [lblTemplatesResp]);

  const { data: printersResp } = useBarcodePrintersList(
    { ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}), is_active: true },
    { enabled: Boolean(activeCompanyId) }
  );
  const savedPrinters = useMemo(() => extractList(printersResp, ["printers"]), [printersResp]);

  const form = useMemo(() => {
    if (!serverSettings) return null;
    const activePatch = draftCompanyId === String(activeCompanyId) ? draftPatch : {};
    return { ...serverSettings, ...activePatch };
  }, [serverSettings, draftCompanyId, activeCompanyId, draftPatch]);

  const setForm = (updater) => {
    const base = form || {};
    const next = typeof updater === "function" ? updater(base) : updater;
    setDraftCompanyId(String(activeCompanyId));
    setDraftPatch((prev) => ({ ...prev, ...next }));
  };

  const saveMut = useSaveBarcodeSettingsMutation();
  const resetMut = useResetBarcodeSettingsMutation();
  const scanMut = useScanBarcodeMutation();

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!form) return;
    try {
      const payload = {
        company_id: Number(activeCompanyId),
        enable_barcode_module: Boolean(form.enable_barcode_module),
        auto_generate_on_variant_create: Boolean(form.auto_generate_on_variant_create),
        allow_duplicate_barcode: Boolean(form.allow_duplicate_barcode),
        enforce_single_primary_barcode: Boolean(form.enforce_single_primary_barcode),
        default_barcode_type: form.default_barcode_type || "INTERNAL",
        barcode_prefix: form.barcode_prefix || "890",
        code_length: Number(form.code_length) || 13,
        default_barcode_template_id: form.default_barcode_template_id
          ? Number(form.default_barcode_template_id)
          : null,
        default_label_template_id: form.default_label_template_id
          ? Number(form.default_label_template_id)
          : null,
        default_preset_id: form.default_preset_id || "roll_50x25",
        default_print_target: form.default_print_target || "sheet",
        printer_dpi: Number(form.printer_dpi) || 203,
        default_price_group: form.default_price_group || "RETAIL",
        custom_business_name: form.custom_business_name?.trim() || null,
        default_qty_per_variant: Number(form.default_qty_per_variant) || 10,
        pos_scan_sound_enabled: Boolean(form.pos_scan_sound_enabled),
        pos_auto_focus_scanner: Boolean(form.pos_auto_focus_scanner),
        pos_scan_enter_submit: Boolean(form.pos_scan_enter_submit),
        show_price_on_label: Boolean(form.show_price_on_label),
        show_variation_on_label: Boolean(form.show_variation_on_label),
        show_sku_on_label: Boolean(form.show_sku_on_label),
        show_qr_on_label: Boolean(form.show_qr_on_label),
        default_printer_id: form.default_printer_id ? Number(form.default_printer_id) : null,
        local_print_service_url:
          form.local_print_service_url?.trim() || DEFAULT_LOCAL_PRINT_SERVICE_URL,
        prefer_direct_print: form.prefer_direct_print !== false,
        print_density: Math.max(1, Math.min(15, Number(form.print_density) || 8)),
        default_command_language: form.default_command_language || "AUTO",
      };
      const resp = await saveMut.mutateAsync(payload);
      const saved = resp?.data || resp;
      setDraftPatch({});

      // Sync service endpoint to local browser print service client
      saveStoredPrintServiceConfig({
        url: saved.local_print_service_url || DEFAULT_LOCAL_PRINT_SERVICE_URL,
      });

      // Sync label printer defaults into local storage helper for Print Barcodes
      const currentLocal = getLabelPrintConfig();
      saveLabelPrintConfig({
        ...currentLocal,
        presetId: saved.default_preset_id || currentLocal.presetId,
        printTarget: saved.default_print_target || currentLocal.printTarget,
        customBusinessName: saved.custom_business_name ?? currentLocal.customBusinessName,
        showPrice: saved.show_price_on_label,
        showVariation: saved.show_variation_on_label,
        showSku: saved.show_sku_on_label,
        showQrCode: saved.show_qr_on_label,
      });

      toast.success("Barcode & printer settings saved.");
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Failed to save settings"));
    }
  };

  const handleReset = async () => {
    try {
      await resetMut.mutateAsync({ company_id: Number(activeCompanyId) });
      setDraftPatch({});
      toast.success("Restored factory Pooja Fashion textile defaults.");
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err));
    }
  };

  const handleTestScan = async (e) => {
    e.preventDefault();
    if (!testBarcode.trim() || !activeCompanyId) return;
    setScanError("");
    setScanResult(null);
    try {
      const resp = await scanMut.mutateAsync({
        companyId: Number(activeCompanyId),
        barcode: testBarcode.trim(),
      });
      setScanResult(resp?.data || resp);
    } catch (err) {
      setScanError(getBarcodeErrorMessage(err, "Barcode not found in catalog"));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Barcode & Label Settings"
        subtitle="Configure company-wide barcode minting rules, thermal DPI calibration, default tag layouts, and POS handheld scanner behavior."
        breadcrumbs={[
          { label: "Dashboard", href: ROUTES.DASHBOARD },
          { label: "Barcode & Labels", href: ROUTES.BARCODE_GENERATOR },
          { label: "Barcode Settings" },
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
            <div className="tooltip tooltip-bottom" data-tip="Restore factory Pooja Fashion textile defaults">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={RotateCcw}
                loading={resetMut.isPending}
                onClick={handleReset}
              >
                Restore Defaults
              </Button>
            </div>
            <div className="tooltip tooltip-bottom tooltip-primary" data-tip="Save barcode and printer settings">
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                icon={Save}
                loading={saveMut.isPending}
                onClick={handleSave}
              >
                Save Settings
              </Button>
            </div>
          </div>
        }
      />

      <SlidingTabs tabs={SETTINGS_TABS} activeTab={activeTab} onChange={setActiveTab} />

      {isLoading || !form ? (
        <div className="h-72 rounded-3xl bg-base-200 animate-pulse" />
      ) : (
        <AnimatedTabContent activeKey={activeTab}>
          {activeTab === "symbology" && (
            <div className="rounded-3xl bg-base-100 border border-base-300 shadow-xs p-6 space-y-6 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  [
                    "enable_barcode_module",
                    "Enable Barcode Module Across ERP & POS",
                    "Allows barcode generation, label printing, and POS scanner checkouts.",
                  ],
                  [
                    "auto_generate_on_variant_create",
                    "Auto-Generate Barcode on New Variant Creation",
                    "Automatically mints a unique GS1/Internal code whenever a new SKU is added.",
                  ],
                  [
                    "enforce_single_primary_barcode",
                    "Enforce Single Primary Barcode per Variant",
                    "Automatically clears previous primary status when a new primary barcode is marked.",
                  ],
                  [
                    "allow_duplicate_barcode",
                    "Allow Shared Barcodes Across Multiple Variants",
                    "Keep disabled for unique unit tracking; enable only for shared multi-pack pricing tags.",
                  ],
                ].map(([key, title, desc]) => (
                  <label
                    key={key}
                    className="flex items-start justify-between gap-4 p-4 rounded-2xl border border-base-300 bg-base-200/30 cursor-pointer hover:bg-base-200/50"
                  >
                    <div>
                      <p className="font-bold text-sm text-base-content">{title}</p>
                      <p className="text-[11px] text-base-content/60 mt-0.5">{desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      className="toggle toggle-primary toggle-sm shrink-0 mt-1"
                      checked={Boolean(form[key])}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                    />
                  </label>
                ))}
              </div>

              <div className="pt-4 border-t border-base-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <FormSelect
                  size="sm"
                  required
                  label="Default Symbology"
                  value={form.default_barcode_type}
                  options={BARCODE_TYPE_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                    sub: o.value,
                  }))}
                  onChange={(val) => setForm((f) => ({ ...f, default_barcode_type: val }))}
                />
                <div>
                  <label className="font-bold block mb-1">GS1 / Store Prefix</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={form.barcode_prefix || ""}
                    onChange={(e) => setForm((f) => ({ ...f, barcode_prefix: e.target.value }))}
                    className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Standard Code Length</label>
                  <input
                    type="number"
                    min={6}
                    max={64}
                    value={form.code_length || 13}
                    onChange={(e) => setForm((f) => ({ ...f, code_length: e.target.value }))}
                    className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
                  />
                </div>
                <FormSelect
                  size="sm"
                  label="Default Barcode Template"
                  value={form.default_barcode_template_id ? String(form.default_barcode_template_id) : ""}
                  placeholder="None Selected"
                  options={bcTemplates.map((t) => ({
                    value: String(t.id),
                    label: t.template_name,
                    sub: `${t.barcode_type} · Prefix ${t.prefix || "AUTO"}`,
                  }))}
                  onChange={(val) =>
                    setForm((f) => ({
                      ...f,
                      default_barcode_template_id: val ? Number(val) : null,
                    }))
                  }
                />
              </div>
            </div>
          )}

          {activeTab === "printer" && (
            <div className="rounded-3xl bg-base-100 border border-base-300 shadow-xs p-6 space-y-6 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <FormSelect
                  size="sm"
                  label="Default Label Template (DB)"
                  value={form.default_label_template_id ? String(form.default_label_template_id) : ""}
                  placeholder="Use Preset Dimensions Below"
                  options={lblTemplates.map((lt) => ({
                    value: String(lt.id),
                    label: lt.template_name,
                    sub: `${lt.label_width_mm} × ${lt.label_height_mm} mm · ${lt.print_target}`,
                  }))}
                  onChange={(raw) => {
                    const val = raw ? Number(raw) : null;
                    const match = lblTemplates.find((t) => Number(t.id) === val);
                    setForm((f) => ({
                      ...f,
                      default_label_template_id: val,
                      ...(match ? { default_preset_id: match.preset_id, default_print_target: match.print_target } : {}),
                    }));
                  }}
                />

                <FormSelect
                  size="sm"
                  required
                  label="Default Label Size Preset"
                  value={form.default_preset_id}
                  searchPlaceholder="Search paper size..."
                  options={LABEL_SHEET_PRESETS.map((p) => ({
                    value: p.id,
                    label: p.label,
                    sub: p.useCase,
                  }))}
                  onChange={(val) => setForm((f) => ({ ...f, default_preset_id: val }))}
                />

                <FormSelect
                  size="sm"
                  required
                  label="Printer Output Mode"
                  value={form.default_print_target}
                  options={[
                    { value: "sheet", label: "A4 Sheet Packing (Laser / Inkjet)" },
                    { value: "roll", label: "Thermal Roll Feed (TSC / Zebra 1-Up)" },
                  ]}
                  onChange={(val) => setForm((f) => ({ ...f, default_print_target: val }))}
                />

                <FormSelect
                  size="sm"
                  required
                  label="Thermal Printer DPI"
                  value={String(form.printer_dpi)}
                  options={[
                    { value: "150", label: "150 DPI (Draft)" },
                    { value: "203", label: "203 DPI (Standard Retail Thermal)" },
                    { value: "300", label: "300 DPI (High Density Fine Text)" },
                    { value: "600", label: "600 DPI (Micro Jewellery / Luxury Tag)" },
                  ]}
                  onChange={(val) => setForm((f) => ({ ...f, printer_dpi: Number(val) }))}
                />

                <FormSelect
                  size="sm"
                  required
                  label="Default Selling Price Tier"
                  value={form.default_price_group}
                  options={SELLING_PRICE_GROUPS.map((g) => ({
                    value: g.value,
                    label: g.label,
                  }))}
                  onChange={(val) => setForm((f) => ({ ...f, default_price_group: val }))}
                />

                <div>
                  <label className="font-bold block mb-1">Default Copies per Variant</label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={form.default_qty_per_variant || 10}
                    onChange={(e) => setForm((f) => ({ ...f, default_qty_per_variant: e.target.value }))}
                    className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-base-200">
                <div>
                  <label className="font-bold block mb-1">Label Header Brand Override</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.custom_business_name || ""}
                    onChange={(e) => setForm((f) => ({ ...f, custom_business_name: e.target.value }))}
                    placeholder="e.g. POOJA FASHION SHOP"
                    className="input input-sm input-bordered w-full rounded-xl font-semibold"
                  />
                  <p className="text-[11px] text-base-content/55 mt-1">
                    Leave blank to automatically strip legal suffixes (&quot;Private Limited&quot;) from the active company profile.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl border border-base-300 bg-base-200/30">
                  {[
                    ["show_price_on_label", "Show Price"],
                    ["show_variation_on_label", "Show Size & Color"],
                    ["show_sku_on_label", "Show Variant SKU"],
                    ["show_qr_on_label", "Include 2D QR Code"],
                  ].map(([k, lbl]) => (
                    <label key={k} className="flex items-center gap-2 cursor-pointer font-semibold">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-xs checkbox-primary"
                        checked={Boolean(form[k])}
                        onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.checked }))}
                      />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/35 border border-base-300 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-extrabold text-base-content">
                      Direct Local Print Service Defaults
                    </h4>
                    <p className="text-[11px] text-base-content/55">
                      Configure silent Windows background printing for thermal (TSPL/ZPL) and A4 sheets.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="checkbox"
                      className="toggle toggle-primary toggle-xs"
                      checked={form.prefer_direct_print !== false}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, prefer_direct_print: e.target.checked }))
                      }
                    />
                    <span>Prefer Direct Print</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <FormSelect
                    size="sm"
                    label="Default Direct Printer"
                    value={form.default_printer_id ? String(form.default_printer_id) : ""}
                    placeholder="Discover in Print Barcodes..."
                    options={savedPrinters.map((p) => ({
                      value: String(p.id),
                      label: p.printer_name,
                      sub: `${p.connection_type} · ${p.command_language}`,
                    }))}
                    onChange={(val) =>
                      setForm((f) => ({ ...f, default_printer_id: val ? Number(val) : null }))
                    }
                  />

                  <FormSelect
                    size="sm"
                    label="Default Command Language"
                    value={form.default_command_language || "AUTO"}
                    options={[
                      { value: "AUTO", label: "AUTO (Verify by OS Driver)" },
                      { value: "TSPL", label: "TSPL (TSC / TVS / Xprinter)" },
                      { value: "ZPL", label: "ZPL II (Zebra)" },
                      { value: "GDI_A4", label: "Windows Spooler (A4 Sheet)" },
                      { value: "ESCPOS", label: "ESC/POS (Continuous)" },
                    ]}
                    onChange={(val) =>
                      setForm((f) => ({ ...f, default_command_language: val }))
                    }
                  />

                  <div>
                    <label className="font-bold block mb-1">Print Density / Darkness (1–15)</label>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={form.print_density ?? 8}
                      onChange={(e) => setForm((f) => ({ ...f, print_density: e.target.value }))}
                      className="input input-sm input-bordered w-full rounded-xl font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="font-bold block mb-1">Local Service URL</label>
                    <input
                      type="url"
                      value={form.local_print_service_url || DEFAULT_LOCAL_PRINT_SERVICE_URL}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, local_print_service_url: e.target.value }))
                      }
                      className="input input-sm input-bordered w-full rounded-xl font-mono font-semibold"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base-content/75">
                  <Tag className="w-4 h-4 text-primary" />
                  <span>Manage custom mm sizes &amp; sticker layouts in Label Templates studio.</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => navigate(ROUTES.BARCODE_LABEL_TEMPLATES)}
                >
                  Open Label Templates
                </Button>
              </div>
            </div>
          )}

          {activeTab === "scanner" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
              <div className="lg:col-span-6 rounded-3xl bg-base-100 border border-base-300 shadow-xs p-6 space-y-4">
                <h3 className="text-sm font-extrabold text-base-content">POS Hardware Scanner Preferences</h3>
                {[
                  [
                    "pos_auto_focus_scanner",
                    "Auto-Focus Barcode Input on POS Billing Screen",
                    "Automatically focuses the scan box after payments, holds, and returns.",
                  ],
                  [
                    "pos_scan_enter_submit",
                    "Submit Scan Automatically on Carriage Return (Enter)",
                    "Standard USB / Bluetooth 1D/2D scanners append an Enter key after decoding.",
                  ],
                  [
                    "pos_scan_sound_enabled",
                    "Play Audio Confirmation Beep on Match",
                    "Plays a crisp beep in billing when a scanned garment barcode resolves to cart.",
                  ],
                ].map(([k, title, desc]) => (
                  <label
                    key={k}
                    className="flex items-start justify-between gap-4 p-4 rounded-2xl border border-base-300 bg-base-200/30 cursor-pointer"
                  >
                    <div>
                      <p className="font-bold text-sm text-base-content">{title}</p>
                      <p className="text-[11px] text-base-content/60 mt-0.5">{desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      className="toggle toggle-primary toggle-sm shrink-0 mt-1"
                      checked={Boolean(form[k])}
                      onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.checked }))}
                    />
                  </label>
                ))}
              </div>

              <div className="lg:col-span-6 rounded-3xl bg-base-100 border border-base-300 shadow-xs p-6 space-y-4">
                <h3 className="text-sm font-extrabold text-base-content">Live Hardware Barcode Scanner Test</h3>
                <p className="text-[11px] text-base-content/60">
                  Focus the input below and zap any garment label with your handheld scanner (or type a barcode) to verify live database lookup.
                </p>
                <form onSubmit={handleTestScan} className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={testBarcode}
                      onChange={(e) => setTestBarcode(e.target.value)}
                      placeholder="Scan or enter barcode (e.g. 890...)"
                      className="input input-sm input-bordered w-full pl-9 rounded-xl font-mono font-bold"
                    />
                  </div>
                  <Button type="submit" variant="clip-six" size="sm" loading={scanMut.isPending}>
                    Verify Scan
                  </Button>
                </form>

                {scanError && (
                  <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{scanError}</span>
                  </div>
                )}

                {scanResult && (
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-1.5">
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-black text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Matched: {scanResult.product?.name || scanResult.variant?.name}</span>
                    </div>
                    <p className="font-mono text-xs text-base-content/80">
                      Barcode: <strong>{scanResult.barcode}</strong> ({scanResult.barcode_type}) · SKU: <strong>{scanResult.variant?.sku || "—"}</strong>
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </AnimatedTabContent>
      )}
    </div>
  );
}
