import {
  Eye,
  Edit2,
  Trash2,
  Copy,
  Check,
  Phone,
  Mail,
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
  SUPPLIER_GST_LABELS,
  formatCurrency,
} from "../utils/supplierHelper.js";

export default function SupplierTableView({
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
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-14">ID</th>
              <th className="py-3.5 px-4">Supplier Details</th>
              <th className="py-3.5 px-4">Code & Group</th>
              <th className="py-3.5 px-4 hidden md:table-cell">GST & Credit Terms</th>
              <th className="py-3.5 px-4 text-right">Real-Time Payable</th>
              <th className="py-3.5 px-4 hidden xl:table-cell">Company</th>
              <th className="py-3.5 px-4 w-28">Status</th>
              <th className="py-3.5 px-4 text-right w-40">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {suppliers.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-14 text-center text-base-content/50">
                  <div className="flex flex-col items-center gap-2">
                    <Truck className="w-8 h-8 text-base-content/30" />
                    <p className="font-semibold text-sm">No suppliers found</p>
                    <p className="text-xs text-base-content/45">
                      Adjust your search or filters, or add a textile mill, weaver, or wholesale supplier.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              suppliers.map((s, idx) => {
                const st = SUPPLIER_STATUS_META[s.status] || SUPPLIER_STATUS_META.active;
                const bal = Number(s.outstanding_balance || 0);
                return (
                  <tr
                    key={s.id}
                    className="hover:bg-base-200/50 transition-colors animate-in fade-in-50"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md">
                        #{s.id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <SupplierThumb
                          name={s.display_name || s.supplier_name}
                          supplierType={s.supplier_type}
                          onClick={() => onViewProfile?.(s)}
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onViewProfile?.(s)}
                            className="font-bold text-base-content hover:text-primary transition-colors cursor-pointer text-left truncate block max-w-[230px]"
                          >
                            {s.display_name || s.supplier_name}
                          </button>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-base-content/55 mt-0.5">
                            <span className="capitalize font-semibold text-primary/80">
                              {s.supplier_type}
                            </span>
                            {s.phone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="w-3 h-3" /> {s.phone}
                              </span>
                            )}
                            {s.email && (
                              <span className="hidden sm:inline-flex items-center gap-1 truncate max-w-[150px]">
                                <Mail className="w-3 h-3" /> {s.email}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold ${SUPPLIER_CODE_BADGE_CLASS}`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-primary/70 shrink-0" />
                            <span>{s.supplier_code}</span>
                          </span>
                          <div
                            className="tooltip tooltip-top"
                            data-tip={copiedKey === `sup-${s.id}` ? "Copied!" : "Copy supplier code"}
                          >
                            <button
                              type="button"
                              onClick={() => onCopyText?.(s.supplier_code, `sup-${s.id}`)}
                              className="p-1 text-base-content/40 hover:text-primary rounded-lg hover:bg-primary/10 transition-colors cursor-pointer"
                              aria-label="Copy code"
                            >
                              {copiedKey === `sup-${s.id}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        {s.group_name && (
                          <SupplierGroupBadge name={s.group_name} code={s.group_code} />
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell whitespace-nowrap">
                      <div className="text-xs font-semibold text-base-content">
                        {s.gstin ? (
                          <span className="font-mono text-[11px] bg-base-200 px-2 py-0.5 rounded border border-base-300">
                            {s.gstin}
                          </span>
                        ) : (
                          <span className="text-base-content/60">
                            {SUPPLIER_GST_LABELS[s.gst_registration_type] || s.gst_registration_type}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-base-content/55 mt-1">
                        Limit:{" "}
                        <span className="font-mono font-semibold">
                          {formatCurrency(s.credit_limit, false)}
                        </span>{" "}
                        • {s.credit_days > 0 ? `Net ${s.credit_days}d` : "Immediate"}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div
                        className={`font-mono font-black text-xs sm:text-sm ${
                          bal > 0
                            ? "text-rose-600 dark:text-rose-400"
                            : bal < 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-base-content/75"
                        }`}
                      >
                        {formatCurrency(Math.abs(bal))}
                        <span className="text-[10px] font-bold ml-1 uppercase">
                          {bal > 0 ? "Cr (Pay)" : bal < 0 ? "Dr (Adv)" : ""}
                        </span>
                      </div>
                      <div className="text-[10px] text-base-content/50 font-mono mt-0.5">
                        Cr {formatCurrency(s.total_credit, false)} • Dr{" "}
                        {formatCurrency(s.total_debit, false)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 hidden xl:table-cell">
                      {s.company_name ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-base-content/75 font-medium">
                          <Building className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
                          <span className="truncate max-w-[130px]">{s.company_name}</span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onChangeStatus?.(s)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer hover:opacity-85 transition-opacity ${st.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="View 360° Profile">
                          <button
                            type="button"
                            onClick={() => onViewProfile?.(s)}
                            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
                            aria-label="View profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Record Payment">
                          <button
                            type="button"
                            onClick={() => onPaySupplier?.(s)}
                            className="p-1.5 rounded-xl hover:bg-emerald-500/10 text-base-content/60 hover:text-emerald-600 cursor-pointer"
                            aria-label="Pay supplier"
                          >
                            <Banknote className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Payable Statement">
                          <button
                            type="button"
                            onClick={() => onViewStatement?.(s)}
                            className="p-1.5 rounded-xl hover:bg-indigo-500/10 text-base-content/60 hover:text-indigo-600 cursor-pointer"
                            aria-label="View statement"
                          >
                            <FileSpreadsheet className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Edit Supplier">
                          <button
                            type="button"
                            onClick={() => onEdit?.(s)}
                            className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                            aria-label="Edit supplier"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div
                          className="tooltip tooltip-left tooltip-error"
                          data-tip="Delete Supplier"
                        >
                          <button
                            type="button"
                            onClick={() => onDelete?.(s)}
                            className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                            aria-label="Delete supplier"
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

