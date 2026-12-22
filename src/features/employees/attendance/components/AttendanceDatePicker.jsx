import { useState, useRef, useEffect, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Calendar,
  AlignJustify,
  SlidersHorizontal,
} from "lucide-react";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAY_NAMES = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const pad2 = (n) => String(n).padStart(2, "0");

const formatDateStr = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;

function getWeeksForMonth(year, month) {
  const weeks = [];
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDay = new Date(year, month - 1, 1);
  const firstDow = firstDay.getDay();
  const prevWeekHadMajorityInThisMonth = firstDow >= 2 && firstDow <= 4;
  let weekOrdinal = prevWeekHadMajorityInThisMonth ? 2 : 1;

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month - 1, day);
    if (d.getDay() === 1) {
      const start = new Date(year, month - 1, day);
      const end = new Date(year, month - 1, day + 6);
      const ordinalLabels = [
        "1st week",
        "2nd week",
        "3rd week",
        "4th week",
        "5th week",
        "6th week",
      ];
      let label = ordinalLabels[weekOrdinal - 1] || `${weekOrdinal}th week`;
      let crossMonth = null;

      if (end.getMonth() !== start.getMonth()) {
        crossMonth = MONTH_SHORT[end.getMonth()];
        if (end.getDate() >= 4) {
          label = "1st week";
        }
      }

      const startStr = formatDateStr(
        start.getFullYear(),
        start.getMonth() + 1,
        start.getDate()
      );
      weeks.push({
        id: startStr,
        startStr,
        endStr: formatDateStr(
          end.getFullYear(),
          end.getMonth() + 1,
          end.getDate()
        ),
        displayRange: `${pad2(start.getDate())} - ${pad2(end.getDate())}`,
        weekLabel: label,
        crossMonth,
        month: start.getMonth() + 1,
        year: start.getFullYear(),
      });

      weekOrdinal += 1;
    }
  }

  return weeks;
}

