import { useMemo, useRef, useState } from "react";
import {
  Camera,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Building,
  RefreshCw,
} from "lucide-react";
import { CompanySelect } from "../../../../company/components/index.js";
import { TypedDatePicker } from "../../../../../common/components/ui/date/index.js";
import FormSelect from "../../../../product-masters/products/components/FormSelect.jsx";
import { useUsers } from "../../../../users/hooks/useUsers.js";
import * as employeeService from "../../services/employeeService.js";
import {
  BLOOD_GROUPS,
  EMPLOYEE_GENDERS,
  EMPLOYEE_GENDER_LABELS,
  calculateAgeFromDob,
  extractList,
  sanitizeDigits,
} from "../../../shared/utils/employeeHelper.js";
import { WizardField } from "./WizardShared.jsx";
import { wizardInputClass } from "./wizardConstants.js";

export default function WizardStepPersonal({
  data,
  errors,
  isEdit,
  canSelectCompany,
  userCompanyName,
  employeeId = null,
  onFieldChange,
  onBatchChange,
  onPhotoChange,
  onRemovePhoto,
}) {
  const fileRef = useRef(null);
  const [codeCheckState, setCodeCheckState] = useState(null);

  const targetCompanyId = data.company_id || "";
  const { data: usersResp } = useUsers(
    {
      limit: 100,
      ...(targetCompanyId ? { company_id: Number(targetCompanyId) } : {}),
    },
    { enabled: Boolean(targetCompanyId) || !canSelectCompany }
  );
  const users = useMemo(() => extractList(usersResp, ["users"]), [usersResp]);
  const userOptions = useMemo(
    () => [
      { value: "", label: "No System Login Linked", sub: "Attendance / Payroll profile only" },
      ...users.map((u) => ({
        value: String(u.id),
        label: u.username || u.email || `User #${u.id}`,
        sub: [u.role_name || u.roleName || u.role, u.email].filter(Boolean).join(" • "),
      })),
    ],
    [users]
  );

  const ageDisplay = useMemo(() => calculateAgeFromDob(data.date_of_birth), [data.date_of_birth]);

  const handleCheckCode = async () => {
    const clean = String(data.employee_code || "").trim().toUpperCase();
    if (!clean || !targetCompanyId) return;
    setCodeCheckState("checking");
    try {
      const res = await employeeService.checkEmployeeCode({
        company_id: Number(targetCompanyId),
        employee_code: clean,
        ...(isEdit && employeeId ? { exclude_id: Number(employeeId) } : {}),
      });
      const result = res?.data || res;
      setCodeCheckState(result?.exists ? "taken" : "available");
    } catch {
      setCodeCheckState(null);
    }
  };

  const genderOptions = EMPLOYEE_GENDERS.map((g) => ({
    value: g,
    label: EMPLOYEE_GENDER_LABELS[g] || g,
  }));

  const bloodGroupOptions = [
    { value: "", label: "Select Blood Group" },
    ...BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg })),
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Identity & Company Sidebar */}
      <div className="lg:col-span-4 space-y-4">
        <div className="p-4 rounded-2xl border border-base-300 bg-base-200/35 flex flex-col items-center text-center gap-2.5">
          <label htmlFor="emp-wizard-photo" className="cursor-pointer group relative">
            <div
              className={`w-24 h-24 rounded-full overflow-hidden border-[3px] flex items-center justify-center bg-primary/8 shadow-sm transition-all duration-300 group-hover:shadow-md group-hover:scale-[1.03] ${
                errors.photo ? "border-rose-400" : "border-primary/70"
              }`}
            >
              {data.photoPreview ? (
                <img
                  src={data.photoPreview}
                  alt="Employee photo preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center text-primary px-2">
                  <Camera size={20} className="mx-auto mb-1" />
                  <span className="text-[10px] font-bold block leading-tight">Upload Photo</span>
                </div>
              )}
            </div>
          </label>
          <input
            id="emp-wizard-photo"
            ref={fileRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onPhotoChange?.(file);
              e.target.value = "";
            }}
          />
          <div>
            <p className="text-xs font-bold text-base-content">Staff Profile Photo</p>
            <p className="text-[11px] text-base-content/50 mt-0.5">
              JPG, PNG or WebP (max 5 MB)
            </p>
          </div>
          {data.photoPreview && (
            <button
              type="button"
              onClick={onRemovePhoto}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> Remove Photo
            </button>
          )}
          {errors.photo && (
            <p className="text-[11px] font-medium text-rose-500">{errors.photo}</p>
          )}
        </div>

        {!isEdit && canSelectCompany ? (
          <CompanySelect
            value={data.company_id}
            onChange={(val) => onFieldChange("company_id", val ? String(val) : "")}
            required={true}
            error={errors.company_id}
            label="Target Company"
            placeholder="-- Select Company --"
          />
        ) : (
          <div className="p-3.5 rounded-2xl bg-base-200/45 border border-base-300 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Building className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
                  Company Entity
                </span>
                <span className="text-xs font-bold text-base-content truncate block">
                  {userCompanyName ||
                    (data.company_id ? `Company #${data.company_id}` : "Assigned Company")}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
              {isEdit ? "Locked" : "Auto"}
            </span>
          </div>
        )}
      </div>

      {/* Right Personal Form Grid */}
      <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-3.5">
        <WizardField label="First Name" required error={errors.first_name}>
          <input
            type="text"
            className={wizardInputClass(errors.first_name)}
            placeholder="e.g. Karthik"
            maxLength={100}
            value={data.first_name}
            onChange={(e) => onFieldChange("first_name", e.target.value)}
          />
        </WizardField>

        <WizardField label="Middle Name" error={errors.middle_name}>
          <input
            type="text"
            className={wizardInputClass(errors.middle_name)}
            placeholder="Optional"
            maxLength={100}
            value={data.middle_name}
            onChange={(e) => onFieldChange("middle_name", e.target.value)}
          />
        </WizardField>

        <WizardField label="Last Name" error={errors.last_name}>
          <input
            type="text"
            className={wizardInputClass(errors.last_name)}
            placeholder="e.g. Subramanian"
            maxLength={100}
            value={data.last_name}
            onChange={(e) => onFieldChange("last_name", e.target.value)}
          />
        </WizardField>

        <WizardField
          label="Employee Code"
          hint="Auto if blank"
          error={errors.employee_code}
        >
          <div className="relative flex items-center">
            <input
              type="text"
              className={wizardInputClass(
                errors.employee_code,
                "font-mono placeholder:normal-case pr-16"
              )}
              placeholder="Auto (EMP-0001)"
              maxLength={50}
              value={data.employee_code}
              onChange={(e) => {
                setCodeCheckState(null);
                onFieldChange("employee_code", e.target.value.toUpperCase());
              }}
            />
            {data.employee_code.trim() && targetCompanyId && (
              <button
                type="button"
                onClick={handleCheckCode}
                className="absolute right-1.5 px-2 py-1 rounded-lg text-[10px] font-bold bg-base-200 hover:bg-primary/15 text-base-content/75 hover:text-primary transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                {codeCheckState === "checking" ? (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                ) : codeCheckState === "available" ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-600">OK</span>
                  </>
                ) : codeCheckState === "taken" ? (
                  <>
                    <AlertCircle className="w-3 h-3 text-rose-500" />
                    <span className="text-rose-500">Taken</span>
                  </>
                ) : (
                  <span>Check</span>
                )}
              </button>
            )}
          </div>
        </WizardField>

        <WizardField label="Mobile Number" required error={errors.mobile}>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            className={wizardInputClass(errors.mobile, "font-mono tabular-nums")}
            placeholder="9876543210"
            maxLength={15}
            value={data.mobile}
            onChange={(e) => onFieldChange("mobile", sanitizeDigits(e.target.value, 15))}
          />
        </WizardField>

        <WizardField label="Alternate Mobile" error={errors.alternate_mobile}>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            className={wizardInputClass(errors.alternate_mobile, "font-mono tabular-nums")}
            placeholder="Optional backup number"
            maxLength={15}
            value={data.alternate_mobile}
            onChange={(e) => onFieldChange("alternate_mobile", sanitizeDigits(e.target.value, 15))}
          />
        </WizardField>

        <WizardField label="Email Address" error={errors.email}>
          <input
            type="email"
            className={wizardInputClass(errors.email)}
            placeholder="staff@poojafashion.in"
            maxLength={150}
            value={data.email}
            onChange={(e) => onFieldChange("email", e.target.value)}
          />
        </WizardField>

        <WizardField label="Link ERP Login User" error={errors.user_id} className="sm:col-span-2">
          <FormSelect
            value={data.user_id}
            options={userOptions}
            onChange={(val) => onFieldChange("user_id", val ? String(val) : "")}
            placeholder="-- Optional User Link --"
            searchable={true}
            searchPlaceholder="Search users..."
            size="md"
          />
        </WizardField>

        <WizardField label="Date of Birth" hint="DD/MM/YYYY" error={errors.date_of_birth}>
          <TypedDatePicker
            textValue={data.dob_text}
            isoValue={data.date_of_birth}
            max={new Date().toISOString().slice(0, 10)}
            hasError={Boolean(errors.date_of_birth)}
            placeholder="DD/MM/YYYY"
            onChange={({ text, iso }) =>
              onBatchChange?.({ dob_text: text, date_of_birth: iso }, ["date_of_birth"])
            }
          />
        </WizardField>

        <WizardField label="Auto-Calculated Age">
          <input
            type="text"
            disabled
            className={wizardInputClass(
              false,
              "bg-base-200/70 font-semibold text-base-content/65 cursor-not-allowed"
            )}
            value={ageDisplay}
            placeholder="From DOB"
          />
        </WizardField>

        <WizardField label="Gender" error={errors.gender}>
          <FormSelect
            value={data.gender}
            options={genderOptions}
            onChange={(val) => onFieldChange("gender", val || "")}
            placeholder="-- Select Gender --"
            searchable={false}
            size="md"
          />
        </WizardField>

        <WizardField label="Blood Group" error={errors.blood_group}>
          <FormSelect
            value={data.blood_group}
            options={bloodGroupOptions}
            onChange={(val) => onFieldChange("blood_group", val || "")}
            placeholder="-- Blood Group --"
            searchable={false}
            size="md"
          />
        </WizardField>
      </div>
    </div>
  );
}
