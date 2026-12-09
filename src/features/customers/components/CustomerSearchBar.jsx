import { useEffect, useRef, useState } from "react";
import { Search, X, Clock } from "lucide-react";

/**
 * CustomerSearchBar
 * Tactile, responsive search input with minimum usable width guarantees,
 * `/` keyboard quick-focus, Escape-to-clear, and optional recent-search history.
 */
export default function CustomerSearchBar({
  value = "",
  onChange,
  onClear,
  placeholder = "Search...",
  className = "w-full lg:max-w-xl",
  enableShortcut = true,
  recentSearches = [],
  onCommitSearch,
  onClearRecent,
  onRemoveRecent,
}) {
  const [recentOpen, setRecentOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setRecentOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  useEffect(() => {
    if (!enableShortcut) return undefined;
    const onGlobalKeyDown = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = String(e.target?.tagName || "").toUpperCase();
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        e.target?.isContentEditable
      ) {
        return;
      }
      if (inputRef.current && inputRef.current.offsetParent !== null) {
        e.preventDefault();
        inputRef.current.focus();
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [enableShortcut]);

  const handleClear = () => {
    if (onClear) onClear();
    else onChange?.("");
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className={`relative min-w-[240px] ${className}`}>
      <div className="relative flex items-center group">
        <Search
          className={`w-4 h-4 absolute left-3.5 pointer-events-none transition-colors ${
            focused || value
              ? "text-primary"
              : "text-base-content/40 group-hover:text-base-content/60"
          }`}
        />

        <input
          ref={inputRef}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          onFocus={() => {
            setFocused(true);
            if (recentSearches.length > 0) setRecentOpen(true);
          }}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && value.trim()) {
              onCommitSearch?.(value.trim());
              setRecentOpen(false);
            } else if (e.key === "Escape") {
              if (value) {
                e.preventDefault();
                handleClear();
              } else {
                setRecentOpen(false);
                inputRef.current?.blur();
              }
            }
          }}
          className="w-full h-10 pl-10 pr-10 text-xs sm:text-sm rounded-xl border border-base-300 bg-base-200/45 hover:bg-base-200/75 hover:border-base-content/20 text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary focus:bg-base-100 focus:ring-2 focus:ring-primary/15 transition-all font-medium shadow-2xs"
        />

        {value ? (
          <button
            type="button"
            onClick={handleClear}
            title="Clear search (Esc)"
            aria-label="Clear search"
            className="absolute right-2.5 w-6 h-6 rounded-lg flex items-center justify-center text-base-content/45 hover:text-base-content hover:bg-base-300/60 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : enableShortcut && !focused ? (
          <kbd
            aria-hidden="true"
            className="hidden sm:inline-flex items-center justify-center absolute right-3 px-1.5 py-0.5 text-[10px] font-bold font-mono text-base-content/40 bg-base-100 border border-base-300 rounded-md pointer-events-none select-none"
          >
            /
          </kbd>
        ) : null}
      </div>

      {recentOpen && recentSearches.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-2xl bg-base-100 border border-base-300 shadow-2xl p-2 space-y-0.5">
          <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-base-content/50">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" /> Recent Searches
            </span>
            {onClearRecent && (
              <button
                type="button"
                onClick={() => {
                  onClearRecent();
                  setRecentOpen(false);
                }}
                className="text-primary hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          {recentSearches.map((term) => (
            <div
              key={term}
              className="group/item flex items-center justify-between rounded-xl hover:bg-base-200/80 transition-colors"
            >
              <button
                type="button"
                onClick={() => {
                  onChange?.(term);
                  onCommitSearch?.(term);
                  setRecentOpen(false);
                }}
                className="flex-1 min-w-0 text-left px-2.5 py-1.5 text-xs text-base-content cursor-pointer truncate flex items-center gap-2"
              >
                <Search className="w-3 h-3 text-base-content/35 shrink-0" />
                <span className="truncate">{term}</span>
              </button>
              {onRemoveRecent && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveRecent(term);
                  }}
                  title="Remove from history"
                  className="p-1.5 mr-1 rounded-lg text-base-content/30 hover:text-base-content hover:bg-base-300/60 opacity-0 group-hover/item:opacity-100 transition-opacity cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