export default function AttendanceDatePicker({
  viewMode = "monthly",
  onViewModeChange,
  selectedDate,
  onDateChange,
  currentMonth,
  currentYear,
  onMonthChange,
  weekStartDate,
  onWeekChange,
  weekDisplayLabel,
  onPrev,
  onNext,
  onToday,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(viewMode);
  const [pickerView, setPickerView] = useState(
    viewMode === "monthly" ? "months" : "default"
  );
  const [navYear, setNavYear] = useState(
    currentYear || new Date().getFullYear()
  );
  const [navMonth, setNavMonth] = useState(
    currentMonth || new Date().getMonth() + 1
  );

  const popoverRef = useRef(null);
  const triggerRef = useRef(null);

  const todayStr = useMemo(
    () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()),
    []
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleToggleOpen = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setActiveTab(viewMode);
        setPickerView(viewMode === "monthly" ? "months" : "default");
        if (viewMode === "daily" && selectedDate) {
          setNavYear(parseInt(selectedDate.slice(0, 4), 10));
          setNavMonth(parseInt(selectedDate.slice(5, 7), 10));
        } else if (viewMode === "weekly" && weekStartDate) {
          setNavYear(parseInt(weekStartDate.slice(0, 4), 10));
          setNavMonth(parseInt(weekStartDate.slice(5, 7), 10));
        } else {
          setNavYear(currentYear || new Date().getFullYear());
          setNavMonth(currentMonth || new Date().getMonth() + 1);
        }
      }
      return next;
    });
  };

  const displayLabel = useMemo(() => {
    if (viewMode === "weekly") {
      return weekDisplayLabel || `Week of ${weekStartDate}`;
    }
    if (viewMode === "daily") {
      if (!selectedDate) {
        return `${MONTH_NAMES[(currentMonth || 1) - 1]} ${currentYear}`;
      }
      const d = new Date(`${selectedDate}T00:00:00`);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        });
      }
      return selectedDate;
    }
    const mName = MONTH_NAMES[(currentMonth || 1) - 1] || "Month";
    return `${mName}, ${currentYear}`;
  }, [viewMode, weekDisplayLabel, weekStartDate, selectedDate, currentMonth, currentYear]);

  const handleTabSelect = (tabKey) => {
    setActiveTab(tabKey);
    if (onViewModeChange) {
      onViewModeChange(tabKey);
    }
    setPickerView(tabKey === "monthly" ? "months" : "default");
  };

  const primaryWeeks = useMemo(
    () => getWeeksForMonth(navYear, navMonth),
    [navYear, navMonth]
  );

  const nextMonthData = useMemo(() => {
    let nextM = navMonth + 1;
    let nextY = navYear;
    if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    }
    return {
      month: nextM,
      year: nextY,
      name: MONTH_NAMES[nextM - 1],
      weeks: getWeeksForMonth(nextY, nextM),
    };
  }, [navYear, navMonth]);

  const calendarDays = useMemo(() => {
    const days = [];
    const firstDayOfMonth = new Date(navYear, navMonth - 1, 1);
    const daysInCurrentMonth = new Date(navYear, navMonth, 0).getDate();
    const daysInPrevMonth = new Date(navYear, navMonth - 1, 0).getDate();

    let startDayIndex = firstDayOfMonth.getDay() - 1;
    if (startDayIndex === -1) startDayIndex = 6;

    for (let i = startDayIndex - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      let prevM = navMonth - 1;
      let prevY = navYear;
      if (prevM < 1) {
        prevM = 12;
        prevY -= 1;
      }
      days.push({
        day: dayNum,
        month: prevM,
        year: prevY,
        dateStr: formatDateStr(prevY, prevM, dayNum),
        isCurrentMonth: false,
      });
    }

    for (let i = 1; i <= daysInCurrentMonth; i++) {
      days.push({
        day: i,
        month: navMonth,
        year: navYear,
        dateStr: formatDateStr(navYear, navMonth, i),
        isCurrentMonth: true,
      });
    }

    const totalCells = days.length <= 35 ? 35 : 42;
    const remaining = totalCells - days.length;
    for (let i = 1; i <= remaining; i++) {
      let nextM = navMonth + 1;
      let nextY = navYear;
      if (nextM > 12) {
        nextM = 1;
        nextY += 1;
      }
      days.push({
        day: i,
        month: nextM,
        year: nextY,
        dateStr: formatDateStr(nextY, nextM, i),
        isCurrentMonth: false,
      });
    }

    return days;
  }, [navYear, navMonth]);

  const handleNavPrev = () => {
    if (activeTab === "monthly" || pickerView === "months") {
      setNavYear((prev) => prev - 1);
    } else if (navMonth === 1) {
      setNavMonth(12);
      setNavYear((prev) => prev - 1);
    } else {
      setNavMonth((prev) => prev - 1);
    }
  };

  const handleNavNext = () => {
    if (activeTab === "monthly" || pickerView === "months") {
      setNavYear((prev) => prev + 1);
    } else if (navMonth === 12) {
      setNavMonth(1);
      setNavYear((prev) => prev + 1);
    } else {
      setNavMonth((prev) => prev + 1);
    }
  };

  const handleWeekSelect = (week) => {
    if (onWeekChange) onWeekChange(week.startStr);
    if (onMonthChange) onMonthChange(week.month, week.year);
    setIsOpen(false);
  };

  const handleDaySelect = (dayObj) => {
    if (onDateChange) onDateChange(dayObj.dateStr);
    if (onMonthChange) onMonthChange(dayObj.month, dayObj.year);
    setIsOpen(false);
  };

  const handleMonthSelect = (monthIndex) => {
    const selectedM = monthIndex + 1;
    if (onMonthChange) onMonthChange(selectedM, navYear);
    setNavMonth(selectedM);

    if (activeTab === "daily") {
      const currentDay = selectedDate
        ? parseInt(selectedDate.slice(8, 10), 10)
        : 1;
      const maxDays = new Date(navYear, selectedM, 0).getDate();
      const clampedDay = Math.min(currentDay, maxDays);
      if (onDateChange) {
        onDateChange(formatDateStr(navYear, selectedM, clampedDay));
      }
      setPickerView("default");
      return;
    }

    if (activeTab === "monthly") {
      setIsOpen(false);
      return;
    }

    setPickerView("default");
  };

  return (
    <div className="relative inline-flex items-center">
      {/* Outer Stepper Pill */}
      <div
        ref={triggerRef}
        className="flex items-center gap-1 text-xs font-semibold text-base-content bg-base-100 border border-base-300 rounded-xl px-2 py-1 shadow-2xs select-none"
      >
        <button
          onClick={onPrev}
          aria-label="Previous timeframe"
          className="text-base-content/60 hover:text-base-content hover:bg-base-200 p-1 rounded-md transition cursor-pointer"
          type="button"
          title="Previous"
        >
          <ChevronLeft size={14} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={handleToggleOpen}
          className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg hover:bg-base-200 font-bold text-base-content transition cursor-pointer"
          title="Click to select period"
        >
          <span className="min-w-[118px] text-center truncate">
            {displayLabel}
          </span>
          <ChevronDown
            size={13}
            className={`transition-transform duration-200 text-base-content/50 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        <button
          onClick={onNext}
          aria-label="Next timeframe"
          className="text-base-content/60 hover:text-base-content hover:bg-base-200 p-1 rounded-md transition cursor-pointer"
          type="button"
          title="Next"
        >
          <ChevronRight size={14} strokeWidth={2.5} />
        </button>
      </div>

      {/* Today Shortcut Pill */}
      {viewMode === "daily" &&
        selectedDate &&
        selectedDate !== todayStr &&
        onToday && (
          <button
            type="button"
            onClick={onToday}
            className="ml-2 text-[11px] font-bold px-2.5 py-1 rounded-lg text-primary bg-primary/10 hover:bg-primary/15 border border-primary/25 transition cursor-pointer shadow-2xs"
            title="Jump to today"
          >
            Today
          </button>
        )}

      {/* Popover Calendar Container */}
      {isOpen && (
        <div
          ref={popoverRef}
          className="absolute left-0 top-[115%] z-50 p-4 sm:p-5 rounded-3xl bg-base-100 text-base-content border border-base-300 shadow-2xl select-none w-[330px] sm:w-[376px]"
        >
          <div className="w-10 h-1 bg-base-300 rounded-full mx-auto mb-3" />

          <div className="flex items-center justify-between mb-3">
            <h3 className="font-extrabold text-[15px] text-base-content tracking-tight">
              Select Period
            </h3>
            {onToday && (
              <button
                type="button"
                onClick={() => {
                  onToday();
                  setIsOpen(false);
                }}
                className="text-[11px] font-bold px-2 py-0.5 rounded-md text-primary hover:bg-primary/10 transition cursor-pointer"
              >
                Today
              </button>
            )}
          </div>

          {/* 3-Tab Segmented Selector */}
          <div className="grid grid-cols-3 gap-1.5 mb-4 p-1 bg-base-200 rounded-2xl">
            <button
              type="button"
              onClick={() => handleTabSelect("daily")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "daily"
                  ? "bg-base-100 text-primary shadow-xs"
                  : "text-base-content/60 hover:text-base-content"
              }`}
            >
              <Calendar size={14} />
              <span>Daily</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSelect("weekly")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "weekly"
                  ? "bg-base-100 text-primary shadow-xs"
                  : "text-base-content/60 hover:text-base-content"
              }`}
            >
              <AlignJustify size={14} />
              <span>Weekly</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSelect("monthly")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "monthly"
                  ? "bg-base-100 text-primary shadow-xs"
                  : "text-base-content/60 hover:text-base-content"
              }`}
            >
              <SlidersHorizontal size={14} />
              <span>Monthly</span>
            </button>
          </div>

          {/* Weekly Mode */}
          {activeTab === "weekly" && (
            <div>
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-base-200">
                <button
                  type="button"
                  onClick={handleNavPrev}
                  className="w-8 h-8 rounded-xl border border-base-300 flex items-center justify-center text-base-content/70 hover:bg-base-200 transition cursor-pointer"
                  title="Previous month"
                >
                  <ChevronLeft size={15} strokeWidth={2.5} />
                </button>
                <span className="font-extrabold text-sm text-base-content">
                  {MONTH_NAMES[navMonth - 1]} {navYear}
                </span>
                <button
                  type="button"
                  onClick={handleNavNext}
                  className="w-8 h-8 rounded-xl border border-base-300 flex items-center justify-center text-base-content/70 hover:bg-base-200 transition cursor-pointer"
                  title="Next month"
                >
                  <ChevronRight size={15} strokeWidth={2.5} />
                </button>
              </div>

              <div className="mb-2">
                <span className="font-bold text-[11px] text-base-content/60 uppercase tracking-wider">
                  {MONTH_NAMES[navMonth - 1]} {navYear}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center mb-3">
                {primaryWeeks.map((week) => {
                  const isSelected = weekStartDate === week.startStr;
                  return (
                    <button
                      key={week.id}
                      type="button"
                      onClick={() => handleWeekSelect(week)}
                      className={`p-2 rounded-xl text-center transition cursor-pointer ${
                        isSelected
                          ? "bg-primary/10 border-2 border-primary shadow-xs"
                          : "hover:bg-base-200 border border-base-300/70"
                      }`}
                    >
                      <p
                        className={`text-[12.5px] font-extrabold leading-tight ${
                          isSelected ? "text-primary" : "text-base-content"
                        }`}
                      >
                        {week.displayRange}
                      </p>
                      <p className="text-[10px] font-medium text-base-content/50 mt-1">
                        {week.weekLabel}
                      </p>
                      {week.crossMonth && (
                        <p className="text-[9.5px] font-semibold text-primary mt-0.5">
                          {week.crossMonth}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-base-200 my-3" />

              <div className="mb-2">
                <span className="font-bold text-[11px] text-base-content/60 uppercase tracking-wider">
                  {nextMonthData.name} {nextMonthData.year}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {nextMonthData.weeks.slice(0, 4).map((week) => {
                  const isSelected = weekStartDate === week.startStr;
                  return (
                    <button
                      key={week.id}
                      type="button"
                      onClick={() => handleWeekSelect(week)}
                      className={`p-2 rounded-xl text-center transition cursor-pointer ${
                        isSelected
                          ? "bg-primary/10 border-2 border-primary shadow-xs"
                          : "hover:bg-base-200 border border-base-300/70"
                      }`}
                    >
                      <p
                        className={`text-[12.5px] font-extrabold leading-tight ${
                          isSelected ? "text-primary" : "text-base-content"
                        }`}
                      >
                        {week.displayRange}
                      </p>
                      <p className="text-[10px] font-medium text-base-content/50 mt-1">
                        {week.weekLabel}
                      </p>
                      {week.crossMonth && (
                        <p className="text-[9.5px] font-semibold text-primary mt-0.5">
                          {week.crossMonth}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Daily Mode */}
          {activeTab === "daily" && (
            <div>
              <div className="flex items-center justify-between pb-3 mb-2.5 border-b border-base-200">
                <button
                  type="button"
                  onClick={handleNavPrev}
                  className="w-8 h-8 rounded-xl border border-base-300 flex items-center justify-center text-base-content/70 hover:bg-base-200 transition cursor-pointer"
                  title="Previous"
                >
                  <ChevronLeft size={15} strokeWidth={2.5} />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPickerView((prev) =>
                      prev === "default" ? "months" : "default"
                    )
                  }
                  className="inline-flex items-center gap-1 font-bold text-sm text-base-content hover:text-primary transition cursor-pointer px-2 py-1 rounded-lg hover:bg-base-200"
                  title="Toggle month/year view"
                >
                  <span>
                    {pickerView === "default"
                      ? `${MONTH_NAMES[navMonth - 1]} ${navYear}`
                      : `${navYear}`}
                  </span>
                  <ChevronDown size={14} className="text-base-content/50" />
                </button>

                <button
                  type="button"
                  onClick={handleNavNext}
                  className="w-8 h-8 rounded-xl border border-base-300 flex items-center justify-center text-base-content/70 hover:bg-base-200 transition cursor-pointer"
                  title="Next"
                >
                  <ChevronRight size={15} strokeWidth={2.5} />
                </button>
              </div>

              {pickerView === "default" && (
                <div>
                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-base-content/50 mb-1.5">
                    {WEEKDAY_NAMES.map((name) => (
                      <div
                        key={name}
                        className={`py-1 ${
                          name === "Su"
                            ? "text-rose-600 font-bold"
                            : name === "Sa"
                            ? "text-sky-600 font-bold"
                            : ""
                        }`}
                      >
                        {name}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-xs">
                    {calendarDays.map((dObj, idx) => {
                      const isSelected = selectedDate === dObj.dateStr;
                      const isToday = dObj.dateStr === todayStr;
                      const isSunday = idx % 7 === 6;
                      const isSaturday = idx % 7 === 5;

                      return (
                        <button
                          key={`${dObj.dateStr}-${idx}`}
                          type="button"
                          onClick={() => handleDaySelect(dObj)}
                          className={`w-8 h-8 mx-auto rounded-full flex flex-col items-center justify-center text-xs transition cursor-pointer relative ${
                            isSelected
                              ? "bg-primary text-primary-content font-bold shadow-xs scale-105"
                              : dObj.isCurrentMonth
                              ? isToday
                                ? "font-bold text-primary hover:bg-base-200"
                                : isSunday
                                ? "text-rose-600 font-bold hover:bg-rose-500/10"
                                : isSaturday
                                ? "text-sky-600 font-bold hover:bg-sky-500/10"
                                : "text-base-content hover:bg-base-200"
                              : isSunday
                              ? "text-rose-400/50 hover:bg-rose-500/5"
                              : isSaturday
                              ? "text-sky-400/50 hover:bg-sky-500/5"
                              : "text-base-content/35 hover:bg-base-200/60"
                          }`}
                        >
                          <span>{dObj.day}</span>
                          {isToday && !isSelected && (
                            <span className="w-1 h-1 rounded-full bg-primary absolute bottom-1" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {pickerView === "months" && (
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {MONTH_SHORT.map((mShort, idx) => {
                    const isSelected = navMonth === idx + 1;
                    return (
                      <button
                        key={mShort}
                        type="button"
                        onClick={() => handleMonthSelect(idx)}
                        className={`py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                          isSelected
                            ? "bg-primary text-primary-content shadow-xs"
                            : "text-base-content/80 hover:bg-base-200"
                        }`}
                      >
                        {mShort}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Monthly Mode */}
          {activeTab === "monthly" && (
            <div>
              <div className="flex items-center justify-between pb-3 mb-2.5 border-b border-base-200">
                <button
                  type="button"
                  onClick={handleNavPrev}
                  className="w-8 h-8 rounded-xl border border-base-300 flex items-center justify-center text-base-content/70 hover:bg-base-200 transition cursor-pointer"
                  title="Previous year"
                >
                  <ChevronLeft size={15} strokeWidth={2.5} />
                </button>

                <span className="font-extrabold text-sm text-base-content">
                  {navYear}
                </span>

                <button
                  type="button"
                  onClick={handleNavNext}
                  className="w-8 h-8 rounded-xl border border-base-300 flex items-center justify-center text-base-content/70 hover:bg-base-200 transition cursor-pointer"
                  title="Next year"
                >
                  <ChevronRight size={15} strokeWidth={2.5} />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-1">
                {MONTH_SHORT.map((mShort, idx) => {
                  const isSelected = navMonth === idx + 1;
                  const isCurrentMonth =
                    new Date().getMonth() === idx &&
                    new Date().getFullYear() === navYear;

                  return (
                    <button
                      key={mShort}
                      type="button"
                      onClick={() => handleMonthSelect(idx)}
                      className={`py-3 rounded-xl font-extrabold text-xs transition cursor-pointer ${
                        isSelected
                          ? "bg-primary text-primary-content shadow-xs"
                          : isCurrentMonth
                          ? "text-primary font-black hover:bg-base-200 border border-primary/30"
                          : "text-base-content/80 hover:bg-base-200"
                      }`}
                    >
                      {mShort}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
