import { useState } from "react";
import { Building2, MapPin, Clock } from "lucide-react";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import {
  formatCurrencyINR,
  formatDurationMinutes,
  formatTimeRangeBoth,
} from "../../shared/utils/employeeHelper.js";

export default function WorkforceBreakdownCard({
  departments = [],
  branches = [],
  shifts = [],
}) {
  const [tab, setTab] = useState("departments");

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-6 flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-base-content/75">
          {tab === "departments" ? (
            <Building2 className="w-4 h-4 text-primary" />
          ) : tab === "branches" ? (
            <MapPin className="w-4 h-4 text-primary" />
          ) : (
            <Clock className="w-4 h-4 text-primary" />
          )}
          <span>Workforce &amp; Shift Coverage</span>
        </div>

        <SlidingTabs
          variant="pill"
          size="xs"
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { id: "departments", label: `Depts (${departments.length})` },
            { id: "branches", label: `Branches (${branches.length})` },
            { id: "shifts", label: `Shifts (${shifts.length})` },
          ]}
        />
      </div>

      {tab === "departments" && (
        <div className="space-y-2.5 overflow-y-auto max-h-72 pr-1">
          {departments.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              No active departments in scope.
            </div>
          ) : (
            departments.map((d) => (
              <div
                key={d.department_id}
                className="p-3 rounded-2xl border border-base-200/90 bg-base-200/25 hover:bg-base-200/45 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-primary/10 text-primary">
                      {d.department_code || "DEPT"}
                    </span>
                    <span className="font-bold text-xs text-base-content truncate">
                      {d.department_name}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold text-base-content tabular-nums shrink-0">
                    {d.active_employees} staff
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-base-content/65">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-600 font-semibold">
                      {d.today_present} today
                    </span>
                    {d.today_late > 0 && (
                      <span className="text-amber-600 font-semibold">
                        {d.today_late} late
                      </span>
                    )}
                    <span>· Rate {d.period_attendance_rate_pct}%</span>
                  </div>
                  <div className="font-mono font-semibold text-base-content/80">
                    Payroll: {formatCurrencyINR(d.monthly_net_payroll)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "branches" && (
        <div className="space-y-2.5 overflow-y-auto max-h-72 pr-1">
          {branches.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              No active branches in scope.
            </div>
          ) : (
            branches.map((b) => (
              <div
                key={b.branch_id}
                className="p-3 rounded-2xl border border-base-200/90 bg-base-200/25 hover:bg-base-200/45 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-600">
                      {b.branch_code || "BR"}
                    </span>
                    <span className="font-bold text-xs text-base-content truncate">
                      {b.branch_name}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold text-base-content tabular-nums shrink-0">
                    {b.assigned_staff_count} assigned
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-base-content/65">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-600 font-semibold">
                      {b.today_present} present
                    </span>
                    {b.today_late > 0 && (
                      <span className="text-amber-600 font-semibold">
                        {b.today_late} late
                      </span>
                    )}
                    <span>· {b.period_attendance_rate_pct}% rate</span>
                  </div>
                  <div className="font-mono font-semibold text-base-content/80">
                    Work: {formatDurationMinutes(b.period_work_minutes)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "shifts" && (
        <div className="space-y-2.5 overflow-y-auto max-h-72 pr-1">
          {shifts.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              No active shifts configured.
            </div>
          ) : (
            shifts.map((s) => (
              <div
                key={s.shift_id}
                className="p-3 rounded-2xl border border-base-200/90 bg-base-200/25 hover:bg-base-200/45 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-700">
                      {s.shift_code || "SHIFT"}
                    </span>
                    <span className="font-bold text-xs text-base-content truncate">
                      {s.shift_name}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold text-base-content tabular-nums shrink-0">
                    {s.assigned_staff_count} staff
                  </span>
                </div>

                <div className="mt-1.5 font-mono text-[11px] font-semibold text-base-content/75">
                  {formatTimeRangeBoth(s.start_time, s.end_time)}
                </div>

                <div className="mt-1 flex items-center gap-3 text-[11px] text-base-content/60">
                  <span className="text-emerald-600 font-semibold">
                    {s.today_on_time} on-time
                  </span>
                  <span className="text-amber-600 font-semibold">
                    {s.today_late} late
                  </span>
                  <span>Punctuality {s.today_punctuality_pct}%</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
