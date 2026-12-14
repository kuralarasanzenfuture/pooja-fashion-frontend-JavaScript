import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Search, X } from "lucide-react";

/**
 * FormSelect
 * Custom searchable select component using a viewport portal so dropdown menus
 * are never clipped by modal, table, or card overflow containers.
 */
export default function FormSelect({
  label,
  value,
  options = [],
  onChange,
  placeholder = "Select an option",
  error,
  disabled = false,
  searchable = undefined,
  searchPlaceholder = "Search...",
  className = "",
  badge = null,
  required = false,
  size = "md",
  minMenuWidth = 260,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [menuPos, setMenuPos] = useState(null);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const searchInputRef = useRef(null);

  const isSearchEnabled =
    searchable === true || (searchable === undefined && options.length > 5);

  const computePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return null;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < 270 && spaceAbove > spaceBelow;
    const maxWidth = Math.max(180, window.innerWidth - 24);
    const width = Math.min(Math.max(rect.width, minMenuWidth), maxWidth);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    const maxListHeight = openUpward
      ? Math.max(140, Math.min(260, spaceAbove - 90))
      : Math.max(140, Math.min(260, spaceBelow - 90));

    return {
      left,
      width,
      openUpward,
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
      maxListHeight,
    };
  }, [minMenuWidth]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleScrollOrResize = () => {
      const next = computePosition();
      if (next) setMenuPos(next);
    };

    const handleClickOutside = (e) => {
      const inTrigger = containerRef.current && containerRef.current.contains(e.target);
      const inPopover = popoverRef.current && popoverRef.current.contains(e.target);
      if (!inTrigger && !inPopover) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (searchQuery) {
          setSearchQuery("");
        } else {
          setIsOpen(false);
        }
      }
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    let timer;
    if (isSearchEnabled) {
      timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 30);
    }

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, searchQuery, isSearchEnabled, computePosition]);

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().trim();
    return options.filter((opt) => {
      const labelMatch = String(opt.label || opt.name || "").toLowerCase().includes(q);
      const subMatch = String(opt.sub || opt.code || "").toLowerCase().includes(q);
      const badgeMatch = String(opt.badge || "").toLowerCase().includes(q);
      return labelMatch || subMatch || badgeMatch;
    });
  }, [options, searchQuery]);

  const selectedOption = useMemo(() => {
    if (value === "" || value === null || value === undefined) return null;
    return options.find((opt) => String(opt.value) === String(value)) || null;
  }, [options, value]);

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      setSearchQuery("");
      setHighlightedIndex(0);
      setMenuPos(computePosition());
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const handleSelect = (val) => {
    onChange(val);
    setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange("");
    setIsOpen(false);
  };

  const popoverNode =
    isOpen && menuPos && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            style={{
              position: "fixed",
              left: `${menuPos.left}px`,
              width: `${menuPos.width}px`,
              ...(menuPos.top !== undefined ? { top: `${menuPos.top}px` } : {}),
              ...(menuPos.bottom !== undefined ? { bottom: `${menuPos.bottom}px` } : {}),
              zIndex: 9999,
            }}
            className="rounded-2xl border border-base-300 bg-base-100 dark:bg-base-200 shadow-2xl p-1.5 animate-in fade-in-50 zoom-in-95 duration-150"
          >
            {isSearchEnabled && (
              <div className="relative p-1.5 border-b border-base-200/80 mb-1">
                <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-7 py-2 text-xs rounded-xl bg-base-200 dark:bg-base-300/60 border border-base-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-base-content placeholder:text-base-content/40"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            <div
              style={{ maxHeight: `${menuPos.maxListHeight}px` }}
              className="overflow-y-auto scrollbar-thin space-y-0.5 p-0.5"
            >
              {filteredOptions.length === 0 ? (
                <div className="py-6 text-center text-xs text-base-content/50">
                  {options.length === 0 ? "No options available" : "No matching options found"}
                </div>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected = String(opt.value) === String(value);
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      type="button"
                      key={String(opt.value)}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelect(opt.value)}
                      className={`w-full flex items-center justify-between ${
                        size === "sm"
                          ? "px-3 py-2 text-xs rounded-xl"
                          : "px-3.5 py-2.5 text-xs sm:text-sm rounded-xl"
                      } font-medium transition-colors text-left cursor-pointer ${
                        isSelected
                          ? "bg-primary/10 text-primary font-bold"
                          : isHighlighted
                          ? "bg-base-200/80 dark:bg-base-300/80 text-base-content"
                          : "text-base-content/85 hover:bg-base-200 dark:hover:bg-base-300/80 hover:text-base-content"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        {opt.color && (
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/15 shadow-2xs shrink-0"
                            style={{ backgroundColor: opt.color }}
                          />
                        )}
                        <div className="flex flex-col min-w-0">
                          <span className="truncate">{opt.label || opt.name || opt.value}</span>
                          {opt.sub && (
                            <span className="text-[10px] text-base-content/50 font-mono truncate">
                              {opt.sub}
                            </span>
                          )}
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-primary stroke-[2.5] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className={`space-y-1.5 relative min-w-0 ${className}`} ref={containerRef}>
      {label && (
        <label className="text-xs font-bold text-base-content/70 flex items-center justify-between">
          <span>
            {label} {required && <span className="text-rose-500 font-black">*</span>}
          </span>
          {badge && <span className="text-[10px] font-mono text-base-content/40">{badge}</span>}
        </label>
      )}

      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`w-full min-w-0 ${
          size === "sm"
            ? "h-9 px-3 text-xs font-semibold rounded-xl"
            : "px-4 py-2.5 text-xs sm:text-sm rounded-xl"
        } bg-base-100 dark:bg-base-200/50 border ${
          error
            ? "border-rose-400 ring-1 ring-rose-300 bg-rose-50/10"
            : isOpen
            ? "border-primary ring-2 ring-primary/20 shadow-sm"
            : "border-slate-200/90 dark:border-base-300 hover:border-primary/50"
        } flex items-center justify-between text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <div className="flex items-center gap-2 min-w-0 pr-1">
          {selectedOption?.color && (
            <span
              className="w-3.5 h-3.5 rounded-full border border-black/15 shadow-2xs shrink-0"
              style={{ backgroundColor: selectedOption.color }}
            />
          )}
          <span
            className={`truncate ${
              selectedOption
                ? "text-base-content font-semibold"
                : "text-base-content/40 font-normal"
            }`}
          >
            {selectedOption
              ? selectedOption.label || selectedOption.name || selectedOption.value
              : placeholder}
          </span>
        </div>

        <div className="flex items-center gap-1 ml-1 shrink-0">
          {selectedOption && !required && (
            <span
              onClick={handleClear}
              className="p-0.5 rounded-md hover:bg-base-200 text-base-content/40 hover:text-base-content transition-colors"
              title="Clear selection"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown
            className={`${size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4"} text-base-content/50 transition-transform duration-200 shrink-0 ${
              isOpen ? "rotate-180 text-primary" : ""
            }`}
          />
        </div>
      </button>

      {popoverNode}

      {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
}
