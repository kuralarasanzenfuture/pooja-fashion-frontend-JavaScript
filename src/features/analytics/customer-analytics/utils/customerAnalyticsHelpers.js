const SEGMENT_META = {
  CHAMPIONS: {
    label: "Champions",
    pill: "bg-primary/12 text-primary border-primary/25",
    accent: "border-primary/25 bg-primary/5",
  },
  LOYAL: {
    label: "Loyal Buyers",
    pill: "bg-emerald-500/12 text-emerald-700 border-emerald-500/25",
    accent: "border-emerald-500/25 bg-emerald-500/5",
  },
  REGULAR: {
    label: "Regular",
    pill: "bg-sky-500/12 text-sky-700 border-sky-500/25",
    accent: "border-sky-500/25 bg-sky-500/5",
  },
  AT_RISK: {
    label: "At Risk",
    pill: "bg-rose-500/12 text-rose-600 border-rose-500/25",
    accent: "border-rose-500/25 bg-rose-500/5",
  },
  NO_PURCHASE: {
    label: "No Orders Yet",
    pill: "bg-base-200 text-base-content/65 border-base-300",
    accent: "border-base-300 bg-base-200/35",
  },
};

export const getRfmSegmentMeta = (segment) =>
  SEGMENT_META[segment] || SEGMENT_META.NO_PURCHASE;
