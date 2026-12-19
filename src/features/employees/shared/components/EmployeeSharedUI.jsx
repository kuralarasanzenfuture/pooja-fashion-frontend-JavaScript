import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  Search,
  X,
  Copy,
  Check,
  AlertTriangle,
  Trash2,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { toast } from "../../../../common/components/toast/index.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { canUserSelectCompany, extractList } from "../utils/employeeHelper.js";

/**
 * Responsive search bar with `/` quick focus shortcut and Escape-to-clear.
 */
export function EmployeeSearchBar({
  value = "",
  onChange,
  placeholder = "Search...",
  className = "w-full lg:max-w-lg",
}) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    const onGlobalKeyDown = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = String(e.target?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) {
        return;
      }
      if (inputRef.current && inputRef.current.offsetParent !== null) {
        e.preventDefault();
        inputRef.current.focus();
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, []);

  const handleClear = () => {
    onChange?.("");
    inputRef.current?.focus();
  };

  return (
    <div className={`relative min-w-[240px] ${className}`}>
      <div className="relative flex items-center group">
        <Search
          className={`w-4 h-4 absolute left-3.5 pointer-events-none transition-colors ${
            focused || value
              ? "text-primary"
              : "text-base-content/40 group-hover:text-base-content/60"
          }`}
        />

        <input
          ref={inputRef}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              if (value) {
                e.preventDefault();
                handleClear();
              } else {
                inputRef.current?.blur();
              }
            }
          }}
          className="w-full h-10 pl-10 pr-10 text-xs sm:text-sm rounded-xl border border-base-300 bg-base-200/45 hover:bg-base-200/75 hover:border-base-content/20 text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary focus:bg-base-100 focus:ring-2 focus:ring-primary/15 transition-all font-medium shadow-2xs"
        />

        {value ? (
          <button
            type="button"
            onClick={handleClear}
            title="Clear search (Esc)"
            aria-label="Clear search"
            className="absolute right-2.5 w-6 h-6 rounded-lg flex items-center justify-center text-base-content/45 hover:text-base-content hover:bg-base-300/60 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : !focused ? (
          <kbd
            aria-hidden="true"
            className="hidden sm:inline-flex items-center justify-center absolute right-3 px-1.5 py-0.5 text-[10px] font-bold font-mono text-base-content/40 bg-base-100 border border-base-300 rounded-md pointer-events-none select-none"
          >
            /
          </kbd>
        ) : null}
      </div>
    </div>
  );
}

/**
 * KPI stat card matching the application's rounded-3xl card aesthetic.
 */
