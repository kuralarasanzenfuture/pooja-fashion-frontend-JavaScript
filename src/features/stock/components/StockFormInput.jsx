import { Minus, Plus } from "lucide-react";

const TONE_RING = {
  primary:
    "border-slate-200/90 dark:border-base-300 hover:border-primary/50 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20",
  emerald:
    "border-emerald-300/80 dark:border-emerald-700/50 hover:border-emerald-500/60 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/20",
  rose:
    "border-rose-300/80 dark:border-rose-700/50 hover:border-rose-500/60 focus-within:border-rose-600 focus-within:ring-2 focus-within:ring-rose-500/20",
  amber:
    "border-amber-300/80 dark:border-amber-700/50 hover:border-amber-500/60 focus-within:border-amber-600 focus-within:ring-2 focus-within:ring-amber-500/20",
};

const TONE_TEXT = {
  primary: "text-base-content",
  emerald: "text-emerald-700 dark:text-emerald-300",
  rose: "text-rose-700 dark:text-rose-300",
  amber: "text-amber-700 dark:text-amber-300",
};

export function StockNumberInput({
  label = "",
  required = false,
  value = "",
  onChange,
  min = 0,
  max,
  step = "any",
  stepperStep = 1,
  stepper = false,
  prefix = "",
  suffix = "",
  hint = "",
  placeholder = "0",
  tone = "primary",
  size = "md",
  disabled = false,
  className = "",
  inputClassName = "",
}) {
  const heightClass = size === "xs" ? "h-8" : size === "sm" ? "h-9" : "h-10";
  const stepBtnWidth = size === "xs" ? "w-7" : size === "sm" ? "w-8" : "w-9";
  const ringClass = TONE_RING[tone] || TONE_RING.primary;
  const textClass = TONE_TEXT[tone] || TONE_TEXT.primary;

  const adjustValue = (delta) => {
    if (disabled) return;
    const current = Number(value || 0);
    const base = Number.isNaN(current) ? 0 : current;
    let next = Math.round((base + delta) * 1000) / 1000;
    if (min !== undefined && min !== null && next < Number(min)) {
      next = Number(min);
    }
    if (max !== undefined && max !== null && next > Number(max)) {
      next = Number(max);
    }
    onChange?.(String(next));
  };

  return (
    <div className={`space-y-1.5 min-w-0 ${className}`}>
      {(label || hint) && (
        <div className="flex items-center justify-between gap-2 min-w-0">
          {label ? (
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4">
              {label} {required && <span className="text-rose-500 font-black">*</span>}
            </label>
          ) : (
            <span />
          )}
          {hint && (
            <span className="text-[11px] font-bold text-primary/85 tabular-nums whitespace-nowrap shrink-0 leading-4">
              {hint}
            </span>
          )}
        </div>
      )}

      <div
        className={`flex items-center ${heightClass} w-full min-w-0 rounded-xl bg-base-100 dark:bg-base-200/50 border transition-all overflow-hidden shadow-2xs ${ringClass} ${
          disabled ? "opacity-55 pointer-events-none" : ""
        }`}
      >
        {stepper && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => adjustValue(-Number(stepperStep || 1))}
            disabled={disabled || (min !== undefined && Number(value || 0) <= Number(min))}
            className={`${stepBtnWidth} h-full border-r border-slate-200/80 dark:border-base-300 bg-base-200/45 hover:bg-primary/10 hover:text-primary active:bg-primary/20 text-base-content/70 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shrink-0`}
            title="Decrease"
          >
            <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        )}

        {prefix && !stepper && (
          <span className="h-full px-3 bg-base-200/65 dark:bg-base-300/40 border-r border-slate-200/80 dark:border-base-300 flex items-center justify-center text-xs font-extrabold text-base-content/70 select-none shrink-0">
            {prefix}
          </span>
        )}

        <input
          type="number"
          min={min}
          max={max}
          step={step}
          required={required}
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          className={`flex-1 min-w-0 h-full bg-transparent px-3 text-sm font-extrabold tabular-nums outline-none placeholder:text-base-content/35 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
            stepper ? "text-center" : "text-left"
          } ${textClass} ${inputClassName}`}
        />

        {suffix && (
          <span
            className={`px-2 py-0.5 rounded-md bg-base-200/75 dark:bg-base-300/60 text-[10px] font-mono font-bold uppercase tracking-wide text-base-content/65 select-none shrink-0 ${
              stepper ? "mr-1.5" : "mr-2"
            }`}
          >
            {suffix}
          </span>
        )}

        {stepper && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => adjustValue(Number(stepperStep || 1))}
            disabled={disabled || (max !== undefined && Number(value || 0) >= Number(max))}
            className={`${stepBtnWidth} h-full border-l border-slate-200/80 dark:border-base-300 bg-base-200/45 hover:bg-primary/10 hover:text-primary active:bg-primary/20 text-base-content/70 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shrink-0`}
            title="Increase"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        )}
      </div>
    </div>
  );
}

export function StockTextInput({
  label = "",
  required = false,
  value = "",
  onChange,
  icon: IconComp = null,
  placeholder = "",
  type = "text",
  size = "md",
  disabled = false,
  className = "",
}) {
  const heightClass = size === "xs" ? "h-8" : size === "sm" ? "h-9" : "h-10";

  return (
    <div className={`space-y-1.5 min-w-0 ${className}`}>
      {label && (
        <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/65 block truncate leading-4">
          {label} {required && <span className="text-rose-500 font-black">*</span>}
        </label>
      )}
      <div
        className={`flex items-center ${heightClass} w-full min-w-0 rounded-xl bg-base-100 dark:bg-base-200/50 border border-slate-200/90 dark:border-base-300 hover:border-primary/50 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all overflow-hidden shadow-2xs ${
          disabled ? "opacity-55 pointer-events-none" : ""
        }`}
      >
        {IconComp && (
          <span className="pl-3 pr-1 text-base-content/45 flex items-center shrink-0">
            <IconComp className="w-4 h-4" />
          </span>
        )}
        <input
          type={type}
          required={required}
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          className="flex-1 min-w-0 h-full bg-transparent px-3 text-xs sm:text-sm font-semibold text-base-content outline-none placeholder:text-base-content/35"
        />
      </div>
    </div>
  );
}
