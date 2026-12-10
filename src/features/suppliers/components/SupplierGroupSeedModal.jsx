import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  Sparkles,
  X,
  Check,
  CheckCircle2,
  Factory,
  Building2,
  Truck,
  ShoppingBag,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllSupplierGroups } from "../hooks/useSupplierGroups.js";
import {
  DEFAULT_SUPPLIER_GROUPS_SEED,
  extractList,
  formatCurrency,
  getSupplierGroupTheme,
} from "../utils/supplierHelper.js";

const TIER_ICONS = {
  manufacturer: Factory,
  wholesale: Building2,
  weaver: Sparkles,
  distributor: Truck,
  retail: ShoppingBag,
};

export default function SupplierGroupSeedModal({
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
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <SupplierGroupSeedBody
          key={defaultCompanyId || "seed"}
          seeding={seeding}
          defaultCompanyId={defaultCompanyId}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function SupplierGroupSeedBody({
  seeding,
  defaultCompanyId,
  handleClose,
  onConfirm,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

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

  const { data: existingResp } = useAllSupplierGroups(
    effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {},
    { enabled: Boolean(effectiveCompanyId) }
  );
  const existingCodes = useMemo(() => {
    const list = extractList(existingResp, ["supplier_groups"]);
    return new Set(list.map((g) => String(g.group_code || "").toUpperCase()));
  }, [existingResp]);

  const [deselectedCodes, setDeselectedCodes] = useState(() => new Set());

  const rowsToSeed = useMemo(
    () =>
      DEFAULT_SUPPLIER_GROUPS_SEED.filter(
        (t) =>
          !existingCodes.has(t.group_code.toUpperCase()) &&
          !deselectedCodes.has(t.group_code)
      ),
    [existingCodes, deselectedCodes]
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
    const ok = await onConfirm?.(Number(effectiveCompanyId), rowsToSeed);
    if (ok !== false) handleClose();
  };

  return (
    <div className="p-6 space-y-4 overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">Seed Default Supplier Groups</h3>
            <p className="text-xs text-base-content/60">
              Standard textile procurement groups & default AP credit policies ready to initialize cleanly
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {canSelectCompany && (
        <CompanySelect
          label="Target Company"
          required={true}
          value={effectiveCompanyId}
          onChange={(val) => setSelectedCompanyId(val ? String(val) : "")}
        />
      )}

      {/* Structured Preview Table */}
      <div className="rounded-2xl border border-base-300 overflow-hidden bg-base-100">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-200 bg-base-200/60 text-[10px] font-bold uppercase tracking-wider text-base-content/60">
                <th className="py-2.5 px-3 w-14 text-center">ID</th>
                <th className="py-2.5 px-3">Group Code</th>
                <th className="py-2.5 px-3">Group Name</th>
                <th className="py-2.5 px-3 text-right">Credit Limit</th>
                <th className="py-2.5 px-3 text-center">Credit Days</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/75 text-xs">
              {DEFAULT_SUPPLIER_GROUPS_SEED.map((g) => {
                const alreadyExists = existingCodes.has(g.group_code.toUpperCase());
                const isChecked = !alreadyExists && !deselectedCodes.has(g.group_code);
                const theme = getSupplierGroupTheme(g.group_name, g.group_code);
                const TierIcon = TIER_ICONS[theme.variant] || Building2;

                return (
                  <tr
                    key={g.group_code}
                    onClick={() => {
                      if (!alreadyExists) toggleRow(g.group_code);
                    }}
                    className={`transition-colors ${
                      alreadyExists
                        ? "bg-base-200/30 opacity-75"
                        : "hover:bg-base-200/45 cursor-pointer"
                    }`}
                  >
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {!alreadyExists && (
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleRow(g.group_code)}
                            onClick={(e) => e.stopPropagation()}
                            className="checkbox checkbox-primary checkbox-xs"
                            aria-label={`Select ${g.group_name}`}
                          />
                        )}
                        <span className="font-mono text-[11px] font-bold text-base-content/65">
                          #{g.seq}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-mono text-[11px] font-bold border ${theme.badge}`}
                      >
                        <TierIcon className={`w-3 h-3 shrink-0 ${theme.iconColor}`} />
                        {g.group_code}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-base-content">{g.group_name}</div>
                      <div className="text-[11px] text-base-content/55 line-clamp-1">
                        {g.description}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-base-content whitespace-nowrap">
                      {formatCurrency(g.default_credit_limit, false)}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 font-mono text-[11px] font-bold">
                        {g.default_credit_days} days
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {alreadyExists ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" /> Seeded
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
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

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-base-200">
        <span className="text-[11px] text-base-content/55">
          {effectiveCompanyId
            ? rowsToSeed.length > 0
              ? `${rowsToSeed.length} new tier(s) selected to insert in sequence`
              : "All 4 standard supplier groups already exist for this company"
            : "Select a target company to seed defaults"}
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
              ? `Seed ${rowsToSeed.length} Tier${rowsToSeed.length === 1 ? "" : "s"} Now`
              : "Already Seeded"}
          </Button>
        </div>
      </div>
    </div>
  );
}
