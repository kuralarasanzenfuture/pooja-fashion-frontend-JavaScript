import { useState } from "react";
import { ShieldAlert, CheckCircle2, Ban, PauseCircle, X } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";

const STATUS_CHOICES = [
  {
    id: "active",
    label: "Active (Operational)",
    desc: "Customer can bill normally and utilize assigned credit limits.",
    icon: CheckCircle2,
    ring: "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300",
  },
  {
    id: "inactive",
    label: "Inactive (Dormant)",
    desc: "Hidden from active quick lookups while preserving complete khata history.",
    icon: PauseCircle,
    ring: "border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-300",
  },
  {
    id: "blocked",
    label: "Blocked (Credit Hold)",
    desc: "Suspended from credit billing due to overdue balance or policy hold.",
    icon: Ban,
    ring: "border-rose-500/40 bg-rose-500/5 text-rose-700 dark:text-rose-300",
  },
];

export default function CustomerStatusModal({
  isOpen = false,
  customer = null,
  isUpdating = false,
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(customer),
    onClose
  );

  if (!isRendered || !customer) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-md bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
      >
        <CustomerStatusBody
          key={customer.id}
          customer={customer}
          isUpdating={isUpdating}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function CustomerStatusBody({ customer, isUpdating, handleClose, onConfirm }) {
  const [selected, setSelected] = useState(() => customer.status || "active");

  return (
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-base-content">Change Account Status</h3>
                <p className="text-xs text-base-content/60">
                  {customer.display_name} ({customer.customer_code})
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

          <div className="space-y-2.5">
            {STATUS_CHOICES.map((st) => {
              const Icon = st.icon;
              const isSelected = selected === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelected(st.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                    isSelected
                      ? `${st.ring} ring-2 ring-primary/25 shadow-xs`
                      : "border-base-300 bg-base-100 hover:bg-base-200/40"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold">{st.label}</p>
                    <p className="text-[11px] opacity-75 mt-0.5">{st.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={handleClose} disabled={isUpdating}>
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

