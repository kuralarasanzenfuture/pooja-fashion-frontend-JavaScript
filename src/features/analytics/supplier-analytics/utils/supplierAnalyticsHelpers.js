const AP_AGING_LABELS = {
  CURRENT_NOT_DUE: "Current / Not Due",
  "1_30_DAYS": "1 – 30 Days Overdue",
  "31_60_DAYS": "31 – 60 Days",
  "61_90_DAYS": "61 – 90 Days",
  "90_PLUS_DAYS": "90+ Days",
};

export const formatPayablesAgingLabel = (bucket) =>
  AP_AGING_LABELS[bucket] || String(bucket || "").replace(/_/g, " ");

export const scoreToneClass = (score) => {
  const s = Number(score || 0);
  if (s >= 85) return "bg-emerald-500/12 text-emerald-700 border-emerald-500/25";
  if (s >= 65) return "bg-amber-500/12 text-amber-700 border-amber-500/25";
  return "bg-rose-500/12 text-rose-600 border-rose-500/25";
};
