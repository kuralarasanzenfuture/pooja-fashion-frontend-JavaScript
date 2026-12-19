import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, ChevronDown, X } from "lucide-react";
import {
  WEEKDAYS,
  MONTH_NAMES,
  MONTH_SHORT,
  parseIsoDate,
  todayIso,
  addMonths,
  buildMonthMatrix,
} from "./dateUtils.js";

const DECADE_SHORTCUTS = [1965, 1975, 1985, 1995, 2005];

function sanitizeDobSlashInput(rawValue = "") {
  const trimmed = String(rawValue || "").trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }

  const endsWithSeparator = /[/-]$/.test(rawValue);
  const digits = rawValue.replace(/\D/g, "").slice(0, 8);
  if (!digits) return "";

  if (digits.length === 1) return endsWithSeparator ? `0${digits}/` : digits;
  if (digits.length === 2) return endsWithSeparator ? `${digits}/` : digits;
  if (digits.length === 3) {
    return endsWithSeparator
      ? `${digits.slice(0, 2)}/0${digits.slice(2)}/`
      : `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  if (digits.length === 4) {
    return endsWithSeparator
      ? `${digits.slice(0, 2)}/${digits.slice(2)}/`
      : `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

function slashToIso(text, maxIso = "", minIso = "1900-01-01") {
  if (!text || typeof text !== "string") return "";
  const match = text.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return "";

  const dt = new Date(year, month - 1, day);
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return "";
  }

  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(
    day
  ).padStart(2, "0")}`;
  if (minIso && iso < minIso) return "";
  if (maxIso && iso > maxIso) return "";
  return iso;
}

function isoToSlash(iso) {
  if (!iso || typeof iso !== "string") return "";
  const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/**
 * TypedDatePicker
 * Allows direct DD/MM/YYYY keyboard input paired with a themed DaisyUI portal calendar popover
 * featuring fast Year/Decade drill-down (no native OS date popup).
 */
export default function TypedDatePicker({
  textValue = "",
  isoValue = "",
  onChange,
  placeholder = "DD/MM/YYYY",
  disabled = false,
  hasError = false,
  min = "1900-01-01",
  max = "",
  className = "",
}) {
  const initialDate = parseIsoDate(isoValue) || new Date();
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState("days"); // days | months | years
  const [cursor, setCursor] = useState(() => ({
    year: initialDate.getFullYear(),
    month: initialDate.getMonth(),
  }));
  const [menuPos, setMenuPos] = useState(null);

  const containerRef = useRef(null);
  const popoverRef = useRef(null);

  const computePosition = useCallback(() => {
    if (!containerRef.current || typeof window === "undefined") return null;
    const rect = containerRef.current.getBoundingClientRect();
    const panelWidth = Math.min(320, window.innerWidth - 20);
    const panelHeight = 365;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < panelHeight && spaceAbove > spaceBelow;
    const left = Math.max(10, Math.min(rect.right - panelWidth, window.innerWidth - panelWidth - 10));

    return {
      left: Math.max(10, left),
      width: panelWidth,
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleScrollOrResize = () => {
      const next = computePosition();
      if (next) setMenuPos(next);
    };

    const handleClickOutside = (e) => {
      const inWrap = containerRef.current && containerRef.current.contains(e.target);
      const inPopover = popoverRef.current && popoverRef.current.contains(e.target);
      if (!inWrap && !inPopover) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsOpen(false);
      }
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

  const handleToggleCalendar = () => {
    if (disabled) return;
    if (!isOpen) {
      const refD = parseIsoDate(isoValue) || new Date();
      setCursor({ year: refD.getFullYear(), month: refD.getMonth() });
      setViewMode("days");
      setMenuPos(computePosition());
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const today = todayIso();
  const maxDate = max || "";
  const minDate = min || "";

  const matrix = useMemo(() => buildMonthMatrix(cursor.year, cursor.month), [cursor]);
  const yearBlockStart = Math.floor(cursor.year / 12) * 12;
  const yearsList = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => yearBlockStart + idx),
    [yearBlockStart]
  );

  const handleSelectIso = (iso) => {
    if (!iso) {
      onChange?.({ text: "", iso: "" });
      setIsOpen(false);
      return;
    }
    onChange?.({ text: isoToSlash(iso), iso });
    setIsOpen(false);
  };

  const popoverNode =
    isOpen && menuPos && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            onClick={(e) => e.stopPropagation()}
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
            {/* Branded Theme Header */}
            <div className="px-3.5 py-2.5 border-b border-base-200 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent flex items-center justify-between gap-2">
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
                  setViewMode((m) => (m === "days" ? "years" : m === "years" ? "months" : "days"))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl hover:bg-primary/12 text-xs font-extrabold text-base-content transition-colors cursor-pointer"
                title="Click to switch Year or Month"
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
                      const isSelected = isoValue === cell.iso;
                      const isToday = cell.iso === today;
                      const isCellDisabled =
                        (minDate && cell.iso < minDate) || (maxDate && cell.iso > maxDate);

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={isCellDisabled}
                          onClick={() => handleSelectIso(cell.iso)}
                          className={`h-8 w-full rounded-xl text-xs font-semibold tabular-nums transition-all cursor-pointer flex items-center justify-center ${
                            isCellDisabled
                              ? "opacity-25 cursor-not-allowed text-base-content/40"
                              : isSelected
                              ? "bg-primary text-primary-content font-black shadow-sm"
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
                            : "bg-base-200/70 text-base-content hover:bg-primary/15 hover:text-primary"
                        }`}
                      >
                        {mName}
                      </button>
                    );
                  })}
                </div>
              )}

              {viewMode === "years" && (
                <div className="space-y-2.5 py-1">
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {DECADE_SHORTCUTS.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setCursor((p) => ({ ...p, year: yr }))}
                        className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-base-200 hover:bg-primary/15 text-base-content/70 hover:text-primary transition-colors cursor-pointer tabular-nums"
                      >
                        {Math.floor(yr / 10) * 10}s
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {yearsList.map((yr) => {
                      const isCurrentYear = cursor.year === yr;
                      const maxYr = maxDate ? Number(maxDate.slice(0, 4)) : 9999;
                      const minYr = minDate ? Number(minDate.slice(0, 4)) : 1900;
                      const yrDisabled = yr > maxYr || yr < minYr;
                      return (
                        <button
                          key={yr}
                          type="button"
                          disabled={yrDisabled}
                          onClick={() => {
                            setCursor((p) => ({ ...p, year: yr }));
                            setViewMode("months");
                          }}
                          className={`py-2 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                            yrDisabled
                              ? "opacity-25 cursor-not-allowed text-base-content/40 bg-base-200/30"
                              : isCurrentYear
                              ? "bg-primary text-primary-content shadow-sm"
                              : "bg-base-200/70 text-base-content hover:bg-primary/15 hover:text-primary"
                          }`}
                        >
                          {yr}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-3.5 py-2 border-t border-base-200 bg-base-200/35 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {viewMode !== "years" ? (
                  <button
                    type="button"
                    onClick={() => setViewMode("years")}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                  >
                    Jump to Year
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setViewMode("days")}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                  >
                    Back to Days
                  </button>
                )}
                {(!maxDate || today <= maxDate) && (
                  <button
                    type="button"
                    onClick={() => handleSelectIso(today)}
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-base-200 text-base-content/75 hover:text-primary transition-colors cursor-pointer"
                  >
                    Today
                  </button>
                )}
              </div>

              {(textValue || isoValue) && (
                <button
                  type="button"
                  onClick={() => handleSelectIso("")}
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
    <div ref={containerRef} className={`relative flex items-center ${className}`}>
      <input
        type="text"
        inputMode="numeric"
        disabled={disabled}
        placeholder={placeholder}
        maxLength={10}
        value={textValue}
        onChange={(e) => {
          const formatted = sanitizeDobSlashInput(e.target.value);
          const iso = slashToIso(formatted, maxDate, minDate);
          onChange?.({ text: formatted, iso });
        }}
        className={`w-full rounded-xl border bg-base-100 pl-3.5 pr-16 py-2.5 text-xs sm:text-sm font-mono tabular-nums text-base-content placeholder:text-base-content/40 outline-none transition-all duration-200 focus:ring-4 ${
          hasError
            ? "border-rose-400 focus:border-rose-500 ring-rose-500/15 focus:ring-rose-500/15"
            : isOpen
            ? "border-primary focus:border-primary ring-primary/15"
            : "border-base-300 focus:border-primary focus:ring-primary/15 hover:border-base-content/25"
        } disabled:opacity-50`}
      />

      <div className="absolute right-1.5 flex items-center gap-0.5">
        {textValue && !disabled && (
          <button
            type="button"
            onClick={() => handleSelectIso("")}
            className="p-1 rounded-lg text-base-content/40 hover:text-rose-500 hover:bg-base-200 transition-colors cursor-pointer"
            title="Clear date"
            aria-label="Clear date"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={handleToggleCalendar}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            isOpen
              ? "bg-primary text-primary-content"
              : "text-primary/80 hover:text-primary hover:bg-primary/10"
          }`}
          title="Open calendar picker"
          aria-label="Open calendar picker"
        >
          <Calendar className="w-4 h-4" />
        </button>
      </div>

      {popoverNode}
    </div>
  );
}
