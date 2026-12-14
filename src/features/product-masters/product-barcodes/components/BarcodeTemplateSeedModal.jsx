import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { Sparkles, X, Check, CheckCircle2 } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useBarcodeTemplatesList } from "../hooks/useProductBarcodes.js";
import { BarcodeSvgPreview } from "./BarcodeGraphics.jsx";
import {
  BARCODE_TYPE_STYLES,
  DEFAULT_BARCODE_TEMPLATES_SEED,
} from "../utils/barcodeHelper.js";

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

export default function BarcodeTemplateSeedModal({
  isOpen = false,
  seeding = false,
  defaultCompanyId = "",
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={backdropClasses}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-4xl bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <BarcodeTemplateSeedBody
          key={defaultCompanyId || "seed-bc-tpl"}
          seeding={seeding}
          defaultCompanyId={defaultCompanyId}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function BarcodeTemplateSeedBody({
  seeding,
  defaultCompanyId,
  handleClose,
  onConfirm,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);

  const [selectedCompanyId, setSelectedCompanyId] = useState(() =>
    userCompanyId ? String(userCompanyId) : defaultCompanyId ? String(defaultCompanyId) : ""
  );

  const effectiveCompanyId = useMemo(() => {
    if (selectedCompanyId) return selectedCompanyId;
    if (companies.length === 1) return String(companies[0].id);
    return "";
  }, [selectedCompanyId, companies]);

  const { data: existingResp } = useBarcodeTemplatesList(
    effectiveCompanyId ? { company_id: Number(effectiveCompanyId), limit: 100 } : {},
    { enabled: Boolean(effectiveCompanyId) }
  );

  const existingCodes = useMemo(() => {
    const list = extractList(existingResp, ["templates"]);
    return new Set(list.map((t) => String(t.template_code || "").toUpperCase()));
  }, [existingResp]);

  const [deselectedCodes, setDeselectedCodes] = useState(() => new Set());

  const missingDefaults = useMemo(
    () =>
      DEFAULT_BARCODE_TEMPLATES_SEED.filter(
        (t) => !existingCodes.has(t.template_code.toUpperCase())
      ),
    [existingCodes]
  );

  const rowsToSeed = useMemo(
    () => missingDefaults.filter((t) => !deselectedCodes.has(t.template_code)),
    [missingDefaults, deselectedCodes]
  );

  const toggleRow = (code) => {
    setDeselectedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const handleRun = async () => {
    if (!effectiveCompanyId || rowsToSeed.length === 0) return;
    const isAllMissing = rowsToSeed.length === missingDefaults.length;
    const ok = await onConfirm?.(Number(effectiveCompanyId), rowsToSeed, isAllMissing);
    if (ok !== false) handleClose();
  };

  return (
    <div className="p-6 space-y-4 overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              Seed Default Barcode Symbology Templates
            </h3>
            <p className="text-xs text-base-content/60">
              Initialize standard GS1 India EAN-13, Code 128, Code 39, UPC-A &amp; Smart QR rules without duplicating existing codes.
            </p>
          </div>
        </div>
        <div className="tooltip tooltip-left" data-tip="Close">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {canSelectCompany && (
        <CompanySelect
          label="Target Company"
          required
          value={effectiveCompanyId}
          onChange={(val) => setSelectedCompanyId(val ? String(val) : "")}
        />
      )}

      {/* Structured Seed Preview Table */}
      <div className="rounded-2xl border border-base-300 overflow-hidden bg-base-100">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-200 bg-base-200/60 text-[10px] font-bold uppercase tracking-wider text-base-content/60">
                <th className="py-2.5 px-3 w-14 text-center">ID</th>
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Template Name</th>
                <th className="py-2.5 px-3">Symbology &amp; Prefix</th>
                <th className="py-2.5 px-3 text-center">Sample Preview</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/75 text-xs">
              {DEFAULT_BARCODE_TEMPLATES_SEED.map((tpl) => {
                const alreadyExists = existingCodes.has(tpl.template_code.toUpperCase());
                const isChecked = !alreadyExists && !deselectedCodes.has(tpl.template_code);
                const sample =
                  tpl.barcode_type === "UPCA"
                    ? `${tpl.prefix}0001001234`.slice(0, 12)
                    : tpl.barcode_type === "INTERNAL" || tpl.barcode_type === "EAN13"
                    ? `${tpl.prefix}0001001042`
                    : `${tpl.prefix}${tpl.separator}PF1042`;

                return (
                  <tr
                    key={tpl.template_code}
                    onClick={() => {
                      if (!alreadyExists) toggleRow(tpl.template_code);
                    }}
                    className={`transition-colors ${
                      alreadyExists
                        ? "bg-base-200/30 opacity-80"
                        : "hover:bg-base-200/45 cursor-pointer"
                    }`}
                  >
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {!alreadyExists && (
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleRow(tpl.template_code)}
                            onClick={(e) => e.stopPropagation()}
                            className="checkbox checkbox-primary checkbox-xs"
                            aria-label={`Select ${tpl.template_name}`}
                          />
                        )}
                        <span className="font-mono text-[11px] font-bold text-base-content/65">
                          #{tpl.seq}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-base-200 text-base-content">
                        {tpl.template_code}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-base-content flex items-center gap-1.5 flex-wrap">
                        <span>{tpl.template_name}</span>
                        {tpl.is_default && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-extrabold">
                            DEFAULT
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-base-content/55 line-clamp-1">
                        {tpl.description}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            BARCODE_TYPE_STYLES[tpl.barcode_type] || BARCODE_TYPE_STYLES.INTERNAL
                          }`}
                        >
                          {tpl.barcode_type}
                        </span>
                        <span className="font-mono text-[11px] text-base-content/75 font-semibold">
                          Prefix {tpl.prefix || "AUTO"} · {tpl.code_length}d
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <div className="inline-flex items-center justify-center">
                        <BarcodeSvgPreview
                          code={sample}
                          barcodeType={tpl.barcode_type}
                          height={22}
                          width={104}
                          barColor={tpl.foreground_color}
                          backgroundColor={tpl.background_color}
                          showText={false}
                          quietZone={3}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {alreadyExists ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" /> Seeded
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                          {isChecked ? "Ready" : "Skipped"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-base-200">
        <span className="text-[11px] text-base-content/55">
          {effectiveCompanyId
            ? rowsToSeed.length > 0
              ? `${rowsToSeed.length} missing symbology template(s) selected to seed`
              : "All 5 standard barcode templates are already seeded for this company"
            : "Select a target company to inspect & seed templates"}
        </span>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={seeding}>
            Cancel
          </Button>
          <Button
            variant="clip-six"
            size="sm"
            icon={Check}
            loading={seeding}
            disabled={(canSelectCompany && !effectiveCompanyId) || rowsToSeed.length === 0}
            onClick={handleRun}
          >
            {rowsToSeed.length > 0
              ? `Seed ${rowsToSeed.length} Template${rowsToSeed.length === 1 ? "" : "s"} Now`
              : "Already Seeded"}
          </Button>
        </div>
      </div>
    </div>
  );
}
