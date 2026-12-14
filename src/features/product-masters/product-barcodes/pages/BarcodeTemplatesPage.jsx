import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  FileCode2,
  Plus,
  Star,
  Pencil,
  Trash2,
  Sparkles,
  Wand2,
  Copy,
  Check,
  X,
  Search,
  Tag,
  Building,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import {
  useBarcodeTemplatesList,
  useCreateBarcodeTemplateMutation,
  useUpdateBarcodeTemplateMutation,
  useSetDefaultBarcodeTemplateMutation,
  useSeedBarcodeTemplatesMutation,
  useDeleteBarcodeTemplateMutation,
} from "../hooks/useProductBarcodes.js";
import { BarcodeSvgPreview, BarcodeTemplateSeedModal } from "../components/index.js";
import { BARCODE_TYPE_OPTIONS, BARCODE_TYPE_STYLES, getBarcodeErrorMessage } from "../utils/barcodeHelper.js";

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

const EMPTY_FORM = {
  template_code: "",
  template_name: "",
  barcode_type: "INTERNAL",
  prefix: "890",
  code_length: 13,
  padding_char: "0",
  separator: "",
  include_check_digit: true,
  bar_width_px: 2,
  bar_height_px: 36,
  font_size_px: 11,
  quiet_zone_px: 8,
  show_human_readable: true,
  text_align: "center",
  foreground_color: "#0f172a",
  background_color: "#ffffff",
  description: "",
  is_default: false,
  is_active: true,
};

