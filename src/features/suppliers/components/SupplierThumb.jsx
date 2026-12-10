import { Factory, User } from "lucide-react";
import { getSupplierInitials, getSupplierPalette } from "../utils/supplierHelper.js";

export default function SupplierThumb({
  name = "",
  supplierType = "business",
  size = "md",
  onClick,
}) {
  const palette = getSupplierPalette(name);
  const initials = getSupplierInitials(name);
  const isBusiness = String(supplierType).toLowerCase() === "business";

  const dims =
    size === "lg"
      ? "w-14 h-14 text-lg rounded-2xl"
      : size === "sm"
      ? "w-8 h-8 text-xs rounded-xl"
      : "w-10 h-10 text-xs rounded-2xl";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative shrink-0 ${dims} ${palette.bg} ${palette.text} border ${palette.border} font-black flex items-center justify-center select-none transition-transform hover:scale-105 cursor-pointer shadow-2xs`}
      aria-label={name || "Supplier avatar"}
    >
      <span>{initials}</span>
      <span
        className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border border-base-100 flex items-center justify-center shadow-2xs ${
          isBusiness ? "bg-indigo-600 text-white" : "bg-fuchsia-600 text-white"
        }`}
      >
        {isBusiness ? <Factory className="w-2.5 h-2.5" /> : <User className="w-2.5 h-2.5" />}
      </span>
    </button>
  );
}

