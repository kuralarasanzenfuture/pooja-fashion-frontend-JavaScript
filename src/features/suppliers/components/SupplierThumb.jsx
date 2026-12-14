import { getSupplierInitials } from "../utils/supplierHelper.js";

export default function SupplierThumb({
  name = "",
  size = "md",
  onClick,
}) {
  const initials = getSupplierInitials(name);

  const dims =
    size === "lg"
      ? "w-12 h-12 text-sm rounded-xl"
      : size === "sm"
      ? "w-8 h-8 text-[11px] rounded-lg"
      : "w-9 h-9 text-xs rounded-lg";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 ${dims} bg-base-200/80 text-base-content/75 border border-base-300/80 font-semibold flex items-center justify-center select-none hover:bg-base-200 hover:text-base-content transition-colors cursor-pointer`}
      aria-label={name || "Supplier initials"}
    >
      <span>{initials}</span>
    </button>
  );
}
