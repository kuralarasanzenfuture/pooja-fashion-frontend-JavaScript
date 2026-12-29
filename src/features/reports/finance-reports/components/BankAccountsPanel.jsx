import { Landmark } from "lucide-react";
import { formatCurrency } from "../../shared/utils/reportFormatters.js";

/**
 * Active company bank accounts balance cards for /reports/finance/bank.
 */
export default function BankAccountsPanel({ accounts = [] }) {
  if (!Array.isArray(accounts) || accounts.length === 0) return null;

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 p-5 space-y-3 shadow-2xs">
      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
        <Landmark className="w-4 h-4 text-primary" />
        <span>Company Bank Accounts</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {accounts.map((acc) => (
          <div key={acc.id} className="rounded-2xl border border-base-300 bg-base-200/35 p-4 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-base-content truncate">{acc.bank_name}</span>
              {acc.is_primary && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/15 text-primary">
                  Primary
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-base-content/60 truncate">
              {acc.account_name} • {acc.account_number}
            </div>
            <div className="text-lg font-black text-emerald-600 tabular-nums pt-1">
              {formatCurrency(acc.current_balance, false)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
