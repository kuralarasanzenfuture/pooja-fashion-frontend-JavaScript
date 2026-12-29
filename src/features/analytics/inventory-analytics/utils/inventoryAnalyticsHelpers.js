const HEALTH_LABELS = {
  out_of_stock: "Out of Stock",
  critical: "Critical Low",
  low_stock: "Low Buffer",
  healthy: "Healthy Stock",
  overstocked: "Overstocked",
};

const AGING_LABELS = {
  "0_30_DAYS": "0 – 30 Days",
  "31_60_DAYS": "31 – 60 Days",
  "61_90_DAYS": "61 – 90 Days",
  "90_PLUS_DAYS": "90+ Days",
};

export const formatHealthBucketLabel = (bucket) => HEALTH_LABELS[bucket] || bucket;
export const formatAgingBucketLabel = (bucket) => AGING_LABELS[bucket] || bucket;
