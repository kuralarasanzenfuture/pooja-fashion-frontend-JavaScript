import HourlyHeatmapMatrix from "../../shared/components/charts/HourlyHeatmapMatrix.jsx";

export default function PeakBillingHeatmapPanel({
  hourly = [],
  weekdays = [],
  peakHour = null,
  peakWeekday = null,
}) {
  return (
    <HourlyHeatmapMatrix
      hourly={hourly}
      weekdays={weekdays}
      peakHour={peakHour}
      peakWeekday={peakWeekday}
    />
  );
}
