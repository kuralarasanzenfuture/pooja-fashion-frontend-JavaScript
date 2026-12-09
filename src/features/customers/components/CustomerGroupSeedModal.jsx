import { useState } from "react";
import { useSelector } from "react-redux";
import { Sparkles, CheckCircle2, X, Users } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import { toast } from "../../../common/components/toast/index.js";
import { formatCurrency } from "../utils/customerHelper.js";

const DEFAULT_GROUP_PREVIEWS = [
  {
    code: "RETAIL",
    name: "Retail Customer",
    desc: "Walk-in and regular retail garment buyers",
    limit: 0,
    days: 0,
  },
  {
    code: "WHOLESALE",
    name: "Wholesale Customer",
    desc: "B2B wholesale textile dealers and bulk buyers",
    limit: 50000,
    days: 30,
  },
  {
    code: "VIP",
    name: "VIP Customer",
    desc: "Preferred loyal customers with special credit privileges",
    limit: 25000,
    days: 15,
  },
];

export default function CustomerGroupSeedModal({
  isOpen = false,
  defaultCompanyId = "",
  isSeeding = false,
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
        className={`w-full max-w-lg bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
      >
        <CustomerGroupSeedBody
          defaultCompanyId={defaultCompanyId}
          isSeeding={isSeeding}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function CustomerGroupSeedBody({ defaultCompanyId, isSeeding, handleClose, onConfirm }) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [companyId, setCompanyId] = useState(() =>
    userCompanyId ? String(userCompanyId) : defaultCompanyId ? String(defaultCompanyId) : ""
  );

  const handleConfirm = async () => {
    const targetCompanyId = canSelectCompany ? companyId : userCompanyId;
    if (canSelectCompany && !targetCompanyId) {
      toast.error("Please select a target company");
      return;
    }
    const ok = await onConfirm?.(targetCompanyId ? Number(targetCompanyId) : undefined);
    if (ok !== false) handleClose();
  };

  return (
    <>
        <div className="px-6 pt-5 pb-4 border-b border-base-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-base-content">Seed Default Customer Groups</h3>
              <p className="text-xs text-base-content/60">
                Initialize Retail, Wholesale, and VIP buyer tiers without overwriting existing ones.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {canSelectCompany && (
            <CompanySelect
              value={companyId}
              onChange={(val) => setCompanyId(val ? String(val) : "")}
              required={true}
              label="Target Company"
              placeholder="-- Select Company --"
            />
          )}

          <div className="space-y-2.5">
            {DEFAULT_GROUP_PREVIEWS.map((g) => (
              <div
                key={g.code}
                className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-base-content">{g.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[10px] font-bold">
                        {g.code}
                      </span>
                    </div>
                    <p className="text-[11px] text-base-content/60 truncate mt-0.5">{g.desc}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-base-content font-mono">
                    {formatCurrency(g.limit, false)}
                  </div>
                  <div className="text-[10px] text-base-content/50">
                    {g.days > 0 ? `${g.days} days credit` : "Cash & carry"}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-base-200 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={handleClose} disabled={isSeeding}>
              Cancel
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={CheckCircle2}
              onClick={handleConfirm}
              loading={isSeeding}
            >
              Seed 3 Default Groups
            </Button>
          </div>
        </div>
    </>
  );
}

