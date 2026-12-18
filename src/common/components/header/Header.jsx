import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import ThemeSwitcher from "../ThemeSwitcher.jsx";
import { selectCurrentUser } from "../../../redux/selectors/authSelectors.js";
import { ROUTES } from "../../../constants/routes.js";
import appConfig from "../../../config/appConfig.js";
import {
  HeaderBrand,
  HeaderNotifications,
  ProfileDropdown,
  SearchModal,
} from "./components/index.js";

export default function Header({
  mobileMenuOpen,
  onToggleMobileMenu,
}) {
  const currentUser = useSelector(selectCurrentUser);
  const { pathname } = useLocation();
  const storeName = currentUser?.storeName || appConfig.name;
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const isPosActive =
    pathname === ROUTES.BILLING || pathname === ROUTES.POS;

  // Global keyboard shortcut: Cmd+K / Ctrl+K opens search palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 bg-base-100/85 text-base-content backdrop-blur-xl border-b border-base-300/70 shadow-[0_1px_3px_color-mix(in_oklab,var(--color-base-content)_4%,transparent),0_8px_24px_-12px_color-mix(in_oklab,var(--color-base-content)_8%,transparent)] shrink-0 transition-colors duration-200">
        <div className="px-3 sm:px-6 lg:px-8 h-16 sm:h-[70px] lg:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand & Mobile Hamburger */}
          <HeaderBrand
            mobileMenuOpen={mobileMenuOpen}
            onToggleMobileMenu={onToggleMobileMenu}
            storeName={storeName}
          />

          {/* Center: Luxury Omni-Search Command Bar (Desktop & Tablet) */}
          <div className="hidden md:flex items-center flex-1 max-w-xs lg:max-w-md mx-2 lg:mx-4">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="w-full h-9 sm:h-10 flex items-center justify-between gap-2 px-3.5 rounded-xl bg-base-200/45 hover:bg-base-200/80 border border-base-300/80 hover:border-base-content/15 text-base-content/60 hover:text-base-content transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] text-xs shadow-[inset_0_1px_2px_color-mix(in_oklab,var(--color-base-content)_4%,transparent)] group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-1 focus-visible:ring-offset-base-100"
              aria-label="Open search dialog"
              title="Search (⌘K)"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Search className="w-3.5 h-3.5 text-base-content/45 group-hover:text-primary transition-colors duration-200 shrink-0 stroke-[1.9]" />
                <span className="text-base-content/65 group-hover:text-base-content/90 font-medium truncate hidden lg:inline transition-colors">
                  Search lehengas, silk sarees, invoices...
                </span>
                <span className="text-base-content/65 group-hover:text-base-content/90 font-medium truncate lg:hidden transition-colors">
                  Search catalog, bills...
                </span>
              </div>
              <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-base-100 text-base-content/60 rounded-md border border-base-300/90 shadow-[0_1px_0_var(--color-base-300)] shrink-0">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Mobile Search Trigger Icon */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="md:hidden h-9 w-9 rounded-xl flex items-center justify-center bg-base-100/90 hover:bg-base-200/75 text-base-content/75 hover:text-base-content border border-base-300/80 hover:border-base-content/15 shadow-[0_1px_2px_color-mix(in_oklab,var(--color-base-content)_5%,transparent)] active:scale-[0.97] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
              aria-label="Open search"
              title="Search (⌘K)"
            >
              <Search className="w-4 h-4 stroke-[1.85]" />
            </button>

            {/* Primary POS Action CTA */}
            <Link
              to={ROUTES.BILLING}
              className={`pf-pos-cta-btn text-primary-content hidden sm:inline-flex items-center gap-2 h-9 sm:h-10 px-4 text-xs font-semibold tracking-[-0.01em] cursor-pointer group focus-visible:outline-2 focus-visible:outline-primary/55 focus-visible:outline-offset-2 ${
                isPosActive ? "outline-2 outline-primary/35 outline-offset-2" : ""
              }`}
            >
              <Plus className="w-4 h-4 stroke-[2.2] relative z-10 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-90" />
              <span className="relative z-10 whitespace-nowrap">New POS Bill</span>
            </Link>

            <div className="hidden sm:block h-5 w-px bg-base-300/75 mx-0.5" aria-hidden="true" />

            {/* Workspace Utilities: Theme & Alerts */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <ThemeSwitcher />
              <HeaderNotifications />
            </div>

            <div className="hidden sm:block h-5 w-px bg-base-300/75 mx-0.5" aria-hidden="true" />

            {/* Profile Dropdown with User Details & Logout */}
            <ProfileDropdown />
          </div>
        </div>
      </header>

      {/* Global Responsive Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </>
  );
}

