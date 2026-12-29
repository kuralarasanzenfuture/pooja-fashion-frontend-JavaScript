import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  evaluatePasswordStrength,
  generateStrongPassword,
} from "../utils/passwordStrength.js";

/**
 * Unified Password + Confirm Password input group with 5-tier strength bar,
 * interactive rule checklist, strong password generator, copy action, and live match pill.
 */
export default function PasswordFieldsGroup({
  password = "",
  confirmPassword = "",
  onChangePassword,
  onChangeConfirmPassword,
  onBlurPassword,
  onBlurConfirmPassword,
  passwordError = "",
  confirmError = "",
  disabled = false,
  passwordLabel = "Password",
  confirmLabel = "Confirm Password",
}) {
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [copied, setCopied] = useState(false);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);
  const hasConfirm = Boolean(confirmPassword);
  const passwordsMatch = Boolean(password && confirmPassword && password === confirmPassword);
  const passwordsMismatch = Boolean(hasConfirm && password !== confirmPassword);

  const handleGenerate = () => {
    if (disabled) return;
    const generated = generateStrongPassword(12);
    onChangePassword?.(generated);
    onChangeConfirmPassword?.(generated);
    setShowPwd(true);
    setShowConfirm(true);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Primary Password Input */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-base-content/70">
            {passwordLabel} <span className="text-rose-500">*</span>
          </label>

          <div className="flex items-center gap-1.5">
            {password && (
              <div className="tooltip tooltip-top" data-tip={copied ? "Copied!" : "Copy password"}>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={disabled}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 text-[10.5px] font-semibold text-base-content/70 transition-colors cursor-pointer"
                  aria-label="Copy password to clipboard"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span className="text-emerald-600">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            )}
            <div
              className="tooltip tooltip-top tooltip-primary"
              data-tip="Auto-generate strong password"
            >
              <button
                type="button"
                onClick={handleGenerate}
                disabled={disabled}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-primary/10 hover:bg-primary/15 border border-primary/20 text-[10.5px] font-bold text-primary transition-colors cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Generate Strong</span>
              </button>
            </div>
          </div>
        </div>

        <div className="relative">
          <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
          <input
            type={showPwd ? "text" : "password"}
            value={password}
            onChange={(e) => onChangePassword?.(e.target.value)}
            onBlur={onBlurPassword}
            placeholder="Min. 8 chars, uppercase, lowercase & number/symbol"
            disabled={disabled}
            autoComplete="new-password"
            className={`w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border bg-base-100 text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 transition-all ${
              passwordError
                ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                : strength.meetsPolicy
                ? "border-emerald-500/60 focus:border-emerald-500 focus:ring-emerald-500/15"
                : "border-base-300 focus:border-primary focus:ring-primary/20"
            }`}
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
            <div className="tooltip tooltip-left" data-tip={showPwd ? "Hide password" : "Show password"}>
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="text-base-content/45 hover:text-base-content transition-colors cursor-pointer flex items-center"
                aria-label={showPwd ? "Hide password" : "Show password"}
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {passwordError && (
          <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {passwordError}
          </p>
        )}

        {/* Enhanced 5-Segment Password Strength Meter & Live Rule Checklist */}
        <div className="rounded-2xl border border-base-300/80 bg-base-200/35 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-base-content/65">Password Strength</span>
            <div className="flex items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-extrabold ${strength.badgeClass}`}
              >
                {password ? strength.label : "Not set"}
              </span>
              <span className={`font-black tabular-nums ${strength.textColor}`}>
                {strength.score}/{strength.maxScore}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: 5 }, (_, idx) => {
              const filled = idx < strength.score;
              return (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    filled ? strength.barColor : "bg-base-300/75"
                  }`}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {strength.rules.map((r) => (
              <span
                key={r.key}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                  r.met
                    ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                    : "bg-base-100 text-base-content/50 border-base-300/80"
                }`}
              >
                <CheckCircle2
                  className={`w-3 h-3 shrink-0 ${
                    r.met ? "text-emerald-500" : "text-base-content/30"
                  }`}
                />
                <span>{r.label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Confirm Password Input */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-base-content/70">
            {confirmLabel} <span className="text-rose-500">*</span>
          </label>

          {passwordsMatch ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Passwords match
            </span>
          ) : passwordsMismatch ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500">
              <AlertCircle className="w-3.5 h-3.5" />
              Does not match
            </span>
          ) : null}
        </div>

        <div className="relative">
          <ShieldCheck className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
          <input
            type={showConfirm ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => onChangeConfirmPassword?.(e.target.value)}
            onBlur={onBlurConfirmPassword}
            placeholder="Retype password to verify"
            disabled={disabled}
            autoComplete="new-password"
            className={`w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border bg-base-100 text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 transition-all ${
              confirmError || passwordsMismatch
                ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                : passwordsMatch
                ? "border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20"
                : "border-base-300 focus:border-primary focus:ring-primary/20"
            }`}
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
            <div
              className="tooltip tooltip-left"
              data-tip={showConfirm ? "Hide password" : "Show password"}
            >
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="text-base-content/45 hover:text-base-content transition-colors cursor-pointer flex items-center"
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {confirmError && (
          <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {confirmError}
          </p>
        )}
      </div>
    </div>
  );
}
