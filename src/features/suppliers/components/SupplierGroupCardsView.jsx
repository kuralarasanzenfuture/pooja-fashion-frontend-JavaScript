import {
  Users,
  Edit2,
  Trash2,
  Copy,
  Check,
  Building,
  Wallet,
  Clock,
  Factory,
  Building2,
  Truck,
  Sparkles,
  Crown,
  ShoppingBag,
} from "lucide-react";
import { formatCurrency, getSupplierGroupTheme } from "../utils/supplierHelper.js";

const GROUP_ICONS = {
  manufacturer: Factory,
  wholesale: Building2,
  distributor: Truck,
  weaver: Sparkles,
  preferred: Crown,
  retail: ShoppingBag,
};

export default function SupplierGroupCardsView({
  groups = [],
  onEdit,
  onDelete,
  onToggleStatus,
  onCopyText,
  copiedKey,
  statusUpdatingId = null,
}) {
  if (groups.length === 0) {
    return (
      <div className="bg-base-100 rounded-2xl border border-base-200 p-12 text-center text-base-content/50 shadow-xs">
        <Users className="w-10 h-10 text-base-content/30 mx-auto mb-2" />
        <p className="font-bold text-base">No supplier groups found</p>
        <p className="text-xs text-base-content/45 mt-1">
          Try adjusting your search or seed standard supplier tiers.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {groups.map((g, idx) => {
        const isActive = Boolean(g.is_active);
        const theme = getSupplierGroupTheme(g.group_name, g.group_code);
        const TierIcon = GROUP_ICONS[theme.variant] || Users;
        return (
          <div
            key={g.id}
            className="p-5 rounded-3xl border border-base-200 bg-base-100 hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between animate-in fade-in-50"
            style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono text-xs font-bold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md">
                    #{g.id}
                  </span>
                  {g.company_name && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-base-200 text-base-content/70 border border-base-300 truncate max-w-[130px]">
                      <Building className="w-2.5 h-2.5 text-primary shrink-0" />
                      <span className="truncate">{g.company_name}</span>
                    </span>
                  )}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 select-none">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={() => onToggleStatus?.(g)}
                    disabled={statusUpdatingId === g.id}
                    className="toggle toggle-success toggle-xs"
                  />
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      isActive
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
                        : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40"
                    }`}
                  >
                    {isActive ? "Active" : "Inactive"}
                  </span>
                </label>
              </div>

              <div className="flex items-start gap-3 mb-3">
                <div
                  className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                >
                  <TierIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-base-content truncate">{g.group_name}</h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold border ${theme.badge}`}
                    >
                      {g.group_code}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCopyText?.(g.group_code, `sgrp-${g.id}`)}
                      className="p-1 text-base-content/40 hover:text-primary rounded-md hover:bg-base-200 cursor-pointer"
                      aria-label="Copy code"
                    >
                      {copiedKey === `sgrp-${g.id}` ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {g.description && (
                <p className="text-xs text-base-content/65 line-clamp-2 mb-3">{g.description}</p>
              )}

              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-base-200/50 border border-base-300/70 mb-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Credit Limit
                  </span>
                  <span className="font-mono font-bold text-base-content flex items-center gap-1 mt-0.5">
                    <Wallet className="w-3 h-3 text-primary" />
                    {formatCurrency(g.default_credit_limit, false)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Credit Terms
                  </span>
                  <span className="font-bold text-base-content flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3 text-amber-500" />
                    {g.default_credit_days > 0 ? `${g.default_credit_days} Days` : "Cash"}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-base-200 flex items-center justify-between text-xs text-base-content/60">
              <span>
                <strong className="text-base-content">{g.supplier_count ?? 0}</strong> suppliers
              </span>
              <div className="flex items-center gap-1">
                <div className="tooltip tooltip-top" data-tip="Edit Group">
                  <button
                    type="button"
                    onClick={() => onEdit?.(g)}
                    className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                    aria-label="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top tooltip-error" data-tip="Delete Group">
                  <button
                    type="button"
                    onClick={() => onDelete?.(g)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

