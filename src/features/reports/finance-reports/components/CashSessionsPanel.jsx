import { Monitor } from "lucide-react";
import { formatCurrency } from "../../shared/utils/reportFormatters.js";

/**
 * POS Register shift drawer reconciliation summary table for /reports/finance/cash.
 */
export default function CashSessionsPanel({ sessions = [] }) {
  if (!Array.isArray(sessions) || sessions.length === 0) return null;

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 p-5 space-y-3 shadow-2xs">
      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
        <Monitor className="w-4 h-4 text-primary" />
        <span>POS Register Shift Drawer Reconciliations</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="border-b border-base-200 text-base-content/55 font-bold uppercase">
            <tr>
              <th className="py-2 text-left">Session</th>
              <th className="py-2 text-left">Counter &amp; Cashier</th>
              <th className="py-2 text-right">Opening</th>
              <th className="py-2 text-right">Expected</th>
              <th className="py-2 text-right">Actual</th>
              <th className="py-2 text-right">Variance</th>
              <th className="py-2 text-left pl-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/70">
            {sessions.map((s) => (
              <tr key={s.id}>
                <td className="py-2 font-mono font-bold text-primary">{s.session_number}</td>
                <td className="py-2 font-semibold">
                  {s.register_name} ({s.cashier_username || "Staff"})
                </td>
                <td className="py-2 text-right tabular-nums">{formatCurrency(s.opening_cash, false)}</td>
                <td className="py-2 text-right tabular-nums font-bold">{formatCurrency(s.expected_cash, false)}</td>
                <td className="py-2 text-right tabular-nums">
                  {s.actual_cash !== null ? formatCurrency(s.actual_cash, false) : "Open"}
                </td>
                <td className="py-2 text-right tabular-nums font-bold">
                  {s.cash_difference !== null ? formatCurrency(s.cash_difference, false) : "—"}
                </td>
                <td className="py-2 pl-3 capitalize font-bold">{s.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
