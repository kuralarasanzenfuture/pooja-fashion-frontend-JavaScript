import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { Sparkles, CheckCircle2, X, HelpCircle } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import {
  STANDARD_DISCOUNT_TEMPLATES,
  DISCOUNT_TYPES,
  formatCompactNumber,
} from "../utils/discountHelper.js";

/**
 * DiscountSeedModal Component
 * One-click initialization of the 8 demo promotional discount templates.
 */
export default function DiscountSeedModal({
  isOpen = false,
  defaultCompanyId = null,
  onClose,
  onConfirm,
  isSeeding = false,
}) {
  const user = useSelector((state) => state.auth.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id;
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: Boolean(isOpen && canSelectCompany) }
  );

  const [companyId, setCompanyId] = useState(userCompanyId || defaultCompanyId || "");

  useEffect(() => {
    if (!isOpen) return;
    if (userCompanyId) {
      setCompanyId(String(userCompanyId));
    } else if (defaultCompanyId) {
      setCompanyId(String(defaultCompanyId));
    } else {
      const raw = companiesResp?.data || companiesResp?.companies || companiesResp || [];
      const firstId = Array.isArray(raw) && raw[0]?.id ? String(raw[0].id) : "";
      setCompanyId((prev) => prev || firstId);
    }
  }, [isOpen, userCompanyId, defaultCompanyId, companiesResp]);

  if (!isRendered) return null;

  const handleSeed = () => {
    const targetCompanyId = canSelectCompany ? companyId : userCompanyId || null;
    onConfirm?.(targetCompanyId ? Number(targetCompanyId) : undefined);
  };

  return (
    <div
      className={backdropClasses}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-3xl p-0 rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative px-6 py-5 border-b border-base-200 bg-gradient-to-r from-primary/10 via-base-100 to-base-200/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content tracking-tight">
                Seed Demo Promotional Discounts
              </h3>
              <p className="text-xs text-base-content/60 font-medium">
                Populate curated retail summer, festive, shirt, bundle, clearance & fabric demo discounts
              </p>
            </div>
          </div>

          <div className="tooltip tooltip-left" data-tip="Close">
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <p className="text-xs text-base-content/80 leading-relaxed">
            Seed all {STANDARD_DISCOUNT_TEMPLATES.length} demo promotional discount rules in one click:
          </p>

          <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100 shadow-xs">
            <table className="w-full text-left text-xs border-collapse font-mono text-[11px]">
              <thead>
                <tr className="border-b border-base-200 bg-base-200/60 font-sans text-[10px] font-bold uppercase tracking-wider text-base-content/70">
                  <th className="py-2.5 px-3 text-center">ID</th>
                  <th className="py-2.5 px-3">Discount Code</th>
                  <th className="py-2.5 px-3">Discount Name</th>
                  <th className="py-2.5 px-3 text-center">Type</th>
                  <th className="py-2.5 px-3 text-center">Value</th>
                  <th className="py-2.5 px-3 text-center">Min Qty</th>
                  <th className="py-2.5 px-3 text-center">Max Discount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {STANDARD_DISCOUNT_TEMPLATES.map((tpl, idx) => (
                  <tr key={tpl.discount_code} className="hover:bg-base-200/40">
                    <td className="py-2.5 px-3 text-center font-bold text-base-content/60">
                      {tpl.id ?? idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-base-content">
                      <span className="bg-base-200 px-1.5 py-0.5 rounded border border-base-300">
                        {tpl.discount_code}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-sans font-bold text-base-content">
                      {tpl.discount_name}
                    </td>
                    <td className="py-2.5 px-3 text-center font-sans">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          tpl.discount_type === DISCOUNT_TYPES.PERCENTAGE
                            ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25"
                            : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                        }`}
                      >
                        {tpl.discount_type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-primary">
                      {tpl.discount_type === DISCOUNT_TYPES.PERCENTAGE
                        ? `${formatCompactNumber(tpl.discount_value)}%`
                        : `₹${formatCompactNumber(tpl.discount_value)}`}
                    </td>
                    <td className="py-2.5 px-3 text-center text-base-content/80">
                      {tpl.minimum_quantity !== null && tpl.minimum_quantity !== undefined ? (
                        <span className="font-bold">{tpl.minimum_quantity}</span>
                      ) : (
                        <span className="text-base-content/40">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center text-amber-600 dark:text-amber-400 font-bold">
                      {tpl.maximum_discount !== null && tpl.maximum_discount !== undefined ? (
                        `₹${Number(tpl.maximum_discount).toLocaleString("en-IN")}`
                      ) : (
                        <span className="text-base-content/40 font-normal">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 text-primary font-bold">
              <HelpCircle className="w-4 h-4" />
              <span className="uppercase tracking-wider font-black">Safe Idempotent Seed</span>
            </div>
            <p className="text-xs text-base-content/75 leading-relaxed">
              Existing promo codes (<code className="font-mono">SUMMER10</code>,{" "}
              <code className="font-mono">FESTIVE15</code>,{" "}
              <code className="font-mono">SHIRT100</code>, etc.) are automatically skipped so custom
              edits are never overwritten.
            </p>
          </div>

          {canSelectCompany && (
            <div className="pt-2 border-t border-base-200">
              <CompanySelect
                value={companyId}
                onChange={setCompanyId}
                required
                label="Target Company"
                placeholder="-- Select Company --"
              />
            </div>
          )}

          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Ready to seed into company discount master immediately.</span>
          </div>
        </div>

        <div className="px-6 py-4 bg-base-200/60 border-t border-base-200 flex items-center justify-end gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={isSeeding}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="clip-six"
            size="sm"
            onClick={handleSeed}
            loading={isSeeding}
            icon={Sparkles}
          >
            {isSeeding ? "Seeding Demo Data..." : "Seed Demo Discounts"}
          </Button>
        </div>
      </div>
    </div>
  );
}
