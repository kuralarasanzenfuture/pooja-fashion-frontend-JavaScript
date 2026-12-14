import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Tag,
  Plus,
  Star,
  Pencil,
  Trash2,
  Printer,
  Copy,
  Check,
  Sparkles,
  Search,
  X,
  Building,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useCompany, useCompanies } from "../../../company/hooks/useCompanies.js";
import {
  useLabelTemplatesList,
  useCreateLabelTemplateMutation,
  useUpdateLabelTemplateMutation,
  useSetDefaultLabelTemplateMutation,
  useSeedLabelTemplatesMutation,
  useDeleteLabelTemplateMutation,
} from "../hooks/useProductBarcodes.js";
import { LabelTemplateVisualPreview, LabelTemplateSeedModal } from "../components/index.js";
import {
  LABEL_SHEET_PRESETS,
  SELLING_PRICE_GROUPS,
  resolveLabelBusinessName,
} from "../utils/labelPrint.js";
import { getBarcodeErrorMessage } from "../utils/barcodeHelper.js";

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

const CATEGORY_FILTER_TABS = [
  { id: "", label: "All Templates" },
  { id: "recommended", label: "Recommended (Textile)" },
  { id: "thermal", label: "Thermal Roll" },
  { id: "a4", label: "A4 Sheets" },
  { id: "custom", label: "Custom" },
];

const EMPTY_LABEL_FORM = {
  template_code: "",
  template_name: "",
  category: "custom",
  preset_id: "roll_50x25",
  print_target: "sheet",
  label_width_mm: 50,
  label_height_mm: 25,
  cols: 1,
  rows: 1,
  gap_mm: 2,
  page_margin_mm: 6,
  price_group: "RETAIL",
  show_business_image: false,
  business_image_size: 20,
  image_source: "company_logo",
  show_barcode: true,
  barcode_height: 26,
  show_qr_code: false,
  qr_size: 34,
  show_product_name: true,
  product_name_size: 9,
  show_sku: false,
  sku_size: 8,
  show_variation: true,
  variation_size: 8,
  show_price: true,
  price_size: 10,
  show_business_name: true,
  business_name_size: 9,
  custom_business_name: "",
  show_packing_date: false,
  packing_date_size: 8,
  show_label_border: true,
  is_recommended: false,
  is_first_choice: false,
  is_default: false,
  is_active: true,
  notes: "",
};

