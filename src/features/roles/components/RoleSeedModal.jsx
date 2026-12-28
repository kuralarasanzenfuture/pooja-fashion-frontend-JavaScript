import { useState } from "react";
import { Sparkles, X, CheckCircle2 } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import { DEFAULT_COMPANY_ROLE_PRESETS, getRoleTheme } from "../utils/roleConstants.js";

function RoleSeedModalBody({
  onClose,
  onConfirm,
  isSeeding,
  defaultCompanyId,
  canSelectCompany,
}) {
  const [companyId, setCompanyId] = useState(
    defaultCompanyId ? String(defaultCompanyId) : ""
  );
  const [error, setError] = useState("");

  const resolvedCompanyId = companyId || (defaultCompanyId ? String(defaultCompanyId) : "");

  const handleSubmit = (e) => {
    e.preventDefault();
    const id = Number(resolvedCompanyId);
    if (!id || id <= 0) {
      setError("Please select a target company.");
      return;
    }
    setError("");
    onConfirm?.(id);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      {/* Pinned Header */}
      <div className="px-6 pt-5 pb-4 border-b border-base-200 flex items-center justify-between gap-3 shrink-0 bg-base-100">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-base-content truncate">
              Seed Default Business Roles
            </h2>
            <p className="text-xs text-base-content/60">
              Initialize standard store roles & system baseline without overwriting existing ones.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 cursor-pointer shrink-0"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Company Picker (Pinned above scrollable table so dropdown never clips) */}
      {canSelectCompany && (
        <div className="px-6 pt-4 pb-1 shrink-0 relative z-20">
          <CompanySelect
            value={resolvedCompanyId}
            onChange={(id) => {
              setCompanyId(id ? String(id) : "");
              if (error) setError("");
            }}
            error={error}
            required
            disabled={isSeeding}
            label="Target Company"
            placeholder="-- Select Company --"
          />
        </div>
      )}

      {/* Scrollable Role Presets Table Preview */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 scrollbar-thin">
        <div className="rounded-2xl border border-base-300/90 overflow-hidden bg-base-100 shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-base-200 bg-base-200/65 text-[11px] font-bold uppercase tracking-wider text-base-content/65 select-none">
                  <th className="py-2.5 px-3.5 text-center w-12 whitespace-nowrap">#</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Role Code</th>
                  <th className="py-2.5 px-3.5">Role Name & Description</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200/80 text-xs">
                {DEFAULT_COMPANY_ROLE_PRESETS.map((role, idx) => {
                  const theme = getRoleTheme(role.code);
                  return (
                    <tr key={role.code} className="hover:bg-base-200/40 transition-colors">
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                        <span className="font-mono text-xs font-semibold text-base-content/65 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold border ${theme.badge}`}
                        >
                          {role.code}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="font-bold text-base-content">{role.name}</div>
                        <div className="text-[11px] text-base-content/55 mt-0.5 leading-snug">
                          {role.description}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {role.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pinned Footer */}
      <div className="px-6 py-4 border-t border-base-200 bg-base-200/35 flex items-center justify-between gap-3 shrink-0">
        <span className="text-[11px] font-medium text-base-content/55 hidden sm:inline">
          {DEFAULT_COMPANY_ROLE_PRESETS.length} standard company roles + system baseline ready
        </span>
        <div className="flex items-center gap-2.5 ml-auto">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSeeding}>
            Cancel
          </Button>
          <Button
            variant="clip-six"
            size="sm"
            type="submit"
            icon={CheckCircle2}
            loading={isSeeding}
            disabled={isSeeding}
          >
            Seed {DEFAULT_COMPANY_ROLE_PRESETS.length} Default Roles
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * Admin & Super Admin modal to seed the 10 standard company roles + system baseline.
 */
export default function RoleSeedModal({
  isOpen = false,
  onClose,
  onConfirm,
  isSeeding = false,
  defaultCompanyId = null,
  canSelectCompany = true,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <RoleSeedModalBody
          key={`${isOpen}-${defaultCompanyId ?? "none"}`}
          onClose={handleClose}
          onConfirm={onConfirm}
          isSeeding={isSeeding}
          defaultCompanyId={defaultCompanyId}
          canSelectCompany={canSelectCompany}
        />
      </div>
    </div>
  );
}
