import { Crown, Building2, ShoppingBag, Sparkles, Gem, Layers } from "lucide-react";
import { getCustomerGroupTheme } from "../utils/customerHelper.js";

const TIER_ICONS = {
  vip: Crown,
  wholesale: Building2,
  retail: ShoppingBag,
  bridal: Sparkles,
  corporate: Gem,
};

/**
 * CustomerGroupBadge
 * Renders a jewel-toned gradient pill with tier icon for Customer Groups (Retail, VIP, Wholesale, etc.).
 */
export default function CustomerGroupBadge({
  name,
  code = "",
  size = "xs",
  className = "",
}) {
  if (!name) return null;

  const theme = getCustomerGroupTheme(name, code);
  const TierIcon = TIER_ICONS[theme.variant] || Layers;

  const sizeClass =
    size === "sm"
      ? "px-2.5 py-0.5 text-xs gap-1.5 rounded-lg"
      : "px-2.5 py-0.5 text-[11px] gap-1.5 rounded-lg";

  const iconSize = size === "sm" ? "w-3.5 h-3.5" : "w-3 h-3";

  return (
    <span
      className={`inline-flex items-center font-bold border whitespace-nowrap ${sizeClass} ${theme.badge} ${className}`}
    >
      <TierIcon className={`${iconSize} shrink-0 ${theme.iconColor}`} />
      <span className="truncate">{name}</span>
    </span>
  );
}

