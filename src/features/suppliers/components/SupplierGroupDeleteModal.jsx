import { AlertTriangle, Trash2 } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";

export default function SupplierGroupDeleteModal({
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
        className={`w-full max-w-md bg-base-100 rounded-3xl border border-base-300 shadow-2xl p-6 space-y-4 ${cardClasses}`}
      >
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">Delete Supplier Group?</h3>
            <p className="text-xs text-base-content/65 mt-1 leading-relaxed">
              Delete <strong className="text-base-content">{group.group_name}</strong> (
              {group.group_code})? Groups with assigned suppliers cannot be removed.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            loading={isDeleting}
            onClick={() => onConfirm?.()}
          >
            Delete Group
          </Button>
        </div>
      </div>
    </div>
  );
}

