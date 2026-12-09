import { useState } from "react";
import { X, MapPin, Save, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { CUSTOMER_ADDRESS_TYPES, INDIAN_STATES } from "../utils/customerHelper.js";

const EMPTY_FORM = {
  address_type: CUSTOMER_ADDRESS_TYPES.BOTH,
  address_name: "",
  contact_person: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  landmark: "",
  city: "",
  district: "",
  state: "",
  state_code: "",
  postal_code: "",
  country: "India",
  is_default_billing: false,
  is_default_shipping: false,
  is_active: true,
};

export default function CustomerAddressModal(props) {
  const { isOpen = false, initialData = null, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <CustomerAddressBody
          key={initialData?.id ? `edit-${initialData.id}` : "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function CustomerAddressBody({
  customerId,
  initialData = null,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          address_type: initialData.address_type || CUSTOMER_ADDRESS_TYPES.BOTH,
          address_name: initialData.address_name || "",
          contact_person: initialData.contact_person || "",
          phone: initialData.phone || "",
          address_line1: initialData.address_line1 || "",
          address_line2: initialData.address_line2 || "",
          landmark: initialData.landmark || "",
          city: initialData.city || "",
          district: initialData.district || "",
          state: initialData.state || "",
          state_code: initialData.state_code || "",
          postal_code: initialData.postal_code || "",
          country: initialData.country || "India",
          is_default_billing: Boolean(initialData.is_default_billing),
          is_default_shipping: Boolean(initialData.is_default_shipping),
          is_active: initialData.is_active !== false,
        }
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState({});

  const setField = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const handleStateSelect = (stateName) => {
    const match = INDIAN_STATES.find((s) => s.name === stateName);
    setForm((p) => ({
      ...p,
      state: stateName,
      state_code: match ? match.code : p.state_code,
    }));
    if (errors.state) setErrors((p) => ({ ...p, state: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.address_line1.trim()) next.address_line1 = "Address line 1 is required.";
    if (!form.city.trim()) next.city = "City is required.";
    if (!form.state.trim()) next.state = "State is required.";
    if (form.state_code.trim() && form.state_code.trim().length > 2) {
      next.state_code = "State code max 2 characters (e.g. 33).";
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const payload = {
      ...(isEdit ? {} : { customer_id: Number(customerId) }),
      address_type: form.address_type,
      address_name: form.address_name.trim() || null,
      contact_person: form.contact_person.trim() || null,
      phone: form.phone.trim() || null,
      address_line1: form.address_line1.trim(),
      address_line2: form.address_line2.trim() || null,
      landmark: form.landmark.trim() || null,
      city: form.city.trim(),
      district: form.district.trim() || null,
      state: form.state.trim(),
      state_code: form.state_code.trim() ? form.state_code.trim().toUpperCase() : null,
      postal_code: form.postal_code.trim() || null,
      country: form.country.trim() || "India",
      is_default_billing: Boolean(form.is_default_billing),
      is_default_shipping: Boolean(form.is_default_shipping),
      is_active: Boolean(form.is_active),
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
        <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-base-content">
                {isEdit ? "Edit Customer Address" : "Add Customer Address"}
              </h3>
              <p className="text-xs text-base-content/60">
                Billing, shipping, and delivery destination details.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              label="Address Usage Type"
              value={form.address_type}
              options={[
                { value: "both", label: "Both Billing & Shipping" },
                { value: "billing", label: "Billing Address" },
                { value: "shipping", label: "Shipping / Delivery" },
              ]}
              onChange={(val) => setField("address_type", val)}
              searchable={false}
            />

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Address Label (e.g. Boutique Showroom)
              </label>
              <input
                type="text"
                value={form.address_name}
                onChange={(e) => setField("address_name", e.target.value)}
                placeholder="Showroom / Warehouse / Home"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Site Contact Person
              </label>
              <input
                type="text"
                value={form.contact_person}
                onChange={(e) => setField("contact_person", e.target.value)}
                placeholder="Recipient / manager name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Site Phone
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                placeholder="Delivery phone"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Address Line 1 <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.address_line1}
              onChange={(e) => setField("address_line1", e.target.value)}
              placeholder="Door No, Building, Street"
              className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border text-sm text-base-content focus:outline-none ${
                errors.address_line1 ? "border-rose-500" : "border-base-300 focus:border-primary"
              }`}
            />
            {errors.address_line1 && (
              <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.address_line1}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Address Line 2
              </label>
              <input
                type="text"
                value={form.address_line2}
                onChange={(e) => setField("address_line2", e.target.value)}
                placeholder="Area / Locality"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">Landmark</label>
              <input
                type="text"
                value={form.landmark}
                onChange={(e) => setField("landmark", e.target.value)}
                placeholder="Near..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                City <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setField("city", e.target.value)}
                placeholder="City"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border text-sm text-base-content focus:outline-none ${
                  errors.city ? "border-rose-500" : "border-base-300 focus:border-primary"
                }`}
              />
              {errors.city && <p className="mt-1 text-xs text-rose-500">{errors.city}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                District
              </label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setField("district", e.target.value)}
                placeholder="District"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Postal PIN Code
              </label>
              <input
                type="text"
                maxLength={10}
                value={form.postal_code}
                onChange={(e) => setField("postal_code", e.target.value)}
                placeholder="641001"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 font-mono text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <FormSelect
                label="State *"
                value={form.state}
                options={INDIAN_STATES.map((s) => ({
                  value: s.name,
                  label: s.name,
                  sub: `Code ${s.code}`,
                }))}
                onChange={(val) => handleStateSelect(val)}
                placeholder="Pick state or type below..."
                error={errors.state}
                searchable={true}
              />
              <input
                type="text"
                value={form.state}
                onChange={(e) => setField("state", e.target.value)}
                placeholder="Or enter state manually"
                className="mt-1.5 w-full px-3 py-1.5 rounded-xl bg-base-200/30 border border-base-300 text-xs text-base-content focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                GST State Code
              </label>
              <input
                type="text"
                maxLength={2}
                value={form.state_code}
                onChange={(e) => setField("state_code", e.target.value.toUpperCase())}
                placeholder="33"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 font-mono text-sm text-base-content focus:outline-none focus:border-primary"
              />
              {errors.state_code && (
                <p className="mt-1 text-xs text-rose-500">{errors.state_code}</p>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.is_default_billing}
                onChange={(e) => setField("is_default_billing", e.target.checked)}
                className="checkbox checkbox-primary checkbox-xs"
              />
              <span>Default Billing</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.is_default_shipping}
                onChange={(e) => setField("is_default_shipping", e.target.checked)}
                className="checkbox checkbox-primary checkbox-xs"
              />
              <span>Default Shipping</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setField("is_active", e.target.checked)}
                className="toggle toggle-success toggle-xs"
              />
              <span>Active</span>
            </label>
          </div>

          <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={isEdit ? Save : Plus}
              loading={saving}
            >
              {isEdit ? "Save Address" : "Add Address"}
            </Button>
          </div>
        </form>
    </>
  );
}

