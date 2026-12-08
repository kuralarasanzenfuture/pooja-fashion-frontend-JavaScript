import React from "react";
import { Clock, X } from "lucide-react";

export default function VariantRecentSearches({
  searches = [],
  onSelect,
  onRemove,
  onClearAll,
}) {
  if (!Array.isArray(searches) || searches.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-base-content/50">
        <Clock className="w-3 h-3" />
        Recent:
      </span>
      {searches.map((term) => (
        <span
          key={term}
          className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-0.5 rounded-full bg-base-200/70 border border-base-300 text-[11px] font-medium text-base-content/80 hover:border-primary/40 transition-colors"
        >
          <button
            type="button"
            onClick={() => onSelect?.(term)}
            className="hover:text-primary cursor-pointer"
          >
            {term}
          </button>
          <button
            type="button"
            onClick={() => onRemove?.(term)}
            className="p-0.5 rounded-full hover:bg-base-300 text-base-content/40 hover:text-base-content cursor-pointer"
            aria-label={`Remove ${term}`}
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-[11px] font-semibold text-base-content/45 hover:text-rose-500 transition-colors cursor-pointer ml-1"
      >
        Clear all
      </button>
    </div>
  );
}
