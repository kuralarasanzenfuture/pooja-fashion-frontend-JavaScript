import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, X, Check } from "lucide-react";
import {
  WEEKDAYS,
  MONTH_NAMES,
  parseIsoDate,
  todayIso,
  addMonths,
  formatDisplayDate,
  formatSlashDate,
  buildMonthMatrix,
  getQuickRangePresets,
} from "./dateUtils.js";

/**
 * DateRangePicker
 * Professional dual-month range picker with Quick Ranges / Custom Range tabs,
 * gradient purple range highlight band, and start/end footer readouts.
 */
export default function DateRangePicker({
  fromDate = "",
  toDate = "",
  onChange,
  placeholder = "Date Range",
  size = "xs",
  className = "",
}) {
  const initialStart = parseIsoDate(fromDate) || new Date();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("custom"); // quick | custom
  const [leftMonth, setLeftMonth] = useState(() => ({
    year: initialStart.getFullYear(),
    month: initialStart.getMonth(),
  }));
  const [draftFrom, setDraftFrom] = useState(fromDate || "");
  const [draftTo, setDraftTo] = useState(toDate || "");
  const [hoverIso, setHoverIso] = useState("");
  const [menuPos, setMenuPos] = useState(null);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const computePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return null;
    const rect = triggerRef.current.getBoundingClientRect();
    const isNarrow = window.innerWidth < 680;
    const panelWidth = isNarrow ? Math.min(340, window.innerWidth - 20) : 576;
    const panelHeight = 410;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < panelHeight && spaceAbove > spaceBelow;
    const left = Math.max(10, Math.min(rect.left, window.innerWidth - panelWidth - 10));

    return {
      left,
      width: panelWidth,
      isNarrow,
      top: openUpward ? undefined : rect.bottom + 8,
      bottom: openUpward ? window.innerHeight - rect.top + 8 : undefined,
    };
  }, []);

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
    if (!isOpen) {
      const refD = parseIsoDate(fromDate) || new Date();
      setLeftMonth({ year: refD.getFullYear(), month: refD.getMonth() });
      setDraftFrom(fromDate || "");
      setDraftTo(toDate || "");
      setHoverIso("");
      setActiveTab("custom");
      setMenuPos(computePosition());
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const rightMonth = useMemo(
    () => addMonths(leftMonth.year, leftMonth.month, 1),
    [leftMonth]
  );

  const leftMatrix = useMemo(
    () => buildMonthMatrix(leftMonth.year, leftMonth.month),
    [leftMonth]
  );
  const rightMatrix = useMemo(
    () => buildMonthMatrix(rightMonth.year, rightMonth.month),
    [rightMonth]
  );

  const quickPresets = useMemo(() => getQuickRangePresets(), []);
  const today = todayIso();

  const handleDayClick = (iso) => {
    if (!draftFrom || (draftFrom && draftTo)) {
      setDraftFrom(iso);
      setDraftTo("");
      return;
    }
    if (iso < draftFrom) {
      setDraftTo(draftFrom);
      setDraftFrom(iso);
    } else {
      setDraftTo(iso);
    }
  };

  const handleApply = () => {
    const start = draftFrom;
    const end = draftTo || draftFrom;
    onChange?.({ fromDate: start, toDate: end });
    setIsOpen(false);
  };

  const handleClear = (e) => {
    if (e) e.stopPropagation();
    setDraftFrom("");
    setDraftTo("");
    onChange?.({ fromDate: "", toDate: "" });
    setIsOpen(false);
  };

  const effectiveEnd = draftTo || (draftFrom && hoverIso ? hoverIso : "");
  const rangeMin =
    draftFrom && effectiveEnd ? (draftFrom <= effectiveEnd ? draftFrom : effectiveEnd) : draftFrom;
  const rangeMax =
    draftFrom && effectiveEnd ? (draftFrom <= effectiveEnd ? effectiveEnd : draftFrom) : "";

  const hasValue = Boolean(fromDate || toDate);
  const triggerText = hasValue
    ? `${fromDate ? formatDisplayDate(fromDate, fromDate) : "..."} – ${
        toDate ? formatDisplayDate(toDate, toDate) : "..."
      }`
    : placeholder;

  const renderCalendarMonth = (year, month, cells) => (
    <div className="flex-1 min-w-[240px]">
      <div className="grid grid-cols-7 mb-1.5">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="text-center text-[10px] font-bold uppercase tracking-wider text-base-content/45 py-1"
          >
            {wd}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((cell) => {
          if (!cell.inMonth) {
            return <div key={cell.iso} className="h-8" />;
          }

          const isStart = rangeMin && cell.iso === rangeMin;
          const isEnd = rangeMax && cell.iso === rangeMax;
          const inRange =
            rangeMin && rangeMax && cell.iso > rangeMin && cell.iso < rangeMax;
          const isSingle = isStart && (!rangeMax || rangeMin === rangeMax);
          const isToday = cell.iso === today;

          let cellBg;
          if (inRange) {
            cellBg =
              "bg-gradient-to-r from-primary/20 via-violet-500/20 to-primary/20 text-primary font-bold rounded-none";
          } else if (isSingle) {
            cellBg =
              "bg-gradient-to-br from-primary to-violet-600 text-primary-content font-black rounded-xl shadow-sm";
          } else if (isStart) {
            cellBg =
              "bg-gradient-to-r from-primary to-violet-600 text-primary-content font-black rounded-l-xl shadow-sm";
          } else if (isEnd) {
            cellBg =
              "bg-gradient-to-r from-violet-600 to-primary text-primary-content font-black rounded-r-xl shadow-sm";
          } else if (isToday) {
            cellBg =
              "border border-primary/50 text-primary font-extrabold rounded-xl bg-primary/10";
          } else {
            cellBg = "text-base-content hover:bg-primary/15 hover:text-primary rounded-xl";
          }

          return (
            <button
              key={cell.iso}
              type="button"
              onMouseEnter={() => {
                if (draftFrom && !draftTo) setHoverIso(cell.iso);
              }}
              onClick={() => handleDayClick(cell.iso)}
              className={`h-8 w-full text-xs tabular-nums transition-all cursor-pointer flex items-center justify-center ${cellBg}`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );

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
            className="rounded-3xl border border-base-300 bg-base-100 dark:bg-base-200 shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150"
          >
            {/* Top Tab Bar matching Reference UI */}
            <div className="px-5 pt-3 border-b border-base-200 flex items-center justify-between">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setActiveTab("quick")}
                  className={`pb-2.5 text-xs font-extrabold border-b-2 transition-colors cursor-pointer ${
                    activeTab === "quick"
                      ? "border-primary text-primary"
                      : "border-transparent text-base-content/55 hover:text-base-content"
                  }`}
                >
                  Quick Ranges
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("custom")}
                  className={`pb-2.5 text-xs font-extrabold border-b-2 transition-colors cursor-pointer ${
                    activeTab === "custom"
                      ? "border-primary text-primary"
                      : "border-transparent text-base-content/55 hover:text-base-content"
                  }`}
                >
                  Custom Range
                </button>
              </div>

              <button
                type="button"
                onClick={handleClear}
                className="pb-2.5 text-xs font-bold text-base-content/55 hover:text-rose-500 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Clear
              </button>
            </div>

            {activeTab === "quick" ? (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {quickPresets.map((preset) => {
                  const active =
                    fromDate === preset.fromDate && toDate === preset.toDate;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onChange?.({ fromDate: preset.fromDate, toDate: preset.toDate });
                        setIsOpen(false);
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? "bg-primary/10 border-primary text-primary font-bold"
                          : "border-base-300 bg-base-100 dark:bg-base-300/30 hover:border-primary/50"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-extrabold text-base-content">
                          {preset.label}
                        </div>
                        <div className="text-[11px] font-mono text-base-content/55 mt-0.5">
                          {formatDisplayDate(preset.fromDate)} – {formatDisplayDate(preset.toDate)}
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 text-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                {/* Dual-Month Header */}
                <div className="px-5 pt-4 pb-2 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setLeftMonth((p) => addMonths(p.year, p.month, -1))}
                    className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/70 hover:text-primary transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-6 text-center">
                    <span className="text-xs font-black text-base-content">
                      {MONTH_NAMES[leftMonth.month]} {leftMonth.year}
                    </span>
                    {!menuPos.isNarrow && (
                      <span className="text-xs font-black text-base-content">
                        {MONTH_NAMES[rightMonth.month]} {rightMonth.year}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setLeftMonth((p) => addMonths(p.year, p.month, 1))}
                    className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/70 hover:text-primary transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Dual-Month Calendar Grid */}
                <div className="px-5 pb-4 flex gap-6">
                  {renderCalendarMonth(leftMonth.year, leftMonth.month, leftMatrix)}
                  {!menuPos.isNarrow &&
                    renderCalendarMonth(rightMonth.year, rightMonth.month, rightMatrix)}
                </div>

                {/* Start -> End Readouts + Apply */}
                <div className="px-5 py-3.5 border-t border-base-200 bg-base-200/35 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-base-300 bg-base-100 text-primary font-bold">
                      <Calendar className="w-3.5 h-3.5 text-primary/80" />
                      <span>{draftFrom ? formatSlashDate(draftFrom) : "dd/mm/yyyy"}</span>
                    </div>
                    <span className="text-base-content/50 font-sans font-semibold">to</span>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-base-300 bg-base-100 text-primary font-bold">
                      <Calendar className="w-3.5 h-3.5 text-primary/80" />
                      <span>
                        {draftTo
                          ? formatSlashDate(draftTo)
                          : draftFrom
                          ? formatSlashDate(draftFrom)
                          : "dd/mm/yyyy"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="btn btn-xs btn-ghost rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!draftFrom}
                      onClick={handleApply}
                      className="btn btn-xs btn-primary rounded-xl px-4 font-bold shadow-sm disabled:opacity-40"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>,
          document.body
        )
      : null;

  const btnSizeClass =
    size === "sm" ? "px-3 py-1.5 text-xs rounded-xl" : "px-2.5 py-1 text-xs rounded-xl";

  return (
    <div className={`relative inline-block ${className}`} ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        className={`${btnSizeClass} border flex items-center gap-2 transition-all cursor-pointer ${
          hasValue
            ? "bg-primary/10 border-primary/40 text-primary font-bold shadow-2xs"
            : isOpen
            ? "bg-base-100 border-primary ring-2 ring-primary/20 text-base-content font-semibold"
            : "bg-base-100 border-base-300 hover:border-primary/50 text-base-content/75 font-semibold"
        }`}
      >
        <Calendar className="w-3.5 h-3.5 shrink-0 text-primary" />
        <span className="tabular-nums whitespace-nowrap">{triggerText}</span>
        {hasValue && (
          <span
            onClick={handleClear}
            className="p-0.5 rounded-md hover:bg-primary/20 text-primary transition-colors"
            title="Clear date range"
          >
            <X className="w-3 h-3" />
          </span>
        )}
      </button>

      {popoverNode}
    </div>
  );
}