export default function LabelTemplatesPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [companyId, setCompanyId] = useState(userCompanyId ? String(userCompanyId) : "");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [seedModalOpen, setSeedModalOpen] = useState(false);
  const [seedingManual, setSeedingManual] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_LABEL_FORM);

  const { isRendered: isFormRendered, handleClose: handleCloseForm, backdropClasses, cardClasses } =
    useModalAnimation(modalOpen, () => setModalOpen(false));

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

  const { data: companyResp } = useCompany(activeCompanyId, { enabled: Boolean(activeCompanyId) });
  const businessName = resolveLabelBusinessName(companyResp?.data || companyResp || null);

  const { data: templatesResp, isLoading } = useLabelTemplatesList(
    {
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
      ...(categoryFilter ? { category: categoryFilter } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      limit: 100,
    },
    { enabled: Boolean(activeCompanyId) }
  );
  const templates = useMemo(() => extractList(templatesResp, ["templates"]), [templatesResp]);

  const createMut = useCreateLabelTemplateMutation();
  const updateMut = useUpdateLabelTemplateMutation();
  const defaultMut = useSetDefaultLabelTemplateMutation();
  const seedMut = useSeedLabelTemplatesMutation();
  const deleteMut = useDeleteLabelTemplateMutation();

  const handleSeedConfirm = async (targetCompanyId, rowsToSeed = [], isAllMissing = true) => {
    setSeedingManual(true);
    try {
      if (isAllMissing) {
        const res = await seedMut.mutateAsync({ company_id: Number(targetCompanyId) });
        const count = res?.data?.seeded_count ?? res?.seeded_count ?? rowsToSeed.length;
        toast.success(`Seeded ${count} recommended label template(s).`);
      } else {
        let seeded = 0;
        for (const tpl of rowsToSeed) {
          await createMut.mutateAsync({
            company_id: Number(targetCompanyId),
            template_code: tpl.template_code,
            template_name: tpl.template_name,
            category: tpl.category,
            preset_id: tpl.preset_id,
            print_target: tpl.print_target,
            label_width_mm: tpl.label_width_mm,
            label_height_mm: tpl.label_height_mm,
            cols: tpl.cols,
            rows: tpl.rows,
            gap_mm: tpl.gap_mm,
            page_margin_mm: tpl.page_margin_mm,
            price_group: tpl.price_group,
            show_business_image: tpl.show_business_image,
            business_image_size: tpl.business_image_size,
            image_source: tpl.image_source,
            show_barcode: tpl.show_barcode,
            barcode_height: tpl.barcode_height,
            show_qr_code: tpl.show_qr_code,
            qr_size: tpl.qr_size,
            show_product_name: tpl.show_product_name,
            product_name_size: tpl.product_name_size,
            show_sku: tpl.show_sku,
            sku_size: tpl.sku_size,
            show_variation: tpl.show_variation,
            variation_size: tpl.variation_size,
            show_price: tpl.show_price,
            price_size: tpl.price_size,
            show_business_name: tpl.show_business_name,
            business_name_size: tpl.business_name_size,
            show_packing_date: tpl.show_packing_date,
            packing_date_size: tpl.packing_date_size,
            show_label_border: tpl.show_label_border,
            is_recommended: tpl.is_recommended,
            is_first_choice: tpl.is_first_choice,
            is_default: tpl.is_default,
            notes: tpl.notes,
          });
          seeded += 1;
        }
        toast.success(`Seeded ${seeded} selected label template(s).`);
      }
      return true;
    } catch (e) {
      toast.error(getBarcodeErrorMessage(e, "Failed to seed label templates"));
      return false;
    } finally {
      setSeedingManual(false);
    }
  };

  const openCreate = (source = null) => {
    setEditing(null);
    setForm(
      source
        ? {
            ...EMPTY_LABEL_FORM,
            ...source,
            template_code: "",
            template_name: `${source.template_name} (Copy)`,
            is_default: false,
            category: "custom",
          }
        : { ...EMPTY_LABEL_FORM }
    );
    setModalOpen(true);
  };

  const openEdit = (tpl) => {
    setEditing(tpl);
    setForm({
      ...EMPTY_LABEL_FORM,
      ...tpl,
      custom_business_name: tpl.custom_business_name || "",
      notes: tpl.notes || "",
    });
    setModalOpen(true);
  };

  const handlePresetQuickApply = (presetId) => {
    const p = LABEL_SHEET_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setForm((prev) => ({
      ...prev,
      preset_id: p.id,
      label_width_mm: p.labelWidthMm,
      label_height_mm: p.labelHeightMm,
      cols: p.cols || 1,
      rows: p.rows || 1,
      gap_mm: p.gapMm ?? 2,
      page_margin_mm: p.pageMarginMm ?? 6,
      category: p.category || "custom",
      print_target: p.mode === "sheet" ? "sheet" : prev.print_target,
      ...(p.recommendedPatch
        ? {
            show_business_image: p.recommendedPatch.showBusinessImage ?? prev.show_business_image,
            business_image_size: p.recommendedPatch.businessImageSize ?? prev.business_image_size,
            show_barcode: p.recommendedPatch.showBarcode ?? prev.show_barcode,
            barcode_height: p.recommendedPatch.barcodeHeight ?? prev.barcode_height,
            show_qr_code: p.recommendedPatch.showQrCode ?? prev.show_qr_code,
            qr_size: p.recommendedPatch.qrSize ?? prev.qr_size,
            show_product_name: p.recommendedPatch.showProductName ?? prev.show_product_name,
            product_name_size: p.recommendedPatch.productNameSize ?? prev.product_name_size,
            show_sku: p.recommendedPatch.showSku ?? prev.show_sku,
            sku_size: p.recommendedPatch.skuSize ?? prev.sku_size,
            show_variation: p.recommendedPatch.showVariation ?? prev.show_variation,
            variation_size: p.recommendedPatch.variationSize ?? prev.variation_size,
            show_price: p.recommendedPatch.showPrice ?? prev.show_price,
            price_size: p.recommendedPatch.priceSize ?? prev.price_size,
            show_business_name: p.recommendedPatch.showBusinessName ?? prev.show_business_name,
            business_name_size: p.recommendedPatch.businessNameSize ?? prev.business_name_size,
            show_packing_date: p.recommendedPatch.showPackingDate ?? prev.show_packing_date,
            packing_date_size: p.recommendedPatch.packingDateSize ?? prev.packing_date_size,
          }
        : {}),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.template_name?.trim()) {
      toast.error("Template name is required");
      return;
    }
    try {
      const payload = {
        ...form,
        company_id: Number(activeCompanyId),
        template_code: form.template_code?.trim() || undefined,
        label_width_mm: Number(form.label_width_mm) || 50,
        label_height_mm: Number(form.label_height_mm) || 25,
        cols: Number(form.cols) || 1,
        rows: Number(form.rows) || 1,
        gap_mm: Number(form.gap_mm) || 0,
        page_margin_mm: Number(form.page_margin_mm) || 0,
        business_image_size: Number(form.business_image_size) || 20,
        barcode_height: Number(form.barcode_height) || 26,
        qr_size: Number(form.qr_size) || 34,
        product_name_size: Number(form.product_name_size) || 9,
        sku_size: Number(form.sku_size) || 8,
        variation_size: Number(form.variation_size) || 8,
        price_size: Number(form.price_size) || 10,
        business_name_size: Number(form.business_name_size) || 9,
        packing_date_size: Number(form.packing_date_size) || 8,
        custom_business_name: form.custom_business_name?.trim() || null,
      };
      if (editing?.id) {
        await updateMut.mutateAsync({ id: editing.id, data: payload });
        toast.success("Label template updated");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Label template created");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Failed to save label template"));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Label & Sticker Templates"
        subtitle="Design thermal roll hang-tags (25×15 to 75×50 mm) and A4 multi-up sticker templates with saved element geometry."
        breadcrumbs={[
          { label: "Dashboard", href: ROUTES.DASHBOARD },
          { label: "Barcode & Labels", href: ROUTES.BARCODE_GENERATOR },
          { label: "Label Templates" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-bottom" data-tip="Inspect & seed recommended textile label sizes">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Sparkles}
                loading={seedMut.isPending || seedingManual}
                onClick={() => setSeedModalOpen(true)}
              >
                Seed Recommended Sizes
              </Button>
            </div>
            <Button type="button" variant="clip-six" size="sm" icon={Plus} onClick={() => openCreate(null)}>
              New Label Template
            </Button>
          </div>
        }
      />

      {/* Category & Search Toolbar */}
      <div className="rounded-2xl bg-base-100 border border-base-300 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_FILTER_TABS.map((tab) => (
            <button
              key={tab.id || "all"}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                categoryFilter === tab.id
                  ? "bg-primary text-primary-content shadow-xs"
                  : "bg-base-200/60 text-base-content/70 hover:text-base-content"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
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
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search label templates..."
              className="input input-sm input-bordered w-full pl-9 rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Templates Gallery Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-72 rounded-3xl bg-base-200 animate-pulse" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center space-y-3">
          <Tag className="w-10 h-10 text-base-content/35 mx-auto" />
          <p className="font-bold text-sm text-base-content">No label templates match your filter</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={Sparkles}
            onClick={() => setSeedModalOpen(true)}
          >
            Load 7 Recommended Label Sizes
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className={`rounded-3xl bg-base-100 border shadow-xs p-5 flex flex-col justify-between gap-4 transition-all ${
                tpl.is_default ? "border-primary/50 ring-1 ring-primary/20" : "border-base-300 hover:border-primary/35"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[10px] font-black px-2 py-0.5 rounded bg-base-200 text-base-content">
                        {tpl.label_width_mm} × {tpl.label_height_mm} mm
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 uppercase">
                        {tpl.print_target === "roll" ? "Thermal Roll" : "A4 Packed"}
                      </span>
                      {tpl.is_first_choice && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300">
                          1st Choice
                        </span>
                      )}
                      {tpl.is_default && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> Default
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-base-content mt-1.5 truncate">{tpl.template_name}</h3>
                    {tpl.notes && (
                      <p className="text-[11px] text-base-content/60 line-clamp-2 mt-0.5">{tpl.notes}</p>
                    )}
                  </div>
                </div>

                {/* Live Scaled Sticker Preview */}
                <div className="rounded-2xl bg-base-200/50 border border-base-300 p-4 flex items-center justify-center min-h-[130px]">
                  <LabelTemplateVisualPreview template={tpl} businessName={businessName} compact={false} />
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-base-content/70">
                  {tpl.show_business_name && <span className="px-2 py-0.5 rounded bg-base-200">Store Name</span>}
                  {tpl.show_product_name && <span className="px-2 py-0.5 rounded bg-base-200">Product</span>}
                  {tpl.show_variation && <span className="px-2 py-0.5 rounded bg-base-200">Size/Color</span>}
                  {tpl.show_price && <span className="px-2 py-0.5 rounded bg-base-200">{tpl.price_group} Price</span>}
                  {tpl.show_barcode && <span className="px-2 py-0.5 rounded bg-base-200">Barcode</span>}
                  {tpl.show_qr_code && <span className="px-2 py-0.5 rounded bg-base-200">QR Code</span>}
                  {tpl.show_sku && <span className="px-2 py-0.5 rounded bg-base-200">SKU</span>}
                  {tpl.show_packing_date && <span className="px-2 py-0.5 rounded bg-base-200">Pack Date</span>}
                </div>
              </div>

              <div className="pt-3 border-t border-base-200 flex items-center justify-between gap-2">
                <div className="tooltip tooltip-top tooltip-primary" data-tip="Load sticker size & layout in Print Barcodes">
                  <Button
                    type="button"
                    variant="clip-six"
                    size="xs"
                    icon={Printer}
                    onClick={() => navigate(`${ROUTES.BARCODE_PRINT}?template_id=${tpl.id}`)}
                  >
                    Open in Print Barcodes
                  </Button>
                </div>
                <div className="flex items-center gap-1">
                  {!tpl.is_default && (
                    <div className="tooltip tooltip-top" data-tip="Set as Company Default">
                      <button
                        type="button"
                        onClick={async () => {
                          await defaultMut.mutateAsync(tpl.id);
                          toast.success(`${tpl.template_name} set as company default`);
                        }}
                        aria-label="Set as Company Default"
                        className="p-1.5 rounded-lg hover:bg-amber-500/15 text-base-content/60 hover:text-amber-600 cursor-pointer transition-colors"
                      >
                        <Star className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <div className="tooltip tooltip-top" data-tip="Duplicate Template">
                    <button
                      type="button"
                      onClick={() => openCreate(tpl)}
                      aria-label="Duplicate Template"
                      className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="tooltip tooltip-top tooltip-primary" data-tip="Edit Label Template">
                    <button
                      type="button"
                      onClick={() => openEdit(tpl)}
                      aria-label="Edit Label Template"
                      className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Label Template">
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteMut.mutateAsync(tpl.id);
                        toast.success("Label template deleted");
                      }}
                      aria-label="Delete Label Template"
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Designer Modal */}
      {isFormRendered && (
        <div
          className={backdropClasses}
          onClick={handleCloseForm}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-4xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
              <h3 className="text-base font-black text-base-content">
                {editing ? "Edit Label Template" : "Design New Label Template"}
              </h3>
              <div className="tooltip tooltip-left" data-tip="Close">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  aria-label="Close"
                  className="p-1.5 rounded-xl hover:bg-base-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold block mb-1">Template Name *</label>
                    <input
                      type="text"
                      required
                      value={form.template_name}
                      onChange={(e) => setForm((f) => ({ ...f, template_name: e.target.value }))}
                      placeholder="e.g. Festive Saree Box Sticker"
                      className="input input-sm input-bordered w-full rounded-xl"
                    />
                  </div>
                  <FormSelect
                    size="sm"
                    label="Load Dimensions Preset"
                    value={form.preset_id}
                    placeholder="Choose sticker preset"
                    searchPlaceholder="Search paper / mm size..."
                    options={LABEL_SHEET_PRESETS.map((p) => ({
                      value: p.id,
                      label: p.label,
                      sub: p.useCase,
                    }))}
                    onChange={(val) => handlePresetQuickApply(val)}
                  />
                  <div>
                    <label className="font-bold block mb-1">Width (mm)</label>
                    <input
                      type="number"
                      min={10}
                      max={210}
                      step="0.5"
                      value={form.label_width_mm}
                      onChange={(e) => setForm((f) => ({ ...f, label_width_mm: e.target.value }))}
                      className="input input-sm input-bordered w-full rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Height (mm)</label>
                    <input
                      type="number"
                      min={8}
                      max={297}
                      step="0.5"
                      value={form.label_height_mm}
                      onChange={(e) => setForm((f) => ({ ...f, label_height_mm: e.target.value }))}
                      className="input input-sm input-bordered w-full rounded-xl font-mono"
                    />
                  </div>
                  <FormSelect
                    size="sm"
                    required
                    label="Print Output Mode"
                    value={form.print_target}
                    options={[
                      { value: "sheet", label: "A4 Sheet Packing", sub: "Multi-up on A4 sticker sheet" },
                      { value: "roll", label: "Thermal Roll (1/Feed)", sub: "TSC / Zebra thermal printer" },
                    ]}
                    onChange={(val) => setForm((f) => ({ ...f, print_target: val }))}
                  />
                  <FormSelect
                    size="sm"
                    required
                    label="Default Price Group"
                    value={form.price_group}
                    options={SELLING_PRICE_GROUPS.map((g) => ({
                      value: g.value,
                      label: g.label,
                    }))}
                    onChange={(val) => setForm((f) => ({ ...f, price_group: val }))}
                  />
                </div>

                {/* Element Toggles */}
                <div className="rounded-2xl bg-base-200/40 border border-base-300 p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    ["show_business_name", "Store Name"],
                    ["show_business_image", "Store/Item Photo"],
                    ["show_product_name", "Product Name"],
                    ["show_variation", "Size / Color"],
                    ["show_price", "Selling / MRP"],
                    ["show_barcode", "1D Barcode"],
                    ["show_qr_code", "2D QR Code"],
                    ["show_sku", "SKU Code"],
                    ["show_packing_date", "Packing Date"],
                    ["show_label_border", "Cut Grid Border"],
                    ["is_default", "Set Default"],
                  ].map(([key, text]) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer font-semibold">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-xs checkbox-primary"
                        checked={Boolean(form[key])}
                        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                      />
                      <span>{text}</span>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[11px] font-bold block mb-1">Barcode H</label>
                    <input
                      type="number"
                      min={12}
                      max={72}
                      value={form.barcode_height}
                      onChange={(e) => setForm((f) => ({ ...f, barcode_height: e.target.value }))}
                      className="input input-xs input-bordered w-full rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold block mb-1">Title px</label>
                    <input
                      type="number"
                      min={7}
                      max={24}
                      value={form.product_name_size}
                      onChange={(e) => setForm((f) => ({ ...f, product_name_size: e.target.value }))}
                      className="input input-xs input-bordered w-full rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold block mb-1">Price px</label>
                    <input
                      type="number"
                      min={7}
                      max={26}
                      value={form.price_size}
                      onChange={(e) => setForm((f) => ({ ...f, price_size: e.target.value }))}
                      className="input input-xs input-bordered w-full rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold block mb-1">QR px</label>
                    <input
                      type="number"
                      min={20}
                      max={90}
                      value={form.qr_size}
                      onChange={(e) => setForm((f) => ({ ...f, qr_size: e.target.value }))}
                      className="input input-xs input-bordered w-full rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold block mb-1">Template Notes</label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder="Where to use this tag size..."
                    className="input input-sm input-bordered w-full rounded-xl"
                  />
                </div>
              </div>

              {/* Right Live Preview */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                <div className="rounded-2xl bg-base-200/60 border border-dashed border-base-300 p-6 flex flex-col items-center justify-center flex-1 min-h-[240px]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-base-content/50 mb-4">
                    Live Tag Preview ({form.label_width_mm} × {form.label_height_mm} mm)
                  </p>
                  <LabelTemplateVisualPreview template={form} businessName={businessName} />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={handleCloseForm}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="clip-six"
                    size="sm"
                    loading={createMut.isPending || updateMut.isPending}
                  >
                    {editing ? "Save Changes" : "Save Label Template"}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <LabelTemplateSeedModal
        isOpen={seedModalOpen}
        seeding={seedMut.isPending || seedingManual}
        defaultCompanyId={activeCompanyId}
        onClose={() => setSeedModalOpen(false)}
        onConfirm={handleSeedConfirm}
      />
    </div>
  );
}
