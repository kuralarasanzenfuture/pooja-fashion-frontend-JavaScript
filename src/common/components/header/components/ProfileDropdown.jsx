import { useState, useRef, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { selectCurrentUser, selectAuth } from "../../../../redux/selectors/authSelectors.js";
import { logoutUser } from "../../../../redux/auth/authSlice.js";
import { ROUTES } from "../../../../constants/routes.js";
import appConfig from "../../../../config/appConfig.js";
import { resolveMediaAssetUrl } from "../../../utils/assetUrl.js";
import ProfileMenuContent from "./ProfileMenuContent.jsx";

export default function ProfileDropdown() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentUser = useSelector(selectCurrentUser);
  const authState = useSelector(selectAuth);

  const displayName =
    currentUser?.displayName ||
    currentUser?.name ||
    currentUser?.fullName ||
    currentUser?.username ||
    "Staff User";
  const userRole =
    currentUser?.roleName ||
    currentUser?.roleCode ||
    currentUser?.role ||
    "USER";
  const storeName =
    currentUser?.companyName ||
    currentUser?.storeName ||
    appConfig.name;
  const avatarSrc =
    resolveMediaAssetUrl(
      currentUser?.profileImageUrl ||
        currentUser?.profile_image_url ||
        currentUser?.avatarUrl
    ) || "/images/pooja-fashion-logo.jpg";

  // Close dropdown on click outside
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

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div
      ref={dropdownRef}
      className={`dropdown dropdown-bottom dropdown-end ${
        isOpen ? "dropdown-open" : ""
      } relative inline-block text-left`}
    >
      {/* Profile Trigger Button */}
      <button
        type="button"
        role="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={`h-9 sm:h-10 pl-1 sm:pl-1.5 pr-1.5 sm:pr-2.5 rounded-xl border flex items-center gap-2 sm:gap-2.5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer select-none active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 group ${
          isOpen
            ? "bg-primary/10 border-primary/40 ring-2 ring-primary/15 shadow-xs"
            : "bg-base-100/90 hover:bg-base-200/75 border-base-300/80 hover:border-base-content/15 shadow-[0_1px_2px_color-mix(in_oklab,var(--color-base-content)_5%,transparent)]"
        }`}
      >
        <div className="relative shrink-0">
          <div className="w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg bg-base-200 ring-1 ring-base-content/10 overflow-hidden flex items-center justify-center text-[11px] font-bold uppercase shadow-2xs group-hover:scale-[1.03] transition-transform duration-200">
            <img
              key={avatarSrc}
              src={avatarSrc}
              alt={displayName}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                if (e.currentTarget.nextElementSibling) {
                  e.currentTarget.nextElementSibling.style.display = "flex";
                }
              }}
            />
            <span className="hidden w-full h-full items-center justify-center bg-primary text-primary-content font-bold text-[11px]">
              {displayName.slice(0, 2)}
            </span>
          </div>
          <span
            className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-base-100 shadow-[0_0_6px_rgba(16,185,129,0.5)]"
            title="Online & Cookie Authenticated"
          />
        </div>

        <div className="hidden md:flex flex-col text-left leading-none">
          <span className="text-xs font-semibold tracking-[-0.01em] text-base-content group-hover:text-primary transition-colors truncate max-w-[120px]">
            {displayName}
          </span>
          <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-base-content/55">
            <ShieldCheck className="w-2.5 h-2.5 text-primary/85 stroke-[2]" /> {userRole}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-base-content/45 group-hover:text-base-content/80 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      {/* DaisyUI Dropdown Content */}
      {isOpen && (
        <div className="dropdown-content absolute right-0 top-full mt-2.5 z-50 origin-top-right">
          <ProfileMenuContent
            user={currentUser}
            session={authState?.session}
            displayName={displayName}
            userRole={userRole}
            storeName={storeName}
            onLogout={handleLogout}
            onClose={() => setIsOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
