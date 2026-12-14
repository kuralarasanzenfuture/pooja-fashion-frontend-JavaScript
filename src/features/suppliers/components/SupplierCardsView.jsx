import {
  Eye,
  Edit2,
  Trash2,
  Copy,
  Check,
  Phone,
  Building,
  Truck,
  FileSpreadsheet,
  Banknote,
} from "lucide-react";
import SupplierThumb from "./SupplierThumb.jsx";
import SupplierGroupBadge from "./SupplierGroupBadge.jsx";
import { formatCurrency } from "../utils/supplierHelper.js";

const STATUS_STYLE = {
  active: { label: "Active", dot: "bg-emerald-500", text: "text-base-content/80" },
  inactive: { label: "Inactive", dot: "bg-amber-500", text: "text-base-content/65" },
  blocked: { label: "Blocked", dot: "bg-rose-500", text: "text-rose-600 dark:text-rose-400" },
};

export default function SupplierCardsView({
  suppliers = [],
  onViewProfile,
  onViewStatement,
  onPaySupplier,
  onEdit,
  onDelete,
  onChangeStatus,
  onCopyText,
  copiedKey,
}) {
  if (suppliers.length === 0) {
    return (
      <div className="bg-base-100 rounded-xl border border-base-300/80 p-12 text-center text-base-content/50">
        <Truck className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
        <p className="font-medium text-sm text-base-content/75">No suppliers found</p>
        <p className="text-xs text-base-content/50 mt-1">
          Try adjusting your search or filter criteria.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {suppliers.map((s) => {
        const st = STATUS_STYLE[s.status] || STATUS_STYLE.active;
        const bal = Number(s.outstanding_balance || 0);
        const displayName = s.display_name || s.supplier_name;

        return (
          <div
            key={s.id}
            className="p-4 rounded-xl border border-base-300/80 bg-base-100 hover:border-base-content/25 transition-colors flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-xs text-base-content/45 tabular-nums">
                    #{s.id}
                  </span>
                  {s.group_name && (
                    <SupplierGroupBadge name={s.group_name} className="max-w-[145px]" />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onChangeStatus?.(s)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:underline ${st.text}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                  {st.label}
                </button>
              </div>

              <div className="flex items-start gap-3 mb-3">
                <SupplierThumb name={displayName} onClick={() => onViewProfile?.(s)} />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onViewProfile?.(s)}
                    className="font-semibold text-sm text-base-content hover:text-primary text-left truncate block w-full cursor-pointer"
                  >
                    {displayName}
                  </button>
                  <div className="flex items-center gap-1.5 mt-0.5 text-xs text-base-content/55">
                    <span className="font-mono tabular-nums">{s.supplier_code}</span>
                    <button
                      type="button"
                      onClick={() => onCopyText?.(s.supplier_code, `sup-${s.id}`)}
                      className="p-0.5 text-base-content/40 hover:text-base-content rounded cursor-pointer"
                      aria-label="Copy code"
                    >
                      {copiedKey === `sup-${s.id}` ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1 text-xs text-base-content/70 mb-3">
                {s.phone && (
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-base-content/40" />
                    <span>{s.phone}</span>
                  </div>
                )}
                {s.company_name && (
                  <div className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-base-content/40" />
                    <span className="truncate">{s.company_name}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 py-2.5 border-y border-base-200/80 mb-3 tabular-nums">
                <div>
                  <span className="text-[11px] text-base-content/50 block">Payable due</span>
                  <span
                    className={`font-semibold text-xs block mt-0.5 ${
                      bal > 0
                        ? "text-rose-600 dark:text-rose-400"
                        : bal < 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-base-content"
                    }`}
                  >
                    {formatCurrency(Math.abs(bal))} {bal > 0 ? "Cr" : bal < 0 ? "Dr" : ""}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-base-content/50 block">Credit terms</span>
                  <span className="font-medium text-xs text-base-content block mt-0.5">
                    {formatCurrency(s.credit_limit, false)} · {s.credit_days}d
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-base-content/55">
              <span className="capitalize">{s.supplier_type}</span>
              <div className="flex items-center gap-0.5">
                <div className="tooltip tooltip-top" data-tip="View profile">
                  <button
                    type="button"
                    onClick={() => onViewProfile?.(s)}
                    className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/55 hover:text-base-content cursor-pointer"
                    aria-label="View profile"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Record payment">
                  <button
                    type="button"
                    onClick={() => onPaySupplier?.(s)}
                    className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-base-content/55 hover:text-emerald-600 cursor-pointer"
                    aria-label="Pay supplier"
                  >
                    <Banknote className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Payable statement">
                  <button
                    type="button"
                    onClick={() => onViewStatement?.(s)}
                    className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/55 hover:text-base-content cursor-pointer"
                    aria-label="View statement"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Edit supplier">
                  <button
                    type="button"
                    onClick={() => onEdit?.(s)}
                    className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/55 hover:text-primary cursor-pointer"
                    aria-label="Edit supplier"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top tooltip-error" data-tip="Delete supplier">
                  <button
                    type="button"
                    onClick={() => onDelete?.(s)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/55 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete supplier"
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
