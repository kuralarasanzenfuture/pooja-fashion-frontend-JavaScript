import BankAccountsPanel from "../../components/BankAccountsPanel.jsx";
import { formatCurrency, formatPercent } from "../../../shared/utils/reportFormatters.js";

/**
 * Bank balances card grid paired with digital inflow vs outflow meter.
 */
export default function BankBalancesGrid({ summary = {}, accounts = [] }) {
  const inflow = Math.max(0, Number(summary?.total_bank_inflow || 0));
  const outflow = Math.max(0, Number(summary?.total_bank_outflow || 0));
  const total = inflow + outflow;
  const inflowPct = total > 0 ? (inflow / total) * 100 : 100;

  return (
    <div className="space-y-4">
      <BankAccountsPanel accounts={accounts} />

      {total > 0 && (
        <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="uppercase tracking-wider text-base-content/60">
              Digital Bank Inflow vs Outflow Ratio
            </span>
            <span className="text-emerald-600 tabular-nums">{formatPercent(inflowPct)} Inflow</span>
          </div>
          <div className="h-3 rounded-full bg-rose-500/20 overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: `${inflowPct}%` }} />
          </div>
          <div className="flex justify-between text-xs text-base-content/65 tabular-nums">
            <span>
              Inflow: <strong className="text-emerald-600">{formatCurrency(inflow, false)}</strong>
            </span>
            <span>
              Outflow: <strong className="text-rose-600">{formatCurrency(outflow, false)}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
