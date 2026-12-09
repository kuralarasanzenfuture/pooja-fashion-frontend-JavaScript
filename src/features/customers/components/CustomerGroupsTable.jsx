import {
  Users,
  Edit2,
  Trash2,
  Copy,
  Check,
  Building,
  Clock,
  Wallet,
  Crown,
  Building2,
  ShoppingBag,
  Sparkles,
  Gem,
} from "lucide-react";
import { formatCurrency, getCustomerGroupTheme } from "../utils/customerHelper.js";

const GROUP_AVATAR_ICONS = {
  vip: Crown,
  wholesale: Building2,
  retail: ShoppingBag,
  bridal: Sparkles,
  corporate: Gem,
};

export default function CustomerGroupsTable({
  groups = [],
  onEdit,
  onDelete,
  onToggleStatus,
  onCopyText,
  copiedKey,
  statusUpdatingId = null,
}) {
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-16">ID</th>
              <th className="py-3.5 px-4">Group Details</th>
              <th className="py-3.5 px-4">Group Code</th>
              <th className="py-3.5 px-4">Default Credit</th>
              <th className="py-3.5 px-4 text-center">Customers</th>
              <th className="py-3.5 px-4 hidden lg:table-cell">Company</th>
              <th className="py-3.5 px-4 w-32">Status</th>
              <th className="py-3.5 px-4 text-right w-24">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {groups.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-base-content/50">
                  <div className="flex flex-col items-center gap-2">
                    <Users className="w-8 h-8 text-base-content/30" />
                    <p className="font-semibold text-sm">No customer groups found</p>
                    <p className="text-xs text-base-content/45">
                      Create a customer group or use Seed Defaults to add Retail, Wholesale, and VIP tiers.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              groups.map((g, idx) => {
                const isActive = Boolean(g.is_active);
                const theme = getCustomerGroupTheme(g.group_name, g.group_code);
                const TierIcon = GROUP_AVATAR_ICONS[theme.variant] || Users;
                return (
                  <tr
                    key={g.id}
                    className="hover:bg-base-200/50 transition-colors animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md">
                        #{g.id}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                        >
                          <TierIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-base-content truncate">{g.group_name}</div>
                          <p className="text-[11px] text-base-content/55 truncate max-w-[240px]">
                            {g.description || "Customer segmentation group"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold border ${theme.badge}`}
                        >
                          {g.group_code}
                        </span>
                        <div
                          className="tooltip tooltip-top"
                          data-tip={copiedKey === `grp-${g.id}` ? "Copied!" : "Copy group code"}
                        >
                          <button
                            type="button"
                            onClick={() => onCopyText?.(g.group_code, `grp-${g.id}`)}
                            className="p-1 text-base-content/40 hover:text-primary rounded-md hover:bg-base-200 cursor-pointer"
                            aria-label="Copy group code"
                          >
                            {copiedKey === `grp-${g.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-base-200 border border-base-300 font-mono text-xs font-bold text-base-content">
                          <Wallet className="w-3 h-3 text-primary" />
                          {formatCurrency(g.default_credit_limit, false)}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          <Clock className="w-3 h-3" />
                          {g.default_credit_days > 0 ? `${g.default_credit_days}d` : "Cash"}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-base-200 text-base-content/80 border border-base-300">
                        {g.customer_count ?? 0}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 hidden lg:table-cell">
                      {g.company_name ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-base-content/80 font-medium">
                          <Building className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
                          <span className="truncate max-w-[140px]">{g.company_name}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                        <input
                          type="checkbox"
                          checked={isActive}
                          onChange={() => onToggleStatus?.(g)}
                          disabled={statusUpdatingId === g.id}
                          className="toggle toggle-success toggle-sm"
                          aria-label={`Toggle status for ${g.group_name}`}
                        />
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
                              : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40"
                          }`}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </label>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="Edit Group">
                          <button
                            type="button"
                            onClick={() => onEdit?.(g)}
                            className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            aria-label="Edit Group"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Group">
                          <button
                            type="button"
                            onClick={() => onDelete?.(g)}
                            className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                            aria-label="Delete Group"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

