import { X, AlertTriangle, CheckCircle2, Send, PackageCheck, FileCheck2 } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";

const TONE_MAP = {
  danger: {
    iconBg: "bg-rose-500/10 text-rose-500 border-rose-500/20",
    Icon: AlertTriangle,
    variant: "destructive",
  },
  warning: {
    iconBg: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    Icon: AlertTriangle,
    variant: "primary",
  },
  success: {
    iconBg: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    Icon: CheckCircle2,
    variant: "clip-six",
  },
  send: {
    iconBg: "bg-sky-500/10 text-sky-600 border-sky-500/20",
    Icon: Send,
    variant: "clip-six",
  },
  stock: {
    iconBg: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
    Icon: PackageCheck,
    variant: "clip-six",
  },
  post: {
    iconBg: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    Icon: FileCheck2,
    variant: "clip-six",
  },
};

export default function PurchaseConfirmActionModal({
  isOpen = false,
  title = "Confirm Action",
  description = "Are you sure you want to proceed?",
  highlightCode = "",
  confirmLabel = "Confirm",
  tone = "warning",
  loading = false,
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  const meta = TONE_MAP[tone] || TONE_MAP.warning;
  const IconComp = meta.Icon;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-md bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
      >
        <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl border ${meta.iconBg}`}>
              <IconComp className="w-4 h-4" />
            </div>
            <h3 className="text-base font-black text-base-content">{title}</h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="btn btn-ghost btn-sm btn-circle text-base-content/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          {highlightCode && (
            <div className="inline-flex items-center px-3 py-1 rounded-xl bg-base-200 border border-base-300 font-mono text-xs font-bold text-primary">
              {highlightCode}
            </div>
          )}
          <p className="text-sm text-base-content/75 leading-relaxed">{description}</p>
        </div>

        <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={meta.variant}
            size="sm"
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
