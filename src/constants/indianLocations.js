import indianLocationsData from "./indianLocations.json";

export const INDIAN_STATES_WITH_DISTRICTS = indianLocationsData;

export const INDIAN_STATE_OPTIONS = [
  { value: "", label: "Select State / UT" },
  ...INDIAN_STATES_WITH_DISTRICTS.map((state) => ({
    value: state.name,
    label: state.name,
    code: state.code,
    sub: `${state.code} • ${state.districts.length} district${state.districts.length === 1 ? "" : "s"}`,
  })),
];

export function findIndianState(stateNameOrCode = "") {
  const token = String(stateNameOrCode || "").trim().toLowerCase();
  if (!token) return null;
  return (
    INDIAN_STATES_WITH_DISTRICTS.find(
      (s) => s.name.toLowerCase() === token || s.code.toLowerCase() === token
    ) || null
  );
}

export function getDistrictsForState(stateNameOrCode = "") {
  const stateObj = findIndianState(stateNameOrCode);
  return stateObj ? stateObj.districts : [];
}

export function isDistrictInState(stateNameOrCode = "", districtName = "") {
  const dToken = String(districtName || "").trim().toLowerCase();
  if (!dToken) return false;
  return getDistrictsForState(stateNameOrCode).some(
    (d) => d.name.toLowerCase() === dToken || d.code.toLowerCase() === dToken
  );
}

export function getDistrictOptionsForState(stateNameOrCode = "", currentDistrictValue = "") {
  const districts = getDistrictsForState(stateNameOrCode);
  const options = districts.map((d) => ({
    value: d.name,
    label: d.name,
    code: d.code,
  }));

  const currentClean = String(currentDistrictValue || "").trim();
  if (
    currentClean &&
    !options.some((opt) => opt.value.toLowerCase() === currentClean.toLowerCase())
  ) {
    options.unshift({
      value: currentClean,
      label: currentClean,
      sub: "Saved value",
    });
  }

  return options;
}
