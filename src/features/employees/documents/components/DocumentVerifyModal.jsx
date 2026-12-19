import { useState } from "react";
import { X, ShieldCheck, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { DOCUMENT_VERIFICATION_META } from "../../shared/utils/employeeHelper.js";

export default function DocumentVerifyModal({
  isOpen = false,
  documentItem = null,
  saving = false,
  onClose,
  onSubmit,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(documentItem),
    onClose
  );

  if (!isRendered || !documentItem) return null;

  return (
    <div
      className={backdropClasses}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-md bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <VerifyBody
          key={`verify-doc-${documentItem.id}-${documentItem.verification_status}`}
          documentItem={documentItem}
          saving={saving}
          handleClose={handleClose}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

function VerifyBody({ documentItem, saving, handleClose, onSubmit }) {
  const [status, setStatus] = useState(
    documentItem.verification_status === "pending"
      ? "verified"
      : documentItem.verification_status || "verified"
  );
  const [remarks, setRemarks] = useState(documentItem.remarks || "");

  const choices = [
    { id: "verified", label: "Verify & Approve", icon: CheckCircle2 },
    { id: "rejected", label: "Reject Document", icon: XCircle },
    { id: "pending", label: "Reset to Pending", icon: Clock },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSubmit?.({
      id: documentItem.id,
      data: {
        verification_status: status,
        remarks: remarks.trim() || null,
      },
    });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-black text-base-content truncate">
              Document Verification
            </h3>
            <p className="text-xs text-base-content/55 truncate">
              {documentItem.document_type_label || documentItem.document_type} &middot;{" "}
              {documentItem.file_name}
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

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="space-y-2">
          <label className="text-xs font-bold text-base-content/75 block">
            Verification Decision
          </label>
          <div className="grid grid-cols-1 gap-2">
            {choices.map((c) => {
              const Icon = c.icon;
              const selected = status === c.id;
              const meta = DOCUMENT_VERIFICATION_META[c.id];
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setStatus(c.id)}
                  className={`flex items-center justify-between p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                    selected
                      ? "border-primary bg-primary/8 text-base-content ring-2 ring-primary/15"
                      : "border-base-300 bg-base-200/35 text-base-content/75 hover:border-base-content/25"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="w-4 h-4 text-primary" />
                    <span>{c.label}</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] border ${meta.badge}`}>
                    {meta.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">
            Reviewer Remarks
          </label>
          <textarea
            rows={3}
            maxLength={2000}
            placeholder="Optional approval note or reason for rejection..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={ShieldCheck} loading={saving}>
            Update Verification
          </Button>
        </div>
      </form>
    </>
  );
}
