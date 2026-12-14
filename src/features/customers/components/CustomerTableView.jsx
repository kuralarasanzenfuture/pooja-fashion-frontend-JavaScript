import {
  Eye,
  Edit2,
  Trash2,
  Copy,
  Check,
  Users,
  FileSpreadsheet,
} from "lucide-react";
import CustomerThumb from "./CustomerThumb.jsx";
import CustomerGroupBadge from "./CustomerGroupBadge.jsx";
import { GST_TYPE_LABELS, formatCurrency } from "../utils/customerHelper.js";

const STATUS_STYLE = {
  active: { label: "Active", dot: "bg-emerald-500", text: "text-base-content/80" },
  inactive: { label: "Inactive", dot: "bg-amber-500", text: "text-base-content/65" },
  blocked: { label: "Blocked", dot: "bg-rose-500", text: "text-rose-600 dark:text-rose-400" },
};

export default function CustomerTableView({
  customers = [],
  onViewProfile,
  onViewStatement,
  onEdit,
  onDelete,
  onChangeStatus,
  onCopyText,
  copiedKey,
}) {
  return (
    <div className="bg-base-100 rounded-xl border border-base-300/85 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/40 text-xs font-medium text-base-content/60 select-none">
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-4">Group</th>
              <th className="py-3 px-4 hidden md:table-cell">GST &amp; Credit</th>
              <th className="py-3 px-4 text-right">Balance</th>
              <th className="py-3 px-4 hidden xl:table-cell">Company</th>
              <th className="py-3 px-4 w-28">Status</th>
              <th className="py-3 px-4 text-right w-32">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-sm">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-14 text-center text-base-content/50">
                  <div className="flex flex-col items-center gap-2">
                    <Users className="w-7 h-7 text-base-content/30" />
                    <p className="font-medium text-sm text-base-content/75">No customers found</p>
                    <p className="text-xs text-base-content/50">
                      Try adjusting your search or filters, or add a new customer.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              customers.map((c) => {
                const st = STATUS_STYLE[c.status] || STATUS_STYLE.active;
                const bal = Number(c.outstanding_balance || 0);
                return (
                  <tr
                    key={c.id}
                    className="group hover:bg-base-200/35 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <CustomerThumb
                          name={c.display_name}
                          onClick={() => onViewProfile?.(c)}
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onViewProfile?.(c)}
                            className="font-medium text-base-content hover:text-primary transition-colors cursor-pointer text-left truncate block max-w-[230px]"
                          >
                            {c.display_name}
                          </button>
                          <div className="flex items-center gap-1.5 text-xs text-base-content/55 mt-0.5">
                            <span className="font-mono tabular-nums">{c.customer_code}</span>
                            <button
                              type="button"
                              onClick={() => onCopyText?.(c.customer_code, `cus-${c.id}`)}
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-base-content/40 hover:text-base-content rounded transition-opacity cursor-pointer"
                              aria-label="Copy code"
                              title="Copy customer code"
                            >
                              {copiedKey === `cus-${c.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                            <span className="text-base-content/30">·</span>
                            <span className="capitalize">{c.customer_type}</span>
                            <span className="text-base-content/30 hidden sm:inline">·</span>
                            <span className="text-base-content/45 font-mono tabular-nums hidden sm:inline">
                              #{c.id}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-[13px] text-base-content/85 tabular-nums whitespace-nowrap">
                        {c.phone || "—"}
                      </div>
                      {c.email && (
                        <div
                          className="text-xs text-base-content/55 truncate max-w-[210px] mt-0.5"
                          title={c.email}
                        >
                          {c.email}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {c.group_name ? (
                        <CustomerGroupBadge name={c.group_name} />
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell whitespace-nowrap">
                      <div className="text-[13px] text-base-content/85">
                        {c.gstin ? (
                          <span className="font-mono text-xs">{c.gstin}</span>
                        ) : (
                          <span className="text-xs text-base-content/60">
                            {GST_TYPE_LABELS[c.gst_registration_type] || c.gst_registration_type}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-base-content/50 tabular-nums mt-0.5">
                        Limit {formatCurrency(c.credit_limit, false)} ·{" "}
                        {c.credit_days > 0 ? `${c.credit_days}d` : "Cash"}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                      <div
                        className={`font-semibold text-[13px] ${
                          bal > 0
                            ? "text-rose-600 dark:text-rose-400"
                            : bal < 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-base-content/80"
                        }`}
                      >
                        {formatCurrency(Math.abs(bal))}
                        {bal !== 0 && (
                          <span className="text-[11px] font-medium ml-1 text-base-content/55">
                            {bal > 0 ? "Dr" : "Cr"}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-base-content/45 mt-0.5">
                        Dr {formatCurrency(c.total_debit, false)} · Cr{" "}
                        {formatCurrency(c.total_credit, false)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 hidden xl:table-cell">
                      <span className="text-xs text-base-content/70 truncate max-w-[140px] block">
                        {c.company_name || "—"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onChangeStatus?.(c)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium hover:underline cursor-pointer ${st.text}`}
                        title="Change status"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        <span>{st.label}</span>
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-0.5">
                        <div className="tooltip tooltip-left" data-tip="View profile">
                          <button
                            type="button"
                            onClick={() => onViewProfile?.(c)}
                            className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/55 hover:text-base-content cursor-pointer transition-colors"
                            aria-label="View profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Ledger statement">
                          <button
                            type="button"
                            onClick={() => onViewStatement?.(c)}
                            className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/55 hover:text-base-content cursor-pointer transition-colors"
                            aria-label="View statement"
                          >
                            <FileSpreadsheet className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Edit customer">
                          <button
                            type="button"
                            onClick={() => onEdit?.(c)}
                            className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/55 hover:text-primary cursor-pointer transition-colors"
                            aria-label="Edit customer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div
                          className="tooltip tooltip-left tooltip-error"
                          data-tip="Delete customer"
                        >
                          <button
                            type="button"
                            onClick={() => onDelete?.(c)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/55 hover:text-rose-600 cursor-pointer transition-colors"
                            aria-label="Delete customer"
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
