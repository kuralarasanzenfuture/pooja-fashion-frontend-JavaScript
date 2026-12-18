import { useState, useRef, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setTheme } from "../../redux/ui/uiSlice.js";
import { DAISYUI_THEMES } from "../../constants/themes.js";
import {
  Palette,
  ChevronDown,
  Check,
  Search,
  Sun,
  Moon,
  Sparkles,
  X,
} from "lucide-react";

const LIGHT_THEME_COUNT = DAISYUI_THEMES.filter((t) => t.type === "light").length;
const DARK_THEME_COUNT = DAISYUI_THEMES.filter((t) => t.type === "dark").length;

export default function ThemeSwitcher({ className = "" }) {
  const dispatch = useDispatch();
  const currentTheme = useSelector((state) => state.ui?.theme) || "light";
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all"); // 'all' | 'light' | 'dark'
  const dropdownRef = useRef(null);

  const activeTheme = useMemo(() => {
    return DAISYUI_THEMES.find((t) => t.id === currentTheme) || DAISYUI_THEMES[0];
  }, [currentTheme]);

  // Click outside & Escape key listeners
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectTheme = (themeId) => {
    dispatch(setTheme(themeId));
    setIsOpen(false);
  };

  const filteredThemes = useMemo(() => {
    return DAISYUI_THEMES.filter((theme) => {
      const matchesSearch =
        theme.name.toLowerCase().includes(search.toLowerCase()) ||
        theme.desc.toLowerCase().includes(search.toLowerCase()) ||
        theme.id.toLowerCase().includes(search.toLowerCase());
      const matchesType =
        filterType === "all" ? true : theme.type === filterType;
      return matchesSearch && matchesType;
    });
  }, [search, filterType]);

  return (
    <div
      ref={dropdownRef}
      className={`dropdown dropdown-bottom dropdown-end ${
        isOpen ? "dropdown-open" : ""
      } relative inline-block text-left ${className}`}
    >
      {/* Dropdown Trigger */}
      <button
        type="button"
        role="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border flex items-center gap-2 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer select-none active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 group ${
          isOpen
            ? "bg-base-200/80 border-primary/45 ring-2 ring-primary/15 text-base-content shadow-xs"
            : "bg-base-100/90 hover:bg-base-200/75 border-base-300/80 hover:border-base-content/15 text-base-content shadow-[0_1px_2px_color-mix(in_oklab,var(--color-base-content)_5%,transparent)]"
        }`}
        title={`Theme: ${activeTheme.name}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {/* 2x2 Precision Theme Swatch Mosaic */}
        <span
          className="w-4 h-4 rounded-[5px] grid grid-cols-2 grid-rows-2 overflow-hidden ring-1 ring-base-content/15 shrink-0 transition-transform duration-200 group-hover:scale-105"
          aria-hidden="true"
        >
          {activeTheme.colors.slice(0, 4).map((col, idx) => (
            <span key={idx} style={{ backgroundColor: col }} />
          ))}
        </span>

        <span className="hidden sm:inline text-xs font-semibold capitalize tracking-[-0.01em] text-base-content/90">
          {activeTheme.name}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-base-content/45 group-hover:text-base-content/80 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      {/* Dropdown Content */}
      {isOpen && (
        <div
          className="dropdown-content z-50 mt-2.5 w-80 sm:w-96 rounded-2xl bg-base-100/95 backdrop-blur-xl text-base-content border border-base-300/90 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150"
          style={{ maxHeight: "calc(100vh - 100px)" }}
        >
          {/* Header */}
          <div className="p-3.5 border-b border-base-200/90 bg-base-200/45">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-primary stroke-[1.9]" />
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-base-content/75">
                  Theme Studio
                </span>
                <span className="text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {DAISYUI_THEMES.length}
                </span>
              </div>
              <span className="text-[11px] font-medium text-base-content/55">
                Active: <strong className="text-primary capitalize font-semibold">{activeTheme.name}</strong>
              </span>
            </div>

            {/* Live Search */}
            <div className="relative mb-2.5">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search themes (e.g. dark, luxury, cupcake)..."
                className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300/90 placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                autoFocus
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5">
              {[
                { id: "all", label: "All", icon: Sparkles, count: DAISYUI_THEMES.length },
                { id: "light", label: "Light", icon: Sun, count: LIGHT_THEME_COUNT },
                { id: "dark", label: "Dark", icon: Moon, count: DARK_THEME_COUNT },
              ].map((pill) => {
                const Icon = pill.icon;
                const isSelected = filterType === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setFilterType(pill.id)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-primary text-primary-content shadow-xs"
                        : "bg-base-100 hover:bg-base-200 text-base-content/70 border border-base-300"
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{pill.label}</span>
                    <span
                      className={`text-[9px] px-1 py-0.2 rounded-full ${
                        isSelected
                          ? "bg-primary-content/20 text-primary-content"
                          : "bg-base-300 text-base-content/60"
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme List Grid */}
          <div className="max-h-72 sm:max-h-80 overflow-y-auto p-2.5 space-y-1.5 scrollbar-thin">
            {filteredThemes.length === 0 ? (
              <div className="text-center py-8 text-base-content/50">
                <Palette className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-xs font-medium">No themes match "{search}"</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilterType("all");
                  }}
                  className="mt-2 text-[11px] text-primary hover:underline font-bold"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filteredThemes.map((theme) => {
                  const isSelected = theme.id === currentTheme;

                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => handleSelectTheme(theme.id)}
                      data-theme={theme.id}
                      className={`group w-full text-left p-2 rounded-xl border text-base-content bg-base-100 transition-all cursor-pointer relative overflow-hidden select-none ${
                        isSelected
                          ? "border-primary ring-2 ring-primary/30 shadow-sm"
                          : "border-base-200 hover:border-primary/50 hover:shadow-xs"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold capitalize truncate">
                            {theme.name}
                          </span>
                          {theme.type === "dark" ? (
                            <Moon className="w-2.5 h-2.5 text-base-content/40 shrink-0" />
                          ) : (
                            <Sun className="w-2.5 h-2.5 text-base-content/40 shrink-0" />
                          )}
                        </div>

                        {isSelected && (
                          <span className="flex items-center justify-center w-4 h-4 rounded-full bg-primary text-primary-content shrink-0">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>

                      {/* 4-Color Swatch Bar previewing primary, secondary, accent, neutral */}
                      <div className="flex items-center gap-1">
                        <span className="h-4 flex-1 rounded-xs bg-primary" title="Primary" />
                        <span className="h-4 flex-1 rounded-xs bg-secondary" title="Secondary" />
                        <span className="h-4 flex-1 rounded-xs bg-accent" title="Accent" />
                        <span className="h-4 flex-1 rounded-xs bg-neutral" title="Neutral" />
                      </div>

                      <p className="text-[10px] text-base-content/60 mt-1 truncate">
                        {theme.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer Quick Reset */}
          <div className="p-2.5 border-t border-base-200 bg-base-200/40 flex items-center justify-between">
            <span className="text-[10px] text-base-content/50">
              DaisyUI v5 • Tailwind CSS v4
            </span>
            <button
              type="button"
              onClick={() => handleSelectTheme("light")}
              className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
            >
              Reset to Light
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
