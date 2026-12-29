const DISCOUNT_TIER_LABELS = {
  NO_DISCOUNT: "No Discount",
  UP_TO_10_PCT: "Up to 10%",
  "11_TO_25_PCT": "11% – 25%",
  ABOVE_25_PCT: "Above 25%",
};

export const formatDiscountTierLabel = (tier) =>
  DISCOUNT_TIER_LABELS[tier] || String(tier || "Other").replace(/_/g, " ");

export const formatAbcBadgeClass = (abcClass) => {
  if (abcClass === "A") return "bg-primary/12 text-primary border-primary/25";
  if (abcClass === "B") return "bg-amber-500/12 text-amber-700 border-amber-500/25";
  return "bg-base-200 text-base-content/70 border-base-300";
};