export default function BarcodeTemplatesPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [companyId, setCompanyId] = useState(userCompanyId ? String(userCompanyId) : "");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [seedModalOpen, setSeedModalOpen] = useState(false);
  const [seedingManual, setSeedingManual] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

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

  const handleSeedConfirm = async (targetCompanyId, rowsToSeed = [], isAllMissing = true) => {
    setSeedingManual(true);
    try {
      if (isAllMissing) {
        const res = await seedMut.mutateAsync({ company_id: Number(targetCompanyId) });
        const count = res?.data?.seeded_count ?? res?.seeded_count ?? rowsToSeed.length;
        toast.success(`Seeded ${count} default barcode template(s).`);
      } else {
        let seeded = 0;
        for (const tpl of rowsToSeed) {
          await createMut.mutateAsync({
            company_id: Number(targetCompanyId),
            template_code: tpl.template_code,
            template_name: tpl.template_name,
            barcode_type: tpl.barcode_type,
            prefix: tpl.prefix,
            code_length: tpl.code_length,
            padding_char: tpl.padding_char,
            separator: tpl.separator,
            include_check_digit: tpl.include_check_digit,
            bar_width_px: tpl.bar_width_px,
            bar_height_px: tpl.bar_height_px,
            font_size_px: tpl.font_size_px,
            quiet_zone_px: tpl.quiet_zone_px,
            show_human_readable: tpl.show_human_readable,
            text_align: tpl.text_align,
            foreground_color: tpl.foreground_color,
            background_color: tpl.background_color,
            description: tpl.description,
            is_default: tpl.is_default,
          });
          seeded += 1;
        }
        toast.success(`Seeded ${seeded} selected barcode template(s).`);
      }
      return true;
    } catch (e) {
      toast.error(getBarcodeErrorMessage(e, "Failed to seed barcode templates"));
      return false;
    } finally {
      setSeedingManual(false);
    }
  };

  const { data: templatesResp, isLoading } = useBarcodeTemplatesList(
    {
      ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(typeFilter ? { barcode_type: typeFilter } : {}),
      limit: 100,
    },
    { enabled: Boolean(activeCompanyId) }
  );
  const templates = useMemo(() => extractList(templatesResp, ["templates"]), [templatesResp]);

  const createMut = useCreateBarcodeTemplateMutation();
  const updateMut = useUpdateBarcodeTemplateMutation();
  const defaultMut = useSetDefaultBarcodeTemplateMutation();
  const seedMut = useSeedBarcodeTemplatesMutation();
  const deleteMut = useDeleteBarcodeTemplateMutation();

  const openCreate = (seedSource = null) => {
    setEditing(null);
    setForm(
      seedSource
        ? {
            ...EMPTY_FORM,
            ...seedSource,
            template_code: "",
            template_name: `${seedSource.template_name} (Copy)`,
            is_default: false,
          }
        : { ...EMPTY_FORM }
    );
    setModalOpen(true);
  };

  const openEdit = (tpl) => {
    setEditing(tpl);
    setForm({
      ...EMPTY_FORM,
      ...tpl,
      description: tpl.description || "",
    });
    setModalOpen(true);
  };

  const previewString = useMemo(() => {
    const sym = String(form.barcode_type || "INTERNAL").toUpperCase();
    const pref = String(form.prefix || (sym === "INTERNAL" || sym === "EAN13" ? "890" : "PF"));
    if (sym === "INTERNAL" || sym === "EAN13" || sym === "EAN" || sym === "UPC" || sym === "UPCA") {
      const len = Number(form.code_length) || (sym.startsWith("UPC") ? 12 : 13);
      return pref.replace(/\D/g, "").padEnd(len - 1, "0").slice(0, len - 1) + "7";
    }
    return [pref, "SILK01", "2026"].filter(Boolean).join(form.separator || "");
  }, [form.barcode_type, form.prefix, form.code_length, form.separator]);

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
        code_length: Number(form.code_length) || 13,
        bar_width_px: Number(form.bar_width_px) || 2,
        bar_height_px: Number(form.bar_height_px) || 36,
        font_size_px: Number(form.font_size_px) || 11,
        quiet_zone_px: Number(form.quiet_zone_px) || 8,
        template_code: form.template_code?.trim() || undefined,
      };
      if (editing?.id) {
        await updateMut.mutateAsync({ id: editing.id, data: payload });
        toast.success("Barcode template updated");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Barcode template created");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(getBarcodeErrorMessage(err, "Failed to save barcode template"));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Barcode Symbology Templates"
        subtitle="Configure encoding rules, prefixes, GS1 check digits, bar heights, and colors used across Barcode Generator."
        breadcrumbs={[
          { label: "Dashboard", href: ROUTES.DASHBOARD },
          { label: "Barcode & Labels", href: ROUTES.BARCODE_GENERATOR },
          { label: "Barcode Templates" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-bottom" data-tip="Inspect & seed standard symbology templates">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Sparkles}
                loading={seedMut.isPending || seedingManual}
                onClick={() => setSeedModalOpen(true)}
              >
                Seed Defaults
              </Button>
            </div>
            <Button type="button" variant="clip-six" size="sm" icon={Plus} onClick={() => openCreate(null)}>
              New Barcode Template
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="rounded-2xl bg-base-100 border border-base-300 p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by template name, code, or prefix..."
            className="input input-sm input-bordered w-full pl-9 rounded-xl"
          />
        </div>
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
        <MasterFilterDropdown
          label="All Symbologies"
          icon={Tag}
          value={typeFilter}
          minWidth="min-w-[175px]"
          options={[
            { value: "", label: "All Symbologies" },
            ...BARCODE_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
          ]}
          onChange={setTypeFilter}
        />
      </div>

      {/* Templates Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-64 rounded-3xl bg-base-200 animate-pulse" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center space-y-3">
          <FileCode2 className="w-10 h-10 text-base-content/35 mx-auto" />
          <p className="font-bold text-sm text-base-content">No barcode templates configured yet</p>
          <div className="flex justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={Sparkles}
              onClick={() => setSeedModalOpen(true)}
            >
              Load Recommended Templates
            </Button>
            <Button type="button" variant="clip-six" size="sm" onClick={() => openCreate(null)}>
              Create Custom Template
            </Button>
          </div>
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
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-base-200 text-base-content/75">
                        {tpl.template_code}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${BARCODE_TYPE_STYLES[tpl.barcode_type] || BARCODE_TYPE_STYLES.INTERNAL}`}>
                        {tpl.barcode_type}
                      </span>
                      {tpl.is_default && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Default
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-base-content mt-1.5 truncate">{tpl.template_name}</h3>
                    {tpl.description && (
                      <p className="text-[11px] text-base-content/60 line-clamp-2 mt-0.5">{tpl.description}</p>
                    )}
                  </div>
                </div>

                {/* Live Symbology Visual */}
                <div className="rounded-2xl bg-base-200/50 border border-base-300 p-4 flex items-center justify-center min-h-[108px]">
                  <BarcodeSvgPreview
                    code={tpl.sample_barcode}
                    barcodeType={tpl.barcode_type}
                    height={tpl.bar_height_px}
                    width={190}
                    barColor={tpl.foreground_color}
                    backgroundColor={tpl.background_color}
                    showText={tpl.show_human_readable}
                    fontSize={tpl.font_size_px}
                    textAlign={tpl.text_align}
                    quietZone={tpl.quiet_zone_px}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px] bg-base-200/35 rounded-xl p-2.5">
                  <div>
                    <span className="text-base-content/50 block">Prefix</span>
                    <span className="font-mono font-bold text-base-content">{tpl.prefix || "—"}</span>
                  </div>
                  <div>
                    <span className="text-base-content/50 block">Digits / Len</span>
                    <span className="font-mono font-bold text-base-content">
                      {tpl.code_length}{tpl.include_check_digit ? " (Chk)" : ""}
                    </span>
                  </div>
                  <div>
                    <span className="text-base-content/50 block">Dimensions</span>
                    <span className="font-mono font-bold text-base-content">{tpl.bar_height_px}px</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-base-200 flex flex-wrap items-center justify-between gap-2">
                <div className="tooltip tooltip-top tooltip-primary" data-tip="Load rule into Barcode Generator Studio">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    icon={Wand2}
                    onClick={() => navigate(`${ROUTES.BARCODE_GENERATOR}?template_id=${tpl.id}`)}
                  >
                    Use in Generator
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
                  <div className="tooltip tooltip-top" data-tip="Clone Template">
                    <button
                      type="button"
                      onClick={() => openCreate(tpl)}
                      aria-label="Clone Template"
                      className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="tooltip tooltip-top tooltip-primary" data-tip="Edit Template">
                    <button
                      type="button"
                      onClick={() => openEdit(tpl)}
                      aria-label="Edit Template"
                      className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Template">
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteMut.mutateAsync(tpl.id);
                        toast.success("Barcode template deleted");
                      }}
                      aria-label="Delete Template"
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

      {/* Create / Edit Modal */}
      {isFormRendered && (
        <div
          className={backdropClasses}
          onClick={handleCloseForm}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-2xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
              <h3 className="text-base font-black text-base-content">
                {editing ? "Edit Barcode Template" : "Create Barcode Symbology Template"}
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

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-center">
                <BarcodeSvgPreview
                  code={previewString}
                  barcodeType={form.barcode_type}
                  height={Number(form.bar_height_px) || 36}
                  width={220}
                  barColor={form.foreground_color}
                  backgroundColor={form.background_color}
                  showText={form.show_human_readable}
                  fontSize={Number(form.font_size_px) || 11}
                  textAlign={form.text_align}
                  quietZone={Number(form.quiet_zone_px) || 8}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Template Name *</label>
                  <input
                    type="text"
                    required
                    value={form.template_name}
                    onChange={(e) => setForm((f) => ({ ...f, template_name: e.target.value }))}
                    placeholder="e.g. Pooja Ethnic EAN-13"
                    className="input input-sm input-bordered w-full rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Template Code (Optional Auto)</label>
                  <input
                    type="text"
                    value={form.template_code}
                    onChange={(e) => setForm((f) => ({ ...f, template_code: e.target.value.toUpperCase() }))}
                    placeholder="BT-001"
                    className="input input-sm input-bordered w-full rounded-xl font-mono"
                  />
                </div>
                <FormSelect
                  size="sm"
                  required
                  label="Symbology Standard"
                  value={form.barcode_type}
                  options={BARCODE_TYPE_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                    sub: o.value,
                  }))}
                  onChange={(val) => setForm((f) => ({ ...f, barcode_type: val }))}
                />
                <div>
                  <label className="font-bold block mb-1">Prefix</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={form.prefix}
                    onChange={(e) => setForm((f) => ({ ...f, prefix: e.target.value }))}
                    className="input input-sm input-bordered w-full rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Code Length</label>
                  <input
                    type="number"
                    min={6}
                    max={64}
                    value={form.code_length}
                    onChange={(e) => setForm((f) => ({ ...f, code_length: e.target.value }))}
                    className="input input-sm input-bordered w-full rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Separator</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={form.separator}
                    onChange={(e) => setForm((f) => ({ ...f, separator: e.target.value }))}
                    placeholder="-"
                    className="input input-sm input-bordered w-full rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Bar Height (px)</label>
                  <input
                    type="number"
                    min={14}
                    max={120}
                    value={form.bar_height_px}
                    onChange={(e) => setForm((f) => ({ ...f, bar_height_px: e.target.value }))}
                    className="input input-sm input-bordered w-full rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Text Font Size (px)</label>
                  <input
                    type="number"
                    min={6}
                    max={24}
                    value={form.font_size_px}
                    onChange={(e) => setForm((f) => ({ ...f, font_size_px: e.target.value }))}
                    className="input input-sm input-bordered w-full rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Foreground Color</label>
                  <input
                    type="color"
                    value={form.foreground_color}
                    onChange={(e) => setForm((f) => ({ ...f, foreground_color: e.target.value }))}
                    className="h-8 w-full rounded-xl border border-base-300 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Background Color</label>
                  <input
                    type="color"
                    value={form.background_color}
                    onChange={(e) => setForm((f) => ({ ...f, background_color: e.target.value }))}
                    className="h-8 w-full rounded-xl border border-base-300 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1">Notes / Usage Guidance</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="textarea textarea-sm textarea-bordered w-full rounded-xl"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-xs checkbox-primary"
                    checked={form.include_check_digit}
                    onChange={(e) => setForm((f) => ({ ...f, include_check_digit: e.target.checked }))}
                  />
                  Include Check Digit
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-xs checkbox-primary"
                    checked={form.show_human_readable}
                    onChange={(e) => setForm((f) => ({ ...f, show_human_readable: e.target.checked }))}
                  />
                  Show Human-Readable Digits
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-xs checkbox-primary"
                    checked={form.is_default}
                    onChange={(e) => setForm((f) => ({ ...f, is_default: e.target.checked }))}
                  />
                  Set as Company Default
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-base-200">
                <Button type="button" variant="outline" size="sm" onClick={handleCloseForm}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="clip-six"
                  size="sm"
                  loading={createMut.isPending || updateMut.isPending}
                >
                  {editing ? "Save Changes" : "Create Template"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BarcodeTemplateSeedModal
        isOpen={seedModalOpen}
        seeding={seedMut.isPending || seedingManual}
        defaultCompanyId={activeCompanyId}
        onClose={() => setSeedModalOpen(false)}
        onConfirm={handleSeedConfirm}
      />
    </div>
  );
}
