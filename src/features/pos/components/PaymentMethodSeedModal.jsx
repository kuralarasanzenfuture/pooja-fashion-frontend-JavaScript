import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { Sparkles, X, Check, CheckCircle2, CreditCard } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useAllPaymentMethods } from "../hooks/usePaymentMethods.js";
import { PaymentMethodTypeBadge } from "./PosStatusBadge.jsx";
import {
  DEFAULT_PAYMENT_METHODS_SEED,
  POS_CODE_BADGE_CLASS,
  extractList,
} from "../utils/posHelper.js";

export default function PaymentMethodSeedModal({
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
        className={`w-full max-w-3xl bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <PaymentMethodSeedBody
          key={defaultCompanyId || "seed-pm"}
          seeding={seeding}
          defaultCompanyId={defaultCompanyId}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function PaymentMethodSeedBody({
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

  const { data: existingResp } = useAllPaymentMethods(
    effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {},
    { enabled: Boolean(effectiveCompanyId) }
  );
  const existingCodes = useMemo(() => {
    const list = extractList(existingResp, ["payment_methods"]);
    return new Set(list.map((m) => String(m.method_code || "").toUpperCase()));
  }, [existingResp]);

  const [deselectedCodes, setDeselectedCodes] = useState(() => new Set());

  const missingDefaults = useMemo(
    () =>
      DEFAULT_PAYMENT_METHODS_SEED.filter(
        (m) => !existingCodes.has(m.method_code.toUpperCase())
      ),
    [existingCodes]
  );

  const rowsToSeed = useMemo(
    () => missingDefaults.filter((m) => !deselectedCodes.has(m.method_code)),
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
              Seed Default Payment Methods
            </h3>
            <p className="text-xs text-base-content/60">
              Initialize standard Cash, UPI, Card, Bank Transfer & Customer Credit tenders without duplicating existing codes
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
          required
          value={effectiveCompanyId}
          onChange={(val) => setSelectedCompanyId(val ? String(val) : "")}
        />
      )}

      {/* Structured Seed Details Preview Table matching Payment Methods spec */}
      <div className="rounded-2xl border border-base-300 overflow-hidden bg-base-100">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-200 bg-base-200/60 text-[10px] font-bold uppercase tracking-wider text-base-content/60">
                <th className="py-2.5 px-3 w-16 text-center">ID</th>
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Payment method</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3 text-center">Reference required</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/75 text-xs">
              {DEFAULT_PAYMENT_METHODS_SEED.map((pm) => {
                const alreadyExists = existingCodes.has(pm.method_code.toUpperCase());
                const isChecked = !alreadyExists && !deselectedCodes.has(pm.method_code);

                return (
                  <tr
                    key={pm.method_code}
                    onClick={() => {
                      if (!alreadyExists) toggleRow(pm.method_code);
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
                            onChange={() => toggleRow(pm.method_code)}
                            onClick={(e) => e.stopPropagation()}
                            className="checkbox checkbox-primary checkbox-xs"
                            aria-label={`Select ${pm.method_name}`}
                          />
                        )}
                        <span className="font-mono text-[11px] font-bold text-base-content/65">
                          #{pm.seq}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className={POS_CODE_BADGE_CLASS}>
                        <CreditCard className="w-3 h-3 shrink-0" />
                        {pm.method_code}
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-base-content">{pm.method_name}</div>
                      <div className="text-[11px] text-base-content/55 line-clamp-1">
                        {pm.description}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex flex-col gap-0.5 items-start">
                        <PaymentMethodTypeBadge type={pm.method_type} />
                        <span className="font-mono text-[10px] text-base-content/50 px-1">
                          {pm.method_type}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      {pm.requires_reference ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300">
                          Yes
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800/70 dark:text-slate-300">
                          No
                        </span>
                      )}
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
              ? `${rowsToSeed.length} payment method(s) ready to seed into company #${effectiveCompanyId}`
              : "All 5 standard payment methods already exist for this company"
            : "Select a target company to seed payment methods"}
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
              ? `Seed ${rowsToSeed.length} Method${rowsToSeed.length === 1 ? "" : "s"} Now`
              : "Already Seeded"}
          </Button>
        </div>
      </div>
    </div>
  );
}
