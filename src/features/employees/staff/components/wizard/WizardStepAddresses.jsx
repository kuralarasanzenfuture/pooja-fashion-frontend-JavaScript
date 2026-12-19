import { useMemo } from "react";
import { MapPin, Home, CopyCheck } from "lucide-react";
import FormSelect from "../../../../product-masters/products/components/FormSelect.jsx";
import {
  INDIAN_STATE_OPTIONS,
  getDistrictOptionsForState,
  isDistrictInState,
} from "../../../../../constants/indianLocations.js";
import { sanitizeDigits } from "../../../shared/utils/employeeHelper.js";
import { WizardField } from "./WizardShared.jsx";
import { wizardInputClass } from "./wizardConstants.js";

function withEmptyDistrictOption(options) {
  return options.length > 0 ? [{ value: "", label: "Select District" }, ...options] : [];
}

export default function WizardStepAddresses({
  data,
  errors,
  onFieldChange,
  onBatchChange,
  onToggleSameAddress,
}) {
  const same = Boolean(data.permanent_address_same_as_current);

  const permVal = (suffix) =>
    same ? data[`current_${suffix}`] : data[`permanent_${suffix}`];

  const currentDistrictOptions = useMemo(
    () =>
      withEmptyDistrictOption(
        getDistrictOptionsForState(data.current_state, data.current_district)
      ),
    [data.current_state, data.current_district]
  );

  const permanentDistrictOptions = useMemo(
    () =>
      withEmptyDistrictOption(
        getDistrictOptionsForState(data.permanent_state, data.permanent_district)
      ),
    [data.permanent_state, data.permanent_district]
  );

  const handleStateChange = (stateKey, districtKey, currentDistrictValue) => (val) => {
    const nextState = val || "";
    const keepDistrict =
      nextState && currentDistrictValue && isDistrictInState(nextState, currentDistrictValue);
    const nextDistrict = keepDistrict ? currentDistrictValue : "";

    if (onBatchChange) {
      onBatchChange(
        { [stateKey]: nextState, [districtKey]: nextDistrict },
        [stateKey, districtKey]
      );
    } else {
      onFieldChange(stateKey, nextState);
      if (!keepDistrict) {
        onFieldChange(districtKey, "");
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Same As Current Address Checkbox Banner */}
      <label
        htmlFor="emp-same-address-toggle"
        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
          same
            ? "bg-primary/8 border-primary/30 text-base-content"
            : "bg-base-200/45 border-base-300 text-base-content/80 hover:border-base-content/25"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <input
            id="emp-same-address-toggle"
            type="checkbox"
            checked={same}
            onChange={(e) => onToggleSameAddress(e.target.checked)}
            className="checkbox checkbox-primary checkbox-sm"
          />
          <div>
            <span className="text-xs sm:text-sm font-bold block">
              Permanent address is same as current address
            </span>
            <span className="text-[11px] text-base-content/55 block">
              Automatically mirrors current residential fields into permanent records
            </span>
          </div>
        </div>
        <CopyCheck className={`w-4 h-4 shrink-0 ${same ? "text-primary" : "text-base-content/35"}`} />
      </label>

      {/* Side-by-side Address Columns on Desktop */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Current Address */}
        <div className="p-4 rounded-2xl border border-base-200 bg-base-200/20 space-y-3">
          <div className="flex items-center justify-between border-b border-base-200 pb-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Current / Residential Address
            </p>
            <span className="text-[11px] text-base-content/45">Present stay</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
            <WizardField
              label="Address Line 1"
              className="sm:col-span-2"
              error={errors.current_address_line1}
            >
              <input
                type="text"
                className={wizardInputClass(errors.current_address_line1)}
                placeholder="House / Flat No, Building Name, Street"
                maxLength={255}
                value={data.current_address_line1}
                onChange={(e) => onFieldChange("current_address_line1", e.target.value)}
              />
            </WizardField>

            <WizardField
              label="Address Line 2 / Landmark"
              className="sm:col-span-2"
              error={errors.current_address_line2}
            >
              <input
                type="text"
                className={wizardInputClass(errors.current_address_line2)}
                placeholder="Apartment, Colony, Nearby Landmark"
                maxLength={255}
                value={data.current_address_line2}
                onChange={(e) => onFieldChange("current_address_line2", e.target.value)}
              />
            </WizardField>

            <WizardField label="Area / Locality" error={errors.current_area}>
              <input
                type="text"
                className={wizardInputClass(errors.current_area)}
                placeholder="e.g. T. Nagar"
                maxLength={100}
                value={data.current_area}
                onChange={(e) => onFieldChange("current_area", e.target.value)}
              />
            </WizardField>

            <WizardField label="City / Town" error={errors.current_city}>
              <input
                type="text"
                className={wizardInputClass(errors.current_city)}
                placeholder="e.g. Chennai"
                maxLength={100}
                value={data.current_city}
                onChange={(e) => onFieldChange("current_city", e.target.value)}
              />
            </WizardField>

            <WizardField label="State" error={errors.current_state}>
              <FormSelect
                value={data.current_state}
                options={INDIAN_STATE_OPTIONS}
                onChange={handleStateChange(
                  "current_state",
                  "current_district",
                  data.current_district
                )}
                placeholder="-- Select State / UT --"
                searchPlaceholder="Search state or UT..."
                searchable={true}
                size="md"
              />
            </WizardField>

            <WizardField label="District" error={errors.current_district}>
              <FormSelect
                value={data.current_district}
                options={currentDistrictOptions}
                onChange={(val) => onFieldChange("current_district", val || "")}
                placeholder={
                  data.current_state ? "-- Select District --" : "-- Select State first --"
                }
                searchPlaceholder="Search district..."
                disabled={!data.current_state && currentDistrictOptions.length === 0}
                searchable={true}
                size="md"
              />
            </WizardField>

            <WizardField label="Postal / PIN Code" error={errors.current_postal_code}>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                className={wizardInputClass(errors.current_postal_code, "font-mono tabular-nums")}
                placeholder="600017"
                maxLength={10}
                value={data.current_postal_code}
                onChange={(e) =>
                  onFieldChange("current_postal_code", sanitizeDigits(e.target.value, 10))
                }
              />
            </WizardField>

            <WizardField label="Country" error={errors.current_country}>
              <input
                type="text"
                className={wizardInputClass(errors.current_country)}
                placeholder="India"
                maxLength={100}
                value={data.current_country}
                onChange={(e) => onFieldChange("current_country", e.target.value)}
              />
            </WizardField>
          </div>
        </div>

        {/* Permanent Address */}
        <div className="p-4 rounded-2xl border border-base-200 bg-base-200/20 space-y-3">
          <div className="flex items-center justify-between border-b border-base-200 pb-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <Home className="w-3.5 h-3.5" /> Permanent / Home Address
            </p>
            {same && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                Synced from Current
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
            <WizardField
              label="Permanent Address Line 1"
              className="sm:col-span-2"
              error={errors.permanent_address_line1}
            >
              <input
                type="text"
                disabled={same}
                className={wizardInputClass(
                  errors.permanent_address_line1,
                  same ? "bg-base-200/70 text-base-content/55 cursor-not-allowed" : ""
                )}
                placeholder="House / Street / Village"
                maxLength={255}
                value={permVal("address_line1")}
                onChange={(e) => onFieldChange("permanent_address_line1", e.target.value)}
              />
            </WizardField>

            <WizardField
              label="Permanent Address Line 2"
              className="sm:col-span-2"
              error={errors.permanent_address_line2}
            >
              <input
                type="text"
                disabled={same}
                className={wizardInputClass(
                  errors.permanent_address_line2,
                  same ? "bg-base-200/70 text-base-content/55 cursor-not-allowed" : ""
                )}
                placeholder="Area / Post / Landmark"
                maxLength={255}
                value={permVal("address_line2")}
                onChange={(e) => onFieldChange("permanent_address_line2", e.target.value)}
              />
            </WizardField>

            <WizardField label="Area / Locality" error={errors.permanent_area}>
              <input
                type="text"
                disabled={same}
                className={wizardInputClass(
                  errors.permanent_area,
                  same ? "bg-base-200/70 text-base-content/55 cursor-not-allowed" : ""
                )}
                maxLength={100}
                value={permVal("area")}
                onChange={(e) => onFieldChange("permanent_area", e.target.value)}
              />
            </WizardField>

            <WizardField label="City / Town" error={errors.permanent_city}>
              <input
                type="text"
                disabled={same}
                className={wizardInputClass(
                  errors.permanent_city,
                  same ? "bg-base-200/70 text-base-content/55 cursor-not-allowed" : ""
                )}
                maxLength={100}
                value={permVal("city")}
                onChange={(e) => onFieldChange("permanent_city", e.target.value)}
              />
            </WizardField>

            <WizardField label="State" error={errors.permanent_state}>
              {same ? (
                <input
                  type="text"
                  disabled
                  className={wizardInputClass(
                    false,
                    "bg-base-200/70 text-base-content/55 cursor-not-allowed"
                  )}
                  value={permVal("state")}
                  placeholder="-- Synced --"
                />
              ) : (
                <FormSelect
                  value={data.permanent_state}
                  options={INDIAN_STATE_OPTIONS}
                  onChange={handleStateChange(
                    "permanent_state",
                    "permanent_district",
                    data.permanent_district
                  )}
                  placeholder="-- Select State / UT --"
                  searchPlaceholder="Search state or UT..."
                  searchable={true}
                  size="md"
                />
              )}
            </WizardField>

            <WizardField label="District" error={errors.permanent_district}>
              {same ? (
                <input
                  type="text"
                  disabled
                  className={wizardInputClass(
                    false,
                    "bg-base-200/70 text-base-content/55 cursor-not-allowed"
                  )}
                  value={permVal("district")}
                  placeholder="-- Synced --"
                />
              ) : (
                <FormSelect
                  value={data.permanent_district}
                  options={permanentDistrictOptions}
                  onChange={(val) => onFieldChange("permanent_district", val || "")}
                  placeholder={
                    data.permanent_state ? "-- Select District --" : "-- Select State first --"
                  }
                  searchPlaceholder="Search district..."
                  disabled={!data.permanent_state && permanentDistrictOptions.length === 0}
                  searchable={true}
                  size="md"
                />
              )}
            </WizardField>

            <WizardField label="Postal / PIN Code" error={errors.permanent_postal_code}>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                disabled={same}
                className={wizardInputClass(
                  errors.permanent_postal_code,
                  `font-mono tabular-nums ${
                    same ? "bg-base-200/70 text-base-content/55 cursor-not-allowed" : ""
                  }`
                )}
                maxLength={10}
                value={permVal("postal_code")}
                onChange={(e) =>
                  onFieldChange("permanent_postal_code", sanitizeDigits(e.target.value, 10))
                }
              />
            </WizardField>

            <WizardField label="Country" error={errors.permanent_country}>
              <input
                type="text"
                disabled={same}
                className={wizardInputClass(
                  errors.permanent_country,
                  same ? "bg-base-200/70 text-base-content/55 cursor-not-allowed" : ""
                )}
                maxLength={100}
                value={permVal("country")}
                onChange={(e) => onFieldChange("permanent_country", e.target.value)}
              />
            </WizardField>
          </div>
        </div>
      </div>
    </div>
  );
}
