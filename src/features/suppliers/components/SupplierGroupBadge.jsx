export default function SupplierGroupBadge({
  name,
  size = "xs",
  className = "",
}) {
  if (!name) return null;

  const sizeClass =
    size === "sm"
      ? "px-2 py-0.5 text-xs rounded-md"
      : "px-2 py-0.5 text-[11px] rounded-md";

  return (
    <span
      className={`inline-flex items-center font-medium border border-base-300/75 bg-base-200/60 text-base-content/75 whitespace-nowrap ${sizeClass} ${className}`}
    >
      <span className="truncate">{name}</span>
    </span>
  );
}
