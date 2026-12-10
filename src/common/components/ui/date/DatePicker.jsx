import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Calendar, Clock, ChevronLeft, ChevronRight, X, ChevronDown } from "lucide-react";
import {
  WEEKDAYS,
  MONTH_NAMES,
  MONTH_SHORT,
  parseIsoDate,
  todayIso,
  addDaysIso,
  addMonths,
  formatDisplayDate,
  buildMonthMatrix,
} from "./dateUtils.js";

const extractTimePart = (raw) => {
  if (!raw || typeof raw !== "string") return "00:00";
  const m = raw.match(/[T\s](\d{2}:\d{2})/);
  return m ? m[1] : "00:00";
};

const extractDatePart = (raw) => {
  if (!raw || typeof raw !== "string") return "";
  const m = raw.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : "";
};

/**
 * DatePicker
 * Branded Royal Purple interactive single-date / datetime picker using a viewport portal.
 * Drop-in replacement for `<input type="date">` and `<input type="datetime-local">`.
 */
export default function DatePicker({
  label,
  value = "",
  onChange,
  placeholder = "Select date...",
  required = false,
  disabled = false,
  clearable = true,
  min = "",
  max = "",
  size = "sm",
  error,
  className = "",
  showQuickChips = true,
  enableTime = false,
}) {
  const datePart = extractDatePart(value);
  const timePart = extractTimePart(value);

  const initialRefDate = parseIsoDate(datePart) || new Date();
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState("days"); // days | months | years
  const [cursor, setCursor] = useState(() => ({
    year: initialRefDate.getFullYear(),
    month: initialRefDate.getMonth(),
  }));
  const [draftTime, setDraftTime] = useState(timePart);
  const [menuPos, setMenuPos] = useState(null);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const computePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return null;
    const rect = triggerRef.current.getBoundingClientRect();
    const panelWidth = Math.min(324, window.innerWidth - 20);
    const panelHeight = enableTime ? 415 : 370;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < panelHeight && spaceAbove > spaceBelow;
    const left = Math.max(10, Math.min(rect.left, window.innerWidth - panelWidth - 10));

    return {
      left,
      width: panelWidth,
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
    };
  }, [enableTime]);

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
      if (e.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, computePosition]);

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      const refD = parseIsoDate(datePart) || new Date();
      setCursor({ year: refD.getFullYear(), month: refD.getMonth() });
      setDraftTime(timePart);
      setViewMode("days");
      setMenuPos(computePosition());
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const emitValue = (isoDay, nextTime = draftTime, closeAfter = true) => {
    if (!isoDay) {
      onChange?.("");
      if (closeAfter) setIsOpen(false);
      return;
    }
    const formatted = enableTime ? `${isoDay}T${nextTime || "00:00"}` : isoDay;
    onChange?.(formatted);
    if (closeAfter) setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange?.("");
    setIsOpen(false);
  };

  const matrix = useMemo(() => buildMonthMatrix(cursor.year, cursor.month), [cursor]);
  const today = todayIso();
  const minDatePart = extractDatePart(min);
  const maxDatePart = extractDatePart(max);

  const yearBlockStart = Math.floor(cursor.year / 12) * 12;
  const yearsList = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => yearBlockStart + idx),
    [yearBlockStart]
  );

  const displayLabel = datePart
    ? enableTime
      ? `${formatDisplayDate(datePart, datePart)} • ${timePart}`
      : formatDisplayDate(datePart, datePart)
    : "";

  const sizeClass =
    size === "xs"
      ? "px-2.5 py-1 text-xs rounded-xl min-h-[30px]"
      : size === "md"
      ? "px-3.5 py-2.5 text-xs sm:text-sm rounded-xl min-h-[42px]"
      : "px-3 py-1.5 text-xs font-semibold rounded-xl min-h-[34px]";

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
            className="rounded-2xl border border-base-300 bg-base-100 dark:bg-base-200 shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150"
          >
            {/* Header Navigation */}
            <div className="px-3.5 py-2.5 border-b border-base-200 bg-gradient-to-r from-primary/10 via-violet-500/5 to-transparent flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  if (viewMode === "years") {
                    setCursor((p) => ({ ...p, year: p.year - 12 }));
                  } else if (viewMode === "months") {
                    setCursor((p) => ({ ...p, year: p.year - 1 }));
                  } else {
                    setCursor((p) => addMonths(p.year, p.month, -1));
                  }
                }}
                className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/70 hover:text-primary transition-colors cursor-pointer"
                title="Previous"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setViewMode((m) => (m === "days" ? "months" : m === "months" ? "years" : "days"))
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl hover:bg-primary/10 text-xs font-extrabold text-base-content transition-colors cursor-pointer"
              >
                <span>
                  {viewMode === "years"
                    ? `${yearBlockStart} – ${yearBlockStart + 11}`
                    : viewMode === "months"
                    ? `${cursor.year}`
                    : `${MONTH_NAMES[cursor.month]} ${cursor.year}`}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-primary" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (viewMode === "years") {
                    setCursor((p) => ({ ...p, year: p.year + 12 }));
                  } else if (viewMode === "months") {
                    setCursor((p) => ({ ...p, year: p.year + 1 }));
                  } else {
                    setCursor((p) => addMonths(p.year, p.month, 1));
                  }
                }}
                className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/70 hover:text-primary transition-colors cursor-pointer"
                title="Next"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-3">
              {viewMode === "days" && (
                <>
                  <div className="grid grid-cols-7 mb-1.5">
                    {WEEKDAYS.map((wd) => (
                      <div
                        key={wd}
                        className="text-center text-[10px] font-extrabold uppercase tracking-wider text-base-content/45 py-1"
                      >
                        {wd}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-0.5">
                    {matrix.map((cell) => {
                      const isSelected = datePart === cell.iso;
                      const isToday = cell.iso === today;
                      const isDisabled =
                        (minDatePart && cell.iso < minDatePart) ||
                        (maxDatePart && cell.iso > maxDatePart);

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => {
                            if (!cell.inMonth) {
                              const parsed = parseIsoDate(cell.iso);
                              if (parsed) {
                                setCursor({
                                  year: parsed.getFullYear(),
                                  month: parsed.getMonth(),
                                });
                              }
                            }
                            emitValue(cell.iso, draftTime, !enableTime);
                          }}
                          className={`h-8 w-full rounded-xl text-xs font-semibold tabular-nums transition-all cursor-pointer flex items-center justify-center ${
                            isDisabled
                              ? "opacity-25 cursor-not-allowed text-base-content/40"
                              : isSelected
                              ? "bg-gradient-to-br from-primary to-violet-600 text-primary-content font-black shadow-sm"
                              : isToday
                              ? "border border-primary/60 text-primary font-extrabold bg-primary/10"
                              : cell.inMonth
                              ? "text-base-content hover:bg-primary/15 hover:text-primary"
                              : "text-base-content/35 hover:bg-base-200/70"
                          }`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {viewMode === "months" && (
                <div className="grid grid-cols-3 gap-2 py-2">
                  {MONTH_SHORT.map((mName, idx) => {
                    const isCurrentMonth = cursor.month === idx;
                    return (
                      <button
                        key={mName}
                        type="button"
                        onClick={() => {
                          setCursor((p) => ({ ...p, month: idx }));
                          setViewMode("days");
                        }}
                        className={`py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          isCurrentMonth
                            ? "bg-primary text-primary-content shadow-sm"
                            : "bg-base-200/60 text-base-content hover:bg-primary/15 hover:text-primary"
                        }`}
                      >
                        {mName}
                      </button>
                    );
                  })}
                </div>
              )}

              {viewMode === "years" && (
                <div className="grid grid-cols-3 gap-2 py-2">
                  {yearsList.map((yr) => {
                    const isCurrentYear = cursor.year === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => {
                          setCursor((p) => ({ ...p, year: yr }));
                          setViewMode("months");
                        }}
                        className={`py-2.5 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                          isCurrentYear
                            ? "bg-primary text-primary-content shadow-sm"
                            : "bg-base-200/60 text-base-content hover:bg-primary/15 hover:text-primary"
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {enableTime && (
              <div className="px-3.5 py-2 border-t border-base-200 bg-base-100 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-base-content/65">
                  <Clock className="w-3.5 h-3.5 text-primary" /> Time
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={draftTime}
                    onChange={(e) => {
                      const nextT = e.target.value || "00:00";
                      setDraftTime(nextT);
                      if (datePart) emitValue(datePart, nextT, false);
                    }}
                    className="input input-bordered input-xs rounded-lg font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const day = datePart || today;
                      emitValue(day, draftTime, true);
                    }}
                    className="btn btn-xs btn-primary rounded-lg px-3 font-bold"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}

            {/* Footer Shortcuts */}
            <div className="px-3.5 py-2.5 border-t border-base-200 bg-base-200/35 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => emitValue(today, draftTime, !enableTime)}
                  className="px-2 py-1 rounded-lg text-[11px] font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                >
                  Today
                </button>
                {showQuickChips && (
                  <>
                    <button
                      type="button"
                      onClick={() => emitValue(addDaysIso(today, 15), draftTime, !enableTime)}
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-base-200 text-base-content/75 hover:text-primary transition-colors cursor-pointer"
                    >
                      +15d
                    </button>
                    <button
                      type="button"
                      onClick={() => emitValue(addDaysIso(today, 30), draftTime, !enableTime)}
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-base-200 text-base-content/75 hover:text-primary transition-colors cursor-pointer"
                    >
                      +30d
                    </button>
                  </>
                )}
              </div>

              {clearable && !required && datePart && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className={`space-y-1.5 relative ${className}`} ref={containerRef}>
      {label && (
        <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 block">
          {label} {required && <span className="text-rose-500 font-black">*</span>}
        </label>
      )}

      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`w-full ${sizeClass} bg-base-100 dark:bg-base-200/50 border ${
          error
            ? "border-rose-400 ring-1 ring-rose-300"
            : isOpen
            ? "border-primary ring-2 ring-primary/20 shadow-sm"
            : "border-base-300 hover:border-primary/50"
        } flex items-center justify-between gap-2 text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Calendar
            className={`w-3.5 h-3.5 shrink-0 ${
              datePart || isOpen ? "text-primary" : "text-base-content/45"
            }`}
          />
          <span
            className={`truncate tabular-nums ${
              displayLabel ? "text-base-content font-semibold" : "text-base-content/45 font-normal"
            }`}
          >
            {displayLabel || placeholder}
          </span>
        </div>

        {datePart && clearable && !required && !disabled && (
          <span
            onClick={handleClear}
            className="p-0.5 rounded-md hover:bg-base-200 text-base-content/45 hover:text-base-content transition-colors shrink-0"
            title="Clear date"
          >
            <X className="w-3 h-3" />
          </span>
        )}
      </button>

      {popoverNode}

      {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
}
