import { useModalAnimation } from "../../../../../common/hooks/useModalAnimation.js";
import { useEmployeeSummary } from "../../hooks/useEmployees.js";
import EmployeeStepWizard from "./EmployeeStepWizard.jsx";

export default function EmployeeWizardModal({
  isOpen = false,
  employeeId = null,
  defaultCompanyId = "",
  onClose,
  onSuccess,
  onViewEmployee,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const isEdit = Boolean(employeeId);
  const { data: summaryResp, isLoading } = useEmployeeSummary(
    employeeId,
    { reveal: "true" },
    { enabled: Boolean(isOpen && isEdit) }
  );
  const summaryEmployee = summaryResp?.data || summaryResp || null;

  if (!isRendered) return null;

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
        className={`w-full max-w-6xl max-h-[90vh] flex items-center justify-center ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {isEdit && isLoading ? (
          <div className="w-full max-w-lg rounded-3xl bg-base-100 border border-base-300 shadow-2xl p-12 flex flex-col items-center justify-center gap-3">
            <span className="loading loading-spinner loading-lg text-primary" />
            <p className="text-xs font-semibold text-base-content/60">
              Loading full employee profile...
            </p>
          </div>
        ) : (
          <EmployeeStepWizard
            key={
              isEdit
                ? `wizard-edit-${summaryEmployee?.id || employeeId}`
                : `wizard-new-${defaultCompanyId || "none"}`
            }
            initialData={isEdit ? summaryEmployee : null}
            defaultCompanyId={defaultCompanyId}
            isModal={true}
            onCancel={handleClose}
            onSuccess={onSuccess}
            onViewEmployee={(emp) => {
              handleClose();
              onViewEmployee?.(emp);
            }}
          />
        )}
      </div>
    </div>
  );
}