export function EmployeeStatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  iconClassName = "bg-indigo-500/10 border-indigo-500/20 text-indigo-600",
  valueClassName = "text-base-content",
  onClick,
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs text-left w-full ${
        onClick ? "hover:border-primary/40 hover:shadow-sm transition-all cursor-pointer" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
          {label}
        </span>
        {Icon && (
          <div
            className={`w-9 h-9 rounded-2xl border flex items-center justify-center shrink-0 ${iconClassName}`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className={`mt-3 text-2xl sm:text-3xl font-black tabular-nums ${valueClassName}`}>
        {value}
      </div>
      {sublabel && <span className="text-[11px] text-base-content/50 mt-1 block">{sublabel}</span>}
    </Tag>
  );
}

/**
 * Code pill with tooltip copy button.
 */
export function EmployeeCodeCopyBadge({
  code,
  badgeClass,
  copyKey,
  copiedKey,
  onCopyText,
  tooltipLabel = "Copy code",
}) {
  const isCopied = copiedKey === copyKey;
  return (
    <div className="flex items-center gap-1.5">
      <span className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold border ${badgeClass}`}>
        {code}
      </span>
      <div className="tooltip tooltip-top" data-tip={isCopied ? "Copied!" : tooltipLabel}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCopyText?.(code, copyKey);
          }}
          className="p-1 text-base-content/40 hover:text-primary rounded-md hover:bg-base-200 cursor-pointer"
          aria-label={tooltipLabel}
        >
          {isCopied ? (
            <Check className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}

/**
 * Interactive Active / Inactive status toggle + pill badge.
 */
export function EmployeeStatusToggle({
  isActive,
  disabled = false,
  onToggle,
  ariaLabel,
  compact = false,
}) {
  return (
    <label
      className="inline-flex cursor-pointer items-center gap-2 select-none"
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="checkbox"
        checked={Boolean(isActive)}
        onChange={() => onToggle?.()}
        disabled={disabled}
        className={`toggle toggle-success ${compact ? "toggle-xs" : "toggle-sm"}`}
        aria-label={ariaLabel}
      />
      <span
        className={`px-2 py-0.5 rounded-full font-semibold border ${
          compact ? "text-[10px] font-bold" : "text-xs"
        } ${
          isActive
            ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
            : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40"
        }`}
      >
        {isActive ? "Active" : "Inactive"}
      </span>
    </label>
  );
}

/**
 * Reusable empty state block.
 */
export function EmployeeEmptyState({ icon: Icon, title, description, onSeedDefaults, onCreate, createLabel }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-base-content/55">
      {Icon && <Icon className="w-9 h-9 text-base-content/30 mb-2" />}
      <p className="font-bold text-sm text-base-content/80">{title}</p>
      <p className="text-xs text-base-content/50 mt-1 max-w-md">{description}</p>
      {(onSeedDefaults || onCreate) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onSeedDefaults && (
            <Button variant="outline" size="sm" icon={Sparkles} onClick={onSeedDefaults}>
              Seed Defaults
            </Button>
          )}
          {onCreate && (
            <Button variant="clip-six" size="sm" onClick={onCreate}>
              {createLabel || "Create New"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Reusable Delete Confirmation Modal for Departments & Designations.
 */
export function EmployeeDeleteModal({
  isOpen = false,
  entityLabel = "Item",
  itemName = "",
  itemCode = "",
  warningMessage = "",
  isDeleting = false,
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(itemName || itemCode),
    onClose
  );

  if (!isRendered || (!itemName && !itemCode)) return null;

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
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-base-content">Delete {entityLabel}</h3>
                <p className="text-xs text-base-content/60 mt-0.5">
                  This permanently removes the {entityLabel.toLowerCase()} record if unreferenced.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/20 text-xs text-base-content/80 leading-relaxed">
            Are you sure you want to delete{" "}
            <strong className="font-bold text-base-content">{itemName}</strong>
            {itemCode ? (
              <>
                {" "}
                (<span className="font-mono font-bold">{itemCode}</span>)
              </>
            ) : null}
            ?
            {warningMessage && (
              <span className="block mt-1.5 text-rose-600 dark:text-rose-400 font-semibold">
                {warningMessage}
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
              Delete {entityLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Reusable Seed Defaults Modal previewing default Departments or Designations in a clean table view.
 */
export function EmployeeSeedModal({
  isOpen = false,
  title,
  subtitle,
  confirmLabel,
  items = [],
  columns = [],
  defaultCompanyId = "",
  isSeeding = false,
  onClose,
  onConfirm,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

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
        className={`w-full max-w-2xl max-h-[90dvh] bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden flex flex-col ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <EmployeeSeedBody
          key={isOpen ? `seed-${defaultCompanyId || "none"}` : "closed"}
          title={title}
          subtitle={subtitle}
          confirmLabel={confirmLabel}
          items={items}
          columns={columns}
          defaultCompanyId={defaultCompanyId}
          isSeeding={isSeeding}
          handleClose={handleClose}
          onConfirm={onConfirm}
        />
      </div>
    </div>
  );
}

function EmployeeSeedBody({
  title,
  subtitle,
  confirmLabel,
  items,
  columns,
  defaultCompanyId,
  isSeeding,
  handleClose,
  onConfirm,
}) {
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companies = extractList(companiesResp, ["companies"]);
  const singleCompanyId = companies.length === 1 ? String(companies[0].id) : "";

  const [manualCompanyId, setManualCompanyId] = useState(() =>
    defaultCompanyId ? String(defaultCompanyId) : userCompanyId ? String(userCompanyId) : ""
  );
  const companyId = manualCompanyId || singleCompanyId;

  const handleConfirm = async () => {
    const targetCompanyId = canSelectCompany ? companyId : userCompanyId;
    if (canSelectCompany && !targetCompanyId) {
      toast.error("Please select a target company");
      return;
    }
    const ok = await onConfirm?.(targetCompanyId ? Number(targetCompanyId) : undefined);
    if (ok !== false) handleClose();
  };

  return (
    <>
      {/* Pinned Header */}
      <div className="px-6 pt-5 pb-4 border-b border-base-200 flex items-center justify-between gap-3 shrink-0 bg-base-100">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-black text-base-content truncate">{title}</h3>
            <p className="text-xs text-base-content/60">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 cursor-pointer shrink-0"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Company Selector (Pinned above scroll area so dropdown never clips) */}
      {canSelectCompany && (
        <div className="px-6 pt-4 pb-1 shrink-0 relative z-20">
          <CompanySelect
            value={companyId}
            onChange={(val) => setManualCompanyId(val ? String(val) : "")}
            required={true}
            label="Target Company"
            placeholder="-- Select Company --"
          />
        </div>
      )}

      {/* Scrollable Table Preview */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 scrollbar-thin">
        <div className="rounded-2xl border border-base-300/90 overflow-hidden bg-base-100 shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-base-200 bg-base-200/65 text-[11px] font-bold uppercase tracking-wider text-base-content/65 select-none">
                  {columns.map((col) => (
                    <th key={col.key} className={`py-2.5 px-3.5 whitespace-nowrap ${col.thClassName || ""}`}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200/80 text-xs">
                {items.map((item, idx) => (
                  <tr
                    key={item.code}
                    className="hover:bg-base-200/40 transition-colors"
                  >
                    {columns.map((col) => (
                      <td key={col.key} className={`py-2.5 px-3.5 align-middle ${col.tdClassName || ""}`}>
                        {col.render(item, idx)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pinned Footer */}
      <div className="px-6 py-4 border-t border-base-200 bg-base-200/35 flex items-center justify-between gap-3 shrink-0">
        <span className="text-[11px] font-medium text-base-content/55 hidden sm:inline">
          {items.length} standard records ready to initialize
        </span>
        <div className="flex items-center gap-2.5 ml-auto">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={isSeeding}>
            Cancel
          </Button>
          <Button
            variant="clip-six"
            size="sm"
            icon={CheckCircle2}
            onClick={handleConfirm}
            loading={isSeeding}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </>
  );
}
