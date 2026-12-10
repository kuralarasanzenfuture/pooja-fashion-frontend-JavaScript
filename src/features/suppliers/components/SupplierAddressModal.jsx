import { useState } from "react";
import { X, MapPin, Save, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import {
  SUPPLIER_ADDRESS_TYPES,
  SUPPLIER_ADDRESS_LABELS,
  INDIAN_STATES,
} from "../utils/supplierHelper.js";

const EMPTY_FORM = {
  address_type: SUPPLIER_ADDRESS_TYPES.OFFICE,
  address_name: "",
  contact_person: "",
  phone: "",
  address_line1: "",
  address_line2: "",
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

export default function SupplierAddressModal(props) {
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
        <SupplierAddressBody
          key={initialData?.id ? `edit-${initialData.id}` : "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SupplierAddressBody({
  supplierId,
  initialData = null,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          address_type: initialData.address_type || SUPPLIER_ADDRESS_TYPES.OFFICE,
          address_name: initialData.address_name || "",
          contact_person: initialData.contact_person || "",
          phone: initialData.phone || "",
          address_line1: initialData.address_line1 || "",
          address_line2: initialData.address_line2 || "",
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
      : { ...EMPTY_FORM }
  );
  const [error, setError] = useState("");

  const handleStateChange = (stateName) => {
    const match = INDIAN_STATES.find((s) => s.name === stateName);
    setForm((p) => ({
      ...p,
      state: stateName,
      state_code: match ? match.code : p.state_code,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.address_line1.trim()) {
      setError("Address Line 1 is required.");
      return;
    }

    const payload = {
      ...(isEdit ? {} : { supplier_id: Number(supplierId) }),
      address_type: form.address_type,
      address_name: form.address_name.trim() || null,
      contact_person: form.contact_person.trim() || null,
      phone: form.phone.trim() || null,
      address_line1: form.address_line1.trim(),
      address_line2: form.address_line2.trim() || null,
      city: form.city.trim() || null,
      district: form.district.trim() || null,
      state: form.state.trim() || null,
      state_code: form.state_code.trim() || null,
      postal_code: form.postal_code.trim() || null,
      country: form.country.trim() || "India",
      is_default_billing: form.is_default_billing,
      is_default_shipping: form.is_default_shipping,
      is_active: form.is_active,
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Supplier Address" : "Add Supplier Address"}
            </h3>
            <p className="text-[11px] text-base-content/55">
              Mill head office, billing office, or dispatch warehouse location
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormSelect
            label="Address Type"
            value={form.address_type}
            options={Object.values(SUPPLIER_ADDRESS_TYPES).map((t) => ({
              value: t,
              label: SUPPLIER_ADDRESS_LABELS[t] || t,
            }))}
            onChange={(v) => setForm((p) => ({ ...p, address_type: v }))}
          />
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Address Label
            </label>
            <input
              type="text"
              placeholder="e.g. Surat Textile Market Office"
              value={form.address_name}
              onChange={(e) => setForm((p) => ({ ...p, address_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Contact Person
            </label>
            <input
              type="text"
              placeholder="Godown Incharge / Dispatcher"
              value={form.contact_person}
              onChange={(e) => setForm((p) => ({ ...p, contact_person: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Phone Number
            </label>
            <input
              type="text"
              placeholder="+91 9876543210"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">
            Address Line 1 <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="Mill plot / shop no., building, street..."
            value={form.address_line1}
            onChange={(e) => setForm((p) => ({ ...p, address_line1: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">
            Address Line 2 (Area / Market)
          </label>
          <input
            type="text"
            placeholder="Industrial estate, ring road, market wing..."
            value={form.address_line2}
            onChange={(e) => setForm((p) => ({ ...p, address_line2: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">City</label>
            <input
              type="text"
              placeholder="e.g. Surat / Kanchipuram"
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">District</label>
            <input
              type="text"
              placeholder="District"
              value={form.district}
              onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              PIN / Postal Code
            </label>
            <input
              type="text"
              placeholder="6-digit PIN"
              value={form.postal_code}
              onChange={(e) => setForm((p) => ({ ...p, postal_code: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2">
            <FormSelect
              label="State (Auto fills GST State Code)"
              value={form.state}
              options={INDIAN_STATES.map((s) => ({
                value: s.name,
                label: s.name,
                badge: `Code ${s.code}`,
              }))}
              onChange={handleStateChange}
              placeholder="Select Indian state..."
              searchable={true}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              State Code
            </label>
            <input
              type="text"
              placeholder="e.g. 24"
              value={form.state_code}
              onChange={(e) => setForm((p) => ({ ...p, state_code: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-base-200/45 border border-base-300 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={form.is_default_billing}
              onChange={(e) => setForm((p) => ({ ...p, is_default_billing: e.target.checked }))}
              className="checkbox checkbox-primary checkbox-xs"
            />
            Default Billing
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={form.is_default_shipping}
              onChange={(e) => setForm((p) => ({ ...p, is_default_shipping: e.target.checked }))}
              className="checkbox checkbox-secondary checkbox-xs"
            />
            Default Dispatch / Warehouse
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="toggle toggle-success toggle-xs"
            />
            Active
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-base-200">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="clip-six"
            size="sm"
            icon={isEdit ? Save : Plus}
            loading={saving}
          >
            {isEdit ? "Update Address" : "Save Address"}
          </Button>
        </div>
      </form>
    </>
  );
}

