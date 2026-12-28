import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "./toast/index.js";

/**
 * CopyCodeBadge
 * Interactive monospace code chip with 1-click clipboard copy,
 * inline check feedback, and optional toast notification.
 */
export default function CopyCodeBadge({
  code,
  label = null,
  copyValue = null,
  badgeClass = "bg-base-200/80 text-base-content/75 border-base-300 hover:border-primary/40 hover:text-primary",
  size = "sm", // "xs" | "sm"
  showToast = true,
  className = "",
}) {
  const [copied, setCopied] = useState(false);

  const textToCopy = String(copyValue || code || "");
  if (!code) return null;

  const handleCopy = (e) => {
    e.stopPropagation();
    if (!textToCopy) return;
    navigator.clipboard?.writeText(textToCopy);
    setCopied(true);
    if (showToast) {
      toast.success(`Copied ${textToCopy}`);
    }
    setTimeout(() => setCopied(false), 1400);
  };

  const sizeClasses =
    size === "xs"
      ? "px-2 py-0.5 text-[0.8125rem] gap-1"
      : "px-2.5 py-0.5 text-sm gap-1.5";

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Copied!" : `Click to copy ${textToCopy}`}
      className={`group inline-flex items-center font-mono font-semibold rounded-md border transition-all duration-150 cursor-pointer active:scale-[0.97] select-none ${sizeClasses} ${
        copied
          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
          : badgeClass
      } ${className}`}
    >
      <span>{label || code}</span>
      {copied ? (
        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
      ) : (
        <Copy className="w-3 h-3 opacity-45 group-hover:opacity-90 transition-opacity shrink-0" />
      )}
    </button>
  );
}
