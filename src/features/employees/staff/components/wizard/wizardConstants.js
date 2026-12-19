import {
  User,
  Briefcase,
  ShieldAlert,
  MapPin,
  FileText,
} from "lucide-react";

export const EMPLOYEE_WIZARD_STEPS = [
  { id: 1, label: "Personal", subtitle: "Identity & Profile", icon: User },
  { id: 2, label: "Work & Branch", subtitle: "Role & Store Assignment", icon: Briefcase },
  { id: 3, label: "Emergency & Bank", subtitle: "Contacts & Salary A/C", icon: ShieldAlert },
  { id: 4, label: "Addresses", subtitle: "Current & Permanent", icon: MapPin },
  { id: 5, label: "Documents", subtitle: "KYC Uploads & Review", icon: FileText },
];

export const WIZARD_ANIMATION_CSS = `
  @keyframes empPopIn {
    from { opacity: 0; transform: scale(0.92); }
    to { opacity: 1; transform: scale(1); }
  }
  @keyframes empShake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-3px); }
    75% { transform: translateX(3px); }
  }
  @keyframes empSlideRight {
    from { opacity: 0; transform: translateX(24px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes empSlideLeft {
    from { opacity: 0; transform: translateX(-24px); }
    to { opacity: 1; transform: translateX(0); }
  }
`;

export function wizardInputClass(hasError, extra = "") {
  return `w-full rounded-xl border bg-base-100 px-3.5 py-2.5 text-xs sm:text-sm text-base-content placeholder:text-base-content/40 outline-none transition-all duration-200 focus:ring-4 ${
    hasError
      ? "border-rose-400 focus:border-rose-500 ring-rose-500/15 focus:ring-rose-500/15"
      : "border-base-300 focus:border-primary focus:ring-primary/15 hover:border-base-content/25"
  } ${extra}`;
}
