import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { toggleSidebar } from "../../../../redux/ui/uiSlice.js";
import { ROUTES } from "../../../../constants/routes.js";
import appConfig from "../../../../config/appConfig.js";
import brandLogo from "../images/pooja-header-brand.png";

export default function HeaderBrand({
  mobileMenuOpen,
  onToggleMobileMenu,
  storeName,
}) {
  const dispatch = useDispatch();

  const handleToggle = () => {
    // If mobile/tablet, toggle the slide-over drawer
    if (window.innerWidth < 1024) {
      if (onToggleMobileMenu) onToggleMobileMenu();
    } else {
      // If desktop, toggle sidebar collapse/expand
      dispatch(toggleSidebar());
    }
  };

  const displaySubtitle =
    storeName && storeName !== appConfig.name
      ? storeName
      : "Main Boutique";

  return (
    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
      {/* Universal Navigation Toggle Button (Instant 60fps response) */}
      <button
        type="button"
        onClick={handleToggle}
        className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-base-100/90 hover:bg-base-200/75 text-base-content/75 hover:text-base-content active:scale-[0.97] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer border border-base-300/80 hover:border-base-content/15 shadow-[0_1px_2px_color-mix(in_oklab,var(--color-base-content)_5%,transparent)] group flex items-center justify-center shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
        aria-label="Toggle navigation menu"
        title="Toggle sidebar menu"
      >
        <div className="relative w-4.5 h-4.5 flex items-center justify-center pointer-events-none">
          <Menu
            className={`w-4.5 h-4.5 stroke-[1.9] transition-all duration-200 ease-out ${
              mobileMenuOpen
                ? "rotate-90 scale-0 opacity-0"
                : "rotate-0 scale-100 opacity-100 group-hover:scale-105"
            }`}
          />
          <X
            className={`w-4.5 h-4.5 stroke-[1.9] absolute inset-0 transition-all duration-200 ease-out ${
              mobileMenuOpen
                ? "rotate-0 scale-100 opacity-100"
                : "-rotate-90 scale-0 opacity-0"
            }`}
          />
        </div>
      </button>

      {/* Luxury Brand Logo & Store Name */}
      <Link to={ROUTES.DASHBOARD} className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
        <div className="shrink-0 flex items-center">
          <img
            src={brandLogo}
            alt="Pooja Fashion & Textiles logo"
            draggable={false}
            loading="eager"
            decoding="async"
            className="h-11 sm:h-13 md:h-14 w-auto object-contain select-none transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] filter drop-shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
          />
        </div>

        <div className="flex flex-col shrink-0">
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-bold text-base-content tracking-[-0.02em] text-sm sm:text-base md:text-[17px] leading-none font-display group-hover:text-primary transition-colors whitespace-nowrap">
              {appConfig.name}
            </span>
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-md bg-amber-500/12 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-[9px] font-bold uppercase tracking-[0.14em] font-mono">
              LUXE
            </span>
          </div>

          <div className="flex items-center gap-1.5 mt-1 whitespace-nowrap">
            <span className="text-[11px] text-primary/90 font-semibold tracking-wide whitespace-nowrap">
              {displaySubtitle}
            </span>
            <span className="w-1 h-1 rounded-full bg-base-content/20 hidden sm:inline-block" />
            <span className="text-[10px] text-base-content/50 font-mono hidden sm:inline-block">
              POS Terminal
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
