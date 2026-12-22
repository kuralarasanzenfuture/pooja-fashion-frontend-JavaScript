import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, AlertCircle, Fingerprint, ArrowUpRight, LogOut } from "lucide-react";
import { ROUTES } from "../../../../constants/routes.js";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import EmployeeAvatar from "../../staff/components/EmployeeAvatar.jsx";
import {
  ATTENDANCE_EVENT_META,
  ATTENDANCE_SOURCE_META,
  formatDate,
  formatTimeBoth,
} from "../../shared/utils/employeeHelper.js";

export default function TodayAttendancePulseCard({ livePulse = {} }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("pending_checkout");

  const pendingCheckouts = Array.isArray(livePulse.pending_checkouts)
    ? livePulse.pending_checkouts
    : [];
  const lateArrivals = Array.isArray(livePulse.late_arrivals) ? livePulse.late_arrivals : [];
  const recentPunches = Array.isArray(livePulse.recent_punches) ? livePulse.recent_punches : [];

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-6 flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-base-content/75">
          <Clock className="w-4 h-4 text-primary" />
          <span>Live Check-In &amp; Punch Pulse</span>
        </div>

        <button
          type="button"
          onClick={() => navigate(ROUTES.ATTENDANCE)}
          className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          Open Register <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mb-3">
        <SlidingTabs
          variant="pill"
          size="xs"
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { id: "pending_checkout", label: `Open Check-Out (${pendingCheckouts.length})` },
            { id: "late_arrivals", label: `Late Today (${lateArrivals.length})` },
            { id: "recent_punches", label: `Recent Punches (${recentPunches.length})` },
          ]}
        />
      </div>

      {tab === "pending_checkout" && (
        <div className="space-y-2 overflow-y-auto max-h-72 pr-1">
          {pendingCheckouts.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              <LogOut className="w-6 h-6 mx-auto mb-1.5 opacity-30" />
              All checked-in staff have completed check-out.
            </div>
          ) : (
            pendingCheckouts.map((row) => (
              <button
                key={row.attendance_id}
                type="button"
                onClick={() => navigate(`/employees/${row.employee_id}`)}
                className="w-full text-left p-2.5 rounded-2xl border border-base-200 hover:border-amber-400/50 hover:bg-amber-500/[0.04] transition-all flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <EmployeeAvatar
                    employee={{
                      full_name: row.employee_name,
                      profile_image_url: row.profile_image_url,
                      employment_status: "active",
                    }}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-base-content truncate">
                      {row.employee_name || row.employee_code}
                    </p>
                    <p className="text-[11px] text-base-content/55 truncate">
                      {row.branch_name || "Branch"} · {row.shift_name || "General"}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-block px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 font-mono text-[11px] font-bold text-emerald-700">
                    In: {formatTimeBoth(row.check_in_time)}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {tab === "late_arrivals" && (
        <div className="space-y-2 overflow-y-auto max-h-72 pr-1">
          {lateArrivals.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              <AlertCircle className="w-6 h-6 mx-auto mb-1.5 opacity-30" />
              No late arrivals recorded for reference date.
            </div>
          ) : (
            lateArrivals.map((row) => (
              <button
                key={row.attendance_id}
                type="button"
                onClick={() => navigate(`/employees/${row.employee_id}`)}
                className="w-full text-left p-2.5 rounded-2xl border border-base-200 hover:border-amber-400/50 hover:bg-base-200/40 transition-all flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <EmployeeAvatar
                    employee={{
                      full_name: row.employee_name,
                      profile_image_url: row.profile_image_url,
                      employment_status: "active",
                    }}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-base-content truncate">
                      {row.employee_name || row.employee_code}
                    </p>
                    <p className="text-[11px] text-base-content/55 truncate">
                      {row.department_name || "Staff"} · In{" "}
                      <span className="font-mono">{formatTimeBoth(row.check_in_time)}</span>
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 font-mono text-[11px] font-bold shrink-0">
                  +{row.late_minutes}m late
                </span>
              </button>
            ))
          )}
        </div>
      )}

      {tab === "recent_punches" && (
        <div className="space-y-2 overflow-y-auto max-h-72 pr-1">
          {recentPunches.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              <Fingerprint className="w-6 h-6 mx-auto mb-1.5 opacity-30" />
              No punch logs captured yet.
            </div>
          ) : (
            recentPunches.map((log) => {
              const evMeta = ATTENDANCE_EVENT_META[log.attendance_event] || {};
              const srcMeta = ATTENDANCE_SOURCE_META[log.attendance_source] || {};
              return (
                <div
                  key={log.id}
                  onClick={() => navigate(`/employees/${log.employee_id}`)}
                  className="p-2.5 rounded-2xl border border-base-200 hover:bg-base-200/40 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <EmployeeAvatar
                      employee={{
                        full_name: log.employee_name,
                        profile_image_url: log.profile_image_url,
                        employment_status: "active",
                      }}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-base-content truncate">
                        {log.employee_name || log.employee_code}
                      </p>
                      <p className="text-[11px] text-base-content/55 truncate">
                        {evMeta.label || log.attendance_event} ·{" "}
                        {srcMeta.label || log.attendance_source} · {formatDate(log.event_date)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-base-content shrink-0">
                    {formatTimeBoth(log.event_time_local)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
