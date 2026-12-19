import { useState } from "react";
import {
  EMPLOYMENT_STATUS_META,
  getEmployeeInitials,
  resolveEmployeeAssetUrl,
} from "../../shared/utils/employeeHelper.js";

export default function EmployeeAvatar({
  employee = {},
  size = "md",
  showStatusDot = false,
  className = "",
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = resolveEmployeeAssetUrl(employee.profile_image_url);
  const initials = getEmployeeInitials(employee);
  const statusMeta =
    EMPLOYMENT_STATUS_META[employee.employment_status] || EMPLOYMENT_STATUS_META.active;

  const sizeClass =
    size === "xl"
      ? "w-20 h-20 text-xl rounded-2xl"
      : size === "lg"
      ? "w-14 h-14 text-base rounded-2xl"
      : size === "sm"
      ? "w-8 h-8 text-[11px] rounded-lg"
      : "w-10 h-10 text-xs rounded-xl";

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {src && !imgFailed ? (
        <img
          src={src}
          alt={employee.full_name || "Employee"}
          onError={() => setImgFailed(true)}
          className={`${sizeClass} object-cover border border-base-300 bg-base-200 shadow-2xs`}
        />
      ) : (
        <div
          className={`${sizeClass} bg-primary/12 text-primary border border-primary/25 font-black flex items-center justify-center select-none`}
        >
          {initials}
        </div>
      )}

      {showStatusDot && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-base-100 ${statusMeta.dot}`}
          title={statusMeta.label}
        />
      )}
    </div>
  );
}
