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
import {
  SUPPLIER_STATUS_META,
  SUPPLIER_CODE_BADGE_CLASS,
  formatCurrency,
} from "../utils/supplierHelper.js";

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
      <div className="bg-base-100 rounded-2xl border border-base-200 p-12 text-center text-base-content/50 shadow-xs">
        <Truck className="w-10 h-10 text-base-content/30 mx-auto mb-2" />
        <p className="font-bold text-base">No suppliers found</p>
        <p className="text-xs text-base-content/45 mt-1">
          Try adjusting your search or filter criteria.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {suppliers.map((s, idx) => {
        const st = SUPPLIER_STATUS_META[s.status] || SUPPLIER_STATUS_META.active;
        const bal = Number(s.outstanding_balance || 0);
        return (
          <div
            key={s.id}
            className="p-5 rounded-3xl border border-base-200 bg-base-100 hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between animate-in fade-in-50"
            style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono text-xs font-bold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md">
                    #{s.id}
                  </span>
                  {s.group_name && (
                    <SupplierGroupBadge
                      name={s.group_name}
                      code={s.group_code}
                      className="max-w-[145px]"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onChangeStatus?.(s)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${st.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                  {st.label}
                </button>
              </div>

              <div className="flex items-start gap-3 mb-3">
                <SupplierThumb
                  name={s.display_name || s.supplier_name}
                  supplierType={s.supplier_type}
                  onClick={() => onViewProfile?.(s)}
                />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onViewProfile?.(s)}
                    className="font-bold text-sm sm:text-base text-base-content hover:text-primary text-left truncate block w-full cursor-pointer"
                  >
                    {s.display_name || s.supplier_name}
                  </button>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold ${SUPPLIER_CODE_BADGE_CLASS}`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-primary/70 shrink-0" />
                      <span>{s.supplier_code}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onCopyText?.(s.supplier_code, `sup-${s.id}`)}
                      className="p-1 text-base-content/40 hover:text-primary rounded cursor-pointer"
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

              <div className="space-y-1.5 text-xs text-base-content/70 mb-3">
                {s.phone && (
                  <div className="flex items-center gap-1.5">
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

              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-base-200/50 border border-base-300/70 mb-3">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Net Payable
                  </span>
                  <span
                    className={`font-mono font-black text-xs block mt-0.5 ${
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
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Credit Terms
                  </span>
                  <span className="font-mono font-bold text-xs text-base-content block mt-0.5">
                    {formatCurrency(s.credit_limit, false)} ({s.credit_days}d)
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-base-200 flex items-center justify-between text-xs text-base-content/55">
              <span className="capitalize font-medium">{s.supplier_type}</span>
              <div className="flex items-center gap-1">
                <div className="tooltip tooltip-top" data-tip="View 360° Profile">
                  <button
                    type="button"
                    onClick={() => onViewProfile?.(s)}
                    className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
                    aria-label="View profile"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Pay Supplier">
                  <button
                    type="button"
                    onClick={() => onPaySupplier?.(s)}
                    className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-base-content/60 hover:text-emerald-600 cursor-pointer"
                    aria-label="Pay supplier"
                  >
                    <Banknote className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Payable Statement">
                  <button
                    type="button"
                    onClick={() => onViewStatement?.(s)}
                    className="p-1.5 rounded-lg hover:bg-indigo-500/10 text-base-content/60 hover:text-indigo-600 cursor-pointer"
                    aria-label="View statement"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Edit">
                  <button
                    type="button"
                    onClick={() => onEdit?.(s)}
                    className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                    aria-label="Edit supplier"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top tooltip-error" data-tip="Delete">
                  <button
                    type="button"
                    onClick={() => onDelete?.(s)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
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

