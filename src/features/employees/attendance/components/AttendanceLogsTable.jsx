import { Link } from "react-router-dom";
import { Fingerprint, MapPin, Clock, Cpu, Trash2 } from "lucide-react";
import {
  ATTENDANCE_EVENT_META,
  ATTENDANCE_SOURCE_META,
  EMPLOYEE_CODE_BADGE_CLASS,
  formatDate,
  formatTimeBoth,
} from "../../shared/utils/employeeHelper.js";
import { EmployeeEmptyState } from "../../shared/components/EmployeeSharedUI.jsx";

export default function AttendanceLogsTable({
  logs = [],
  onDelete,
  onPunch,
}) {
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-16 whitespace-nowrap">ID</th>
              <th className="py-3.5 px-4 min-w-[180px]">Employee</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Event</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Date & Time (IST)</th>
              <th className="py-3.5 px-4 hidden md:table-cell whitespace-nowrap">Branch</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Source</th>
              <th className="py-3.5 px-4 hidden lg:table-cell whitespace-nowrap">Device / Ref</th>
              <th className="py-3.5 px-4 hidden xl:table-cell">Remarks</th>
              <th className="py-3.5 px-4 text-right w-20 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={9}>
                  <EmployeeEmptyState
                    icon={Fingerprint}
                    title="No punch logs found"
                    description="Record manual, biometric, RFID, mobile, or web punch events to maintain an immutable audit trail."
                    onCreate={onPunch}
                    createLabel="Record Punch"
                  />
                </td>
              </tr>
            ) : (
              logs.map((log, idx) => {
                const evMeta =
                  ATTENDANCE_EVENT_META[log.attendance_event] ||
                  ATTENDANCE_EVENT_META.check_in;
                const srcMeta =
                  ATTENDANCE_SOURCE_META[log.attendance_source] ||
                  ATTENDANCE_SOURCE_META.manual;

                return (
                  <tr
                    key={log.id}
                    className="hover:bg-base-200/50 transition-colors animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                        #{log.id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <Link
                        to={`/employees/${log.employee_id}`}
                        className="group block min-w-0"
                      >
                        <div className="font-bold text-base-content group-hover:text-primary transition-colors truncate">
                          {log.employee_name || `Employee #${log.employee_id}`}
                        </div>
                        {log.employee_code && (
                          <span
                            className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${EMPLOYEE_CODE_BADGE_CLASS}`}
                          >
                            {log.employee_code}
                          </span>
                        )}
                      </Link>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${evMeta.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${evMeta.dot}`} />
                        {evMeta.label}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-bold text-base-content inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                        {formatTimeBoth(log.event_time_local)}
                      </div>
                      <span className="block text-[11px] text-base-content/55 mt-0.5">
                        {formatDate(log.event_date)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-base-content/80">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                        {log.branch_name || `Branch #${log.branch_id}`}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${srcMeta.badge}`}>
                        {srcMeta.label}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 hidden lg:table-cell whitespace-nowrap">
                      {log.device_name || log.device_identifier || log.external_event_id ? (
                        <div className="text-xs">
                          <span className="font-semibold text-base-content inline-flex items-center gap-1">
                            <Cpu className="w-3 h-3 text-base-content/50" />
                            {log.device_name || log.device_identifier}
                          </span>
                          {log.external_event_id && (
                            <span className="block font-mono text-[10px] text-base-content/55">
                              {log.external_event_id}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 hidden xl:table-cell">
                      <p className="text-xs text-base-content/65 line-clamp-1 max-w-[180px]">
                        {log.remarks || "—"}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Punch Log">
                        <button
                          type="button"
                          onClick={() => onDelete?.(log)}
                          className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                          aria-label="Delete Punch Log"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
