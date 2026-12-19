import { Check, X } from "lucide-react";
import { EMPLOYEE_WIZARD_STEPS } from "./wizardConstants.js";

export function WizardField({ label, required = false, error = "", hint = "", className = "", children }) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-base-content/75 truncate">
            {label} {required && <span className="text-rose-500 font-black">*</span>}
          </label>
          {hint && <span className="text-[10px] font-medium text-base-content/45 shrink-0">{hint}</span>}
        </div>
      )}
      {children}
      {error && (
        <p className="text-[11px] font-medium text-rose-500 animate-[empShake_0.3s_ease] leading-tight">
          {error}
        </p>
      )}
    </div>
  );
}

export function EmployeeWizardHeader({
  step,
  isEdit,
  employeeCode,
  completedSteps = [],
  onStepClick,
  onClose,
}) {
  const currentStep = EMPLOYEE_WIZARD_STEPS[step - 1] || EMPLOYEE_WIZARD_STEPS[0];
  const progressPct = ((step - 1) / (EMPLOYEE_WIZARD_STEPS.length - 1)) * 100;

  return (
    <div className="px-5 sm:px-7 pt-4 pb-4 border-b border-base-200 bg-base-100 shrink-0">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="min-w-0 flex items-center gap-3 flex-wrap">
          <h2 className="text-base sm:text-lg font-black text-base-content tracking-tight">
            {isEdit ? "Edit Employee Profile" : "New Employee Onboarding"}
          </h2>
          {employeeCode && (
            <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold bg-primary/10 text-primary border border-primary/20">
              {employeeCode}
            </span>
          )}
          <span className="text-xs font-medium text-base-content/55">
            Step {step} of {EMPLOYEE_WIZARD_STEPS.length} &middot; {currentStep.label} (
            {currentStep.subtitle})
          </span>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-base-200 flex items-center justify-center text-base-content/50 hover:text-base-content transition-colors cursor-pointer shrink-0"
            aria-label="Close wizard"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Stepper Progress Bar */}
      <div className="relative">
        <div className="absolute top-4 left-4 right-4 h-[2px] bg-base-300 rounded-full" />
        <div
          className="absolute top-4 left-4 h-[2px] bg-primary rounded-full transition-all duration-500 ease-out"
          style={{
            width: `calc(${progressPct}% * (1 - 32px / 100%))`,
            maxWidth: "calc(100% - 32px)",
          }}
        />

        <div className="relative flex justify-between">
          {EMPLOYEE_WIZARD_STEPS.map((s) => {
            const Icon = s.icon;
            const active = s.id === step;
            const done = s.id < step || (completedSteps.includes(s.id) && !active);
            const clickable = isEdit || s.id < step || completedSteps.includes(s.id);

            return (
              <button
                key={s.id}
                type="button"
                disabled={!clickable && !active}
                onClick={() => clickable && onStepClick?.(s.id)}
                className={`flex flex-col items-center gap-1.5 group ${
                  clickable ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                    done
                      ? "bg-primary border-primary text-primary-content scale-100"
                      : active
                      ? "bg-base-100 border-primary text-primary scale-110 ring-4 ring-primary/15 shadow-xs"
                      : "bg-base-100 border-base-300 text-base-content/35"
                  }`}
                >
                  {done ? <Check size={14} strokeWidth={3} /> : <Icon size={14} />}
                </div>
                <span
                  className={`text-[11px] font-semibold transition-colors hidden sm:block ${
                    active
                      ? "text-primary font-bold"
                      : done
                      ? "text-base-content/75 group-hover:text-primary"
                      : "text-base-content/40"
                  }`}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
