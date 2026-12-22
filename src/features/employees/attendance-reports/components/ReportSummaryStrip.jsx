import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  Timer,
} from "lucide-react";
import { formatDate, formatDurationMinutes } from "../../shared/utils/employeeHelper.js";

export default function ReportSummaryStrip({ summary = {} }) {
  const cards = [
    {
      label: "Attendance Rate",
      value: `${summary.overall_attendance_rate_pct ?? 0}%`,
      sub: `${summary.worked_days ?? 0} worked · ${summary.absent_count ?? 0} absent · ${
        summary.leave_count ?? 0
      } leave`,
      icon: CheckCircle2,
      tone: "bg-emerald-500/12 border-emerald-500/20 text-emerald-600",
    },
    {
      label: "Punctuality & Late",
      value: `${summary.punctuality_rate_pct ?? 0}%`,
      sub: `${summary.late_count ?? 0} late entries · ${formatDurationMinutes(
        summary.total_late_minutes ?? 0
      )} total late`,
      icon: AlertTriangle,
      tone: "bg-amber-500/12 border-amber-500/20 text-amber-600",
    },
    {
      label: "Logged Work & OT",
      value: formatDurationMinutes(summary.total_work_minutes ?? 0),
      sub: `Overtime ${formatDurationMinutes(summary.total_overtime_minutes ?? 0)} · Early ${formatDurationMinutes(
        summary.total_early_departure_minutes ?? 0
      )}`,
      icon: Clock,
      tone: "bg-indigo-500/12 border-indigo-500/20 text-indigo-600",
    },
    {
      label: "Coverage & Open Out",
      value: `${summary.distinct_employees ?? 0} staff`,
      sub: `${summary.total_records ?? 0} entries · ${
        summary.missing_checkout_count ?? 0
      } missing check-out`,
      icon: summary.missing_checkout_count > 0 ? Timer : Users,
      tone:
        summary.missing_checkout_count > 0
          ? "bg-rose-500/12 border-rose-500/20 text-rose-600"
          : "bg-violet-500/12 border-violet-500/20 text-violet-600",
    },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-base-content/55 px-1">
        <span>
          Report Window:{" "}
          <strong className="text-base-content">
            {summary.from_date ? formatDate(summary.from_date) : "—"}
          </strong>{" "}
          to{" "}
          <strong className="text-base-content">
            {summary.to_date ? formatDate(summary.to_date) : "—"}
          </strong>
        </span>
        <div className="flex flex-wrap items-center gap-2 font-mono">
          <span>Present: {summary.present_count ?? 0}</span>
          <span>· Half Day: {summary.half_day_count ?? 0}</span>
          <span>· Holiday/WO: {(summary.holiday_count ?? 0) + (summary.week_off_count ?? 0)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl border border-base-300/80 bg-base-100 p-4 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                  {c.label}
                </span>
                <div
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${c.tone}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-black text-base-content tabular-nums">
                {c.value}
              </div>
              <p className="text-[11px] text-base-content/55 mt-1 truncate">{c.sub}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
