import { useState } from "react";
import { ShieldAlert, CheckCircle2, Ban, PauseCircle, X } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";

const STATUS_CHOICES = [
  {
    id: "active",
    label: "Active (Operational)",
    desc: "Supplier is active for purchases, stock inwards, and payments.",
    icon: CheckCircle2,
    ring: "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300",
  },
  {
    id: "inactive",
    label: "Inactive (Paused)",
    desc: "Hidden from new purchase selectors while preserving ledger & statement history.",
    icon: PauseCircle,
    ring: "border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-300",
  },
  {
    id: "blocked",
    label: "Blocked (On Hold)",
    desc: "Suspended from procurement or settlement due to dispute or compliance hold.",
    icon: Ban,
    ring: "border-rose-500/40 bg-rose-500/5 text-rose-700 dark:text-rose-300",
  },
];

export default function SupplierStatusModal({
  isOpen = false,
  supplier = null,
  isUpdating = false,
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(supplier),
    onClose
  );

  if (!isRendered || !supplier) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-md bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
      >
        <SupplierStatusBody
          key={supplier.id}
          supplier={supplier}
          isUpdating={isUpdating}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function SupplierStatusBody({ supplier, isUpdating, handleClose, onConfirm }) {
  const [selected, setSelected] = useState(() => supplier.status || "active");

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">Change Supplier Status</h3>
            <p className="text-xs text-base-content/60">
              {supplier.display_name || supplier.supplier_name} ({supplier.supplier_code})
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

      <div className="space-y-2">
        {STATUS_CHOICES.map((opt) => {
          const Icon = opt.icon;
          const isActive = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelected(opt.id)}
              className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                isActive ? opt.ring : "border-base-200 hover:border-base-300 bg-base-100"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-base-content">{opt.label}</div>
                <p className="text-[11px] text-base-content/60 mt-0.5">{opt.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" size="sm" onClick={handleClose}>
          Cancel
        </Button>
        <Button
          variant="clip-six"
          size="sm"
          loading={isUpdating}
          onClick={() => onConfirm?.(selected)}
        >
          Apply Status
        </Button>
      </div>
    </div>
  );
}

