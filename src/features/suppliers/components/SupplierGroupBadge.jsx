import {
  Factory,
  Building2,
  Truck,
  Sparkles,
  Crown,
  ShoppingBag,
  Layers,
} from "lucide-react";
import { getSupplierGroupTheme } from "../utils/supplierHelper.js";

const TIER_ICONS = {
  manufacturer: Factory,
  wholesale: Building2,
  distributor: Truck,
  weaver: Sparkles,
  preferred: Crown,
  retail: ShoppingBag,
};

/**
 * SupplierGroupBadge
 * Renders a jewel-toned gradient pill with category icon for Supplier Groups.
 */
export default function SupplierGroupBadge({
  name,
  code = "",
  size = "xs",
  className = "",
}) {
  if (!name) return null;

  const theme = getSupplierGroupTheme(name, code);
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

