import { useCallback, useEffect, useRef } from "react";
import { Lock } from "lucide-react";

/**
 * SlidingVerticalRail
 * Vertical category/entity navigation list featuring a continuous vertical guide
 * and a GPU-accelerated active bar + right-pointing triangle arrow aligned to the active row.
 */
export default function SlidingVerticalRail({
  items = [],
  activeId = "",
  onSelect,
  isLoading = false,
  emptyText = "No items found.",
  ariaLabel = "Section directory",
  header = null,
}) {
  const listRef = useRef(null);
  const indicatorRef = useRef(null);
  const hasInitializedRef = useRef(false);

  const syncIndicator = useCallback(
    (animate = true) => {
      const container = listRef.current;
      const indicator = indicatorRef.current;
      if (!container || !indicator) return;

      const safeId = String(activeId || "");
      const targetBtn = container.querySelector(`[data-rail-id="${CSS.escape(safeId)}"]`);

      if (!targetBtn) {
        indicator.style.opacity = "0";
        return;
      }

      const top = Math.round(targetBtn.offsetTop);
      const height = Math.max(28, Math.round(targetBtn.offsetHeight));

      if (!animate || !hasInitializedRef.current) {
        indicator.style.transition = "none";
        indicator.style.transform = `translate3d(0, ${top}px, 0)`;
        indicator.style.height = `${height}px`;
        indicator.style.opacity = "1";
        // Force style flush before restoring transition so initial paint never slides in from (0,0)
        void indicator.offsetHeight;
        indicator.style.transition =
          "transform 280ms cubic-bezier(0.22, 1, 0.36, 1), height 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease";
        hasInitializedRef.current = true;
      } else {
        indicator.style.transform = `translate3d(0, ${top}px, 0)`;
        indicator.style.height = `${height}px`;
        indicator.style.opacity = "1";
      }
    },
    [activeId]
  );

  useEffect(() => {
    syncIndicator(true);
  }, [syncIndicator, items.length]);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;

    const ro = new ResizeObserver(() => {
      syncIndicator(false);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [syncIndicator]);

  const handleKeyDown = (e, idx) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (items.length === 0) return;
    const nextIdx =
      e.key === "ArrowDown"
        ? (idx + 1) % items.length
        : (idx - 1 + items.length) % items.length;
    const nextItem = items[nextIdx];
    if (nextItem) {
      onSelect?.(String(nextItem.id));
      const container = listRef.current;
      const btn = container?.querySelector(`[data-rail-id="${CSS.escape(String(nextItem.id))}"]`);
      btn?.focus();
      btn?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  };

  return (
    <aside className="flex flex-col bg-base-100 select-none">
      {header && <div className="p-3.5 space-y-2.5 border-b border-base-200">{header}</div>}

      <div className="overflow-y-auto max-h-60 lg:max-h-[680px] py-2 pr-1">
        {isLoading ? (
          <div className="p-4 space-y-2.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-7 rounded-md bg-base-200/70 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-5 text-sm text-base-content/55">{emptyText}</div>
        ) : (
          <nav ref={listRef} aria-label={ariaLabel} className="relative flex flex-col">
            {/* Continuous vertical guide track */}
            <div
              aria-hidden="true"
              className="absolute top-1 bottom-1 right-[7px] w-[2px] rounded-full bg-base-300/80 pointer-events-none"
            />

            {/* Sliding active bar + right-pointing triangle pointer */}
            <div
              ref={indicatorRef}
              aria-hidden="true"
              className="absolute top-0 right-0 w-[9px] pointer-events-none will-change-transform z-10"
              style={{ opacity: 0 }}
            >
              <span className="absolute top-0.5 bottom-0.5 left-0 w-[3px] rounded-full bg-primary" />
              <svg
                width="7"
                height="12"
                viewBox="0 0 7 12"
                fill="currentColor"
                className="absolute top-1/2 -translate-y-1/2 left-[2.5px] text-primary drop-shadow-2xs"
              >
                <path d="M0 0.5L6.5 6L0 11.5V0.5Z" />
              </svg>
            </div>

            {items.map((item, idx) => {
              const idStr = String(item.id);
              const isSelected = idStr === String(activeId);

              return (
                <button
                  key={idStr}
                  type="button"
                  data-rail-id={idStr}
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => onSelect?.(idStr)}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  className={`group w-full text-left pl-4 pr-6 py-3 text-[0.9375rem] leading-snug transition-colors duration-150 cursor-pointer flex items-center justify-between gap-2 focus:outline-none focus-visible:bg-base-200/50 ${
                    isSelected
                      ? "text-primary font-semibold"
                      : "text-base-content/75 hover:text-base-content font-normal"
                  }`}
                >
                  <span className="truncate flex items-center gap-1.5 min-w-0">
                    <span className="truncate">{item.label}</span>
                    {item.locked && (
                      <Lock
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? "text-primary/70" : "text-base-content/35"
                        }`}
                      />
                    )}
                  </span>

                  {item.meta !== undefined && item.meta !== null && (
                    <span
                      className={`text-xs sm:text-[0.8125rem] font-mono shrink-0 tabular-nums transition-colors ${
                        isSelected
                          ? "text-primary/80 font-medium"
                          : "text-base-content/50 group-hover:text-base-content/70"
                      }`}
                    >
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </aside>
  );
}
