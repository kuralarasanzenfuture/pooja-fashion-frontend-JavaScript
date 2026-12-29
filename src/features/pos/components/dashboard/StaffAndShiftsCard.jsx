import { useState, useMemo } from "react";
import { Users, Monitor, ChevronRight, Loader2 } from "lucide-react";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import { formatCompactCurrency, formatDateTime, formatQty } from "../../utils/posHelper.js";

function CircularShareRing({ percentage = 0 }) {
  const pct = Math.min(100, Math.max(0, Math.round(Number(percentage || 0))));
  const r = 16;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 40 40" className="w-full h-full -rotate-90">
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.12"
          strokeWidth="4"
        />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="#10b981"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-[9.5px] font-extrabold text-base-content tabular-nums">
        {pct}%
      </span>
    </div>
  );
}

/**
 * Staff Sales Leaderboard (with circular achievement rings from Reference Image 6)
 * & Live Open POS Shifts Schedule Card (from Reference Image 2).
 */
export default function StaffAndShiftsCard({
  employees = [],
  openSessions = [],
  onOpenShifts,
  loading = false,
}) {
  const [tab, setTab] = useState("cashiers");

  const staffRows = useMemo(
    () => (Array.isArray(employees) ? employees.slice(0, 6) : []),
    [employees]
  );
  const sessions = useMemo(
    () => (Array.isArray(openSessions) ? openSessions.slice(0, 5) : []),
    [openSessions]
  );

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] p-5 sm:p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-base-content/65">
            <span className="p-1.5 rounded-xl bg-base-200/80 text-primary">
              {tab === "cashiers" ? (
                <Users className="w-3.5 h-3.5" />
              ) : (
                <Monitor className="w-3.5 h-3.5" />
              )}
            </span>
            <span>Team &amp; Counters</span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
          </div>

          <SlidingTabs
            variant="pill"
            size="xs"
            activeTab={tab}
            onChange={setTab}
            tabs={[
              { id: "cashiers", label: "Cashiers" },
              { id: "shifts", label: `Shifts (${sessions.length})` },
            ]}
          />
        </div>

        {tab === "cashiers" ? (
          staffRows.length === 0 ? (
            <div className="py-12 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              No cashier billing activity yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-0.5">
              {staffRows.map((emp, idx) => (
                <div
                  key={emp.user_id || emp.employee_id || idx}
                  className="p-2.5 rounded-2xl border border-base-200/90 bg-base-200/25 flex items-center justify-between gap-3 hover:border-emerald-500/35 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CircularShareRing percentage={emp.share_percentage} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-base-content truncate">
                        {emp.employee_name || emp.username || "Counter Staff"}
                      </div>
                      <div className="text-[10.5px] text-base-content/55 tabular-nums truncate">
                        {formatQty(emp.invoice_count)} bills • Avg{" "}
                        {formatCompactCurrency(emp.average_bill_value)}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs font-black text-base-content">
                      {formatCompactCurrency(emp.total_sales)}
                    </div>
                    <div className="text-[10px] font-semibold text-emerald-600">
                      Paid {formatCompactCurrency(emp.paid_amount)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : sessions.length === 0 ? (
          <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
            No live cashier shifts open right now.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-0.5">
            {sessions.map((ses) => (
              <div
                key={ses.id}
                onClick={onOpenShifts}
                className="p-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/6 hover:bg-emerald-500/12 transition-colors cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    {ses.session_number}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    Live Open
                  </span>
                </div>
                <div className="text-xs font-bold text-base-content truncate">
                  {ses.register_name || `Register #${ses.pos_register_id}`}
                </div>
                <div className="flex items-center justify-between gap-2 text-[10.5px] text-base-content/60">
                  <span className="truncate">
                    {ses.cashier_username || "Cashier"} • {formatDateTime(ses.opened_at)}
                  </span>
                  <span className="font-bold text-base-content tabular-nums shrink-0">
                    Drawer {formatCompactCurrency(ses.expected_cash ?? ses.opening_cash)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenShifts}
        className="mt-4 w-full py-2 px-3 rounded-2xl border border-base-300 hover:border-primary/40 hover:bg-base-200/50 text-xs font-bold text-base-content/80 flex items-center justify-between cursor-pointer transition-colors"
      >
        <span>Manage POS Counters &amp; Shifts</span>
        <ChevronRight className="w-4 h-4 text-base-content/55" />
      </button>
    </div>
  );
}
