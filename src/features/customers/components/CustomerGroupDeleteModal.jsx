import { AlertTriangle, Trash2, X } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";

export default function CustomerGroupDeleteModal({
  isOpen = false,
  group = null,
  isDeleting = false,
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(group),
    onClose
  );

  if (!isRendered || !group) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-md bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-base-content">Delete Customer Group</h3>
                <p className="text-xs text-base-content/60 mt-0.5">
                  This action permanently removes the tier definition.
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

          <div className="p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/20 text-xs text-base-content/80 leading-relaxed">
            Are you sure you want to delete{" "}
            <strong className="font-bold text-base-content">{group.group_name}</strong> (
            <span className="font-mono font-bold">{group.group_code}</span>)?
            {Number(group.customer_count) > 0 && (
              <span className="block mt-1 text-rose-600 font-semibold">
                Note: This group currently has {group.customer_count} linked customer(s). You must
                reassign customers before deletion.
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button variant="outline" size="sm" onClick={handleClose} disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={Trash2}
              onClick={onConfirm}
              loading={isDeleting}
            >
              Delete Group
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

