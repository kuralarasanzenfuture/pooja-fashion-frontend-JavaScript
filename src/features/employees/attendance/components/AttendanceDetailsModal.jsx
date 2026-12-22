import { Link } from "react-router-dom";
import {
  X,
  UserCheck,
  MapPin,
  Clock,
  Calendar,
  Edit2,
  Fingerprint,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { useAttendanceLogsByEmployee } from "../hooks/useEmployeeAttendanceLogs.js";
import {
  ATTENDANCE_EVENT_META,
  ATTENDANCE_SOURCE_META,
  ATTENDANCE_STATUS_META,
  EMPLOYEE_CODE_BADGE_CLASS,
  extractList,
  formatDate,
  formatDateTime,
  formatDurationMinutes,
  formatTime12h,
  formatTime24h,
  formatTimeBoth,
  formatTimeRangeBoth,
  getShiftTheme,
} from "../../shared/utils/employeeHelper.js";

export default function AttendanceDetailsModal({
  isOpen = false,
  record = null,
  onClose,
  onEdit,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(record),
    onClose
  );

  const { data: logsResp, isLoading: loadingLogs } = useAttendanceLogsByEmployee(
    record?.employee_id,
    record?.attendance_date
      ? { from_date: record.attendance_date, to_date: record.attendance_date }
      : {},
    { enabled: Boolean(isOpen && record?.employee_id) }
  );
  const punchLogs = extractList(logsResp, ["logs"]);

  if (!isRendered || !record) return null;

  const statusMeta =
    ATTENDANCE_STATUS_META[record.attendance_status] || ATTENDANCE_STATUS_META.present;
  const shiftTheme = record.shift_name
    ? getShiftTheme(record.shift_name, record.shift_code)
    : null;

  return (
    <div
      className={backdropClasses}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-base-200 bg-gradient-to-r from-primary/8 via-base-200/50 to-base-100 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  to={`/employees/${record.employee_id}`}
                  onClick={handleClose}
                  className="text-base sm:text-lg font-black text-base-content hover:text-primary transition-colors truncate"
                >
                  {record.employee_name || `Employee #${record.employee_id}`}
                </Link>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusMeta.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap text-xs">
                <span className="font-mono text-[11px] font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md">
                  #{record.id}
                </span>
                {record.employee_code && (
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${EMPLOYEE_CODE_BADGE_CLASS}`}>
                    {record.employee_code}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-base-content/70 font-semibold">
                  <Calendar className="w-3.5 h-3.5 text-primary" />
                  {formatDate(record.attendance_date)}
                </span>
                {record.branch_name && (
                  <span className="inline-flex items-center gap-1 text-base-content/60">
                    <MapPin className="w-3.5 h-3.5" />
                    {record.branch_name}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl text-base-content/50 hover:text-base-content hover:bg-base-200 cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto scrollbar-thin">
          {/* Shift & Timings Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block">
                Assigned Shift
              </span>
              {record.shift_name ? (
                <>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border ${shiftTheme?.badge}`}
                  >
                    {record.shift_name}
                  </span>
                  <span className="block font-mono text-[11px] text-base-content/60 mt-1">
                    {formatTimeRangeBoth(record.shift_start_time, record.shift_end_time)}
                  </span>
                </>
              ) : (
                <span className="text-xs text-base-content/55 mt-1 block">No shift linked</span>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-500/8 border border-emerald-500/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                First Check-In
              </span>
              <span className="font-mono text-base font-black text-base-content mt-1 block">
                {record.check_in_time ? formatTime12h(record.check_in_time) : "—"}
              </span>
              {record.check_in_time && (
                <span className="font-mono text-[11px] font-semibold text-base-content/55 mt-0.5 block">
                  24h: {formatTime24h(record.check_in_time)}
                </span>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/8 border border-rose-500/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                Last Check-Out
              </span>
              <span className="font-mono text-base font-black text-base-content mt-1 block">
                {record.check_out_time ? formatTime12h(record.check_out_time) : "—"}
              </span>
              {record.check_out_time && (
                <span className="font-mono text-[11px] font-semibold text-base-content/55 mt-0.5 block">
                  24h: {formatTime24h(record.check_out_time)}
                </span>
              )}
            </div>
          </div>

          {/* 4 Minute Metric Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl border border-base-300 bg-base-100">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">
                Work Duration
              </span>
              <span className="text-base font-black font-mono text-primary mt-1 block tabular-nums">
                {formatDurationMinutes(record.total_work_minutes)}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl border border-base-300 bg-base-100">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">
                Overtime
              </span>
              <span className="text-base font-black font-mono text-emerald-600 mt-1 block tabular-nums">
                {formatDurationMinutes(record.overtime_minutes)}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl border border-base-300 bg-base-100">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">
                Late Arrival
              </span>
              <span className="text-base font-black font-mono text-amber-600 mt-1 block tabular-nums">
                {formatDurationMinutes(record.late_minutes)}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl border border-base-300 bg-base-100">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">
                Early Out
              </span>
              <span className="text-base font-black font-mono text-rose-600 mt-1 block tabular-nums">
                {formatDurationMinutes(record.early_departure_minutes)}
              </span>
            </div>
          </div>

          {record.remarks && (
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block mb-1">
                Remarks
              </span>
              <p className="text-base-content/85">{record.remarks}</p>
            </div>
          )}

          {/* Raw Punch Events for this Employee & Date */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-base-content/60 inline-flex items-center gap-1.5 mb-2">
              <Fingerprint className="w-3.5 h-3.5 text-primary" />
              Punch Log Events ({punchLogs.length})
            </span>

            {loadingLogs ? (
              <div className="p-4 text-center">
                <span className="loading loading-spinner loading-sm text-primary" />
              </div>
            ) : punchLogs.length === 0 ? (
              <div className="p-4 rounded-2xl border border-dashed border-base-300 text-center text-xs text-base-content/50">
                No individual biometric/manual punch log events recorded for {formatDate(record.attendance_date)}.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin pr-1">
                {punchLogs.map((log) => {
                  const evMeta =
                    ATTENDANCE_EVENT_META[log.attendance_event] || ATTENDANCE_EVENT_META.check_in;
                  const srcMeta =
                    ATTENDANCE_SOURCE_META[log.attendance_source] || ATTENDANCE_SOURCE_META.manual;
                  return (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-base-200 bg-base-100 text-xs"
                    >
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${evMeta.badge}`}>
                          {evMeta.label}
                        </span>
                        <span className="font-mono font-bold text-base-content inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-primary" />
                          {formatTimeBoth(log.event_time_local)}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${srcMeta.badge}`}>
                          {srcMeta.label}
                        </span>
                      </div>
                      <span className="text-[11px] text-base-content/55 truncate max-w-[180px]">
                        {log.device_name || log.remarks || `#${log.id}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-base-200 text-[11px] text-base-content/50">
            <span>Created: {formatDateTime(record.created_at)}</span>
            <span>Updated: {formatDateTime(record.updated_at)}</span>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-base-200 bg-base-200/35 flex items-center justify-end gap-2.5 shrink-0">
          <Button variant="outline" size="sm" onClick={handleClose}>
            Close
          </Button>
          {onEdit && (
            <Button
              variant="clip-six"
              size="sm"
              icon={Edit2}
              onClick={() => {
                handleClose();
                onEdit(record);
              }}
            >
              Edit Attendance
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
