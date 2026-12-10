import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, Truck, Save, Plus, AlertCircle, Lock } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllSupplierGroups } from "../hooks/useSupplierGroups.js";
import {
  SUPPLIER_TYPES,
  SUPPLIER_STATUSES,
  SUPPLIER_GST_TYPES,
  SUPPLIER_GST_LABELS,
  OPENING_BALANCE_TYPES,
  GSTIN_REGEX,
  PAN_REGEX,
  extractList,
  deriveSupplierDisplayName,
} from "../utils/supplierHelper.js";

const EMPTY_FORM = {
  company_id: "",
  supplier_group_id: "",
  supplier_code: "",
  supplier_type: SUPPLIER_TYPES.BUSINESS,
  supplier_name: "",
  display_name: "",
  contact_person: "",
  phone: "",
  alternate_phone: "",
  email: "",
  website: "",
  gst_registration_type: SUPPLIER_GST_TYPES.UNREGISTERED,
  gstin: "",
  pan_number: "",
  credit_limit: "",
  credit_days: "",
  opening_balance: "0",
  opening_balance_type: OPENING_BALANCE_TYPES.PAYABLE,
  status: SUPPLIER_STATUSES.ACTIVE,
  notes: "",
};

export default function SupplierFormModal(props) {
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
        className={`w-full max-w-3xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <SupplierFormBody
          key={initialData?.id ? `edit-${initialData.id}` : `new-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SupplierFormBody({
  initialData = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const isEdit = Boolean(initialData?.id);
  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          company_id: String(initialData.company_id || userCompanyId || defaultCompanyId || ""),
          supplier_group_id: initialData.supplier_group_id ? String(initialData.supplier_group_id) : "",
          supplier_code: initialData.supplier_code || "",
          supplier_type: initialData.supplier_type || SUPPLIER_TYPES.BUSINESS,
          supplier_name: initialData.supplier_name || "",
          display_name: initialData.display_name || "",
          contact_person: initialData.contact_person || "",
          phone: initialData.phone || "",
          alternate_phone: initialData.alternate_phone || "",
          email: initialData.email || "",
          website: initialData.website || "",
          gst_registration_type: initialData.gst_registration_type || SUPPLIER_GST_TYPES.UNREGISTERED,
          gstin: initialData.gstin || "",
          pan_number: initialData.pan_number || "",
          credit_limit:
            initialData.credit_limit !== undefined ? String(initialData.credit_limit) : "",
          credit_days:
            initialData.credit_days !== undefined ? String(initialData.credit_days) : "",
          opening_balance: String(initialData.opening_balance ?? 0),
          opening_balance_type: initialData.opening_balance_type || OPENING_BALANCE_TYPES.PAYABLE,
          status: initialData.status || SUPPLIER_STATUSES.ACTIVE,
          notes: initialData.notes || "",
        }
      : {
          ...EMPTY_FORM,
          company_id: String(userCompanyId || defaultCompanyId || ""),
        }
  );
  const [error, setError] = useState("");

  const effectiveCompany = form.company_id || userCompanyId || "";
  const { data: groupsResp } = useAllSupplierGroups(
    effectiveCompany ? { company_id: Number(effectiveCompany), is_active: true } : { is_active: true },
    { enabled: Boolean(effectiveCompany) || !canSelectCompany }
  );
  const groups = useMemo(() => extractList(groupsResp, ["supplier_groups"]), [groupsResp]);

  const handleGroupChange = (groupId) => {
    const grp = groups.find((g) => String(g.id) === String(groupId));
    setForm((p) => ({
      ...p,
      supplier_group_id: groupId,
      ...(grp && !isEdit
        ? {
            credit_limit: String(grp.default_credit_limit ?? 0),
            credit_days: String(grp.default_credit_days ?? 0),
          }
        : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!isEdit && canSelectCompany && !effectiveCompany) {
      setError("Please select a company.");
      return;
    }
    if (!form.supplier_name.trim()) {
      setError("Supplier legal/firm name is required.");
      return;
    }
    const gstin = form.gstin.trim().toUpperCase();
    if (gstin && !GSTIN_REGEX.test(gstin)) {
      setError("Invalid GSTIN format (expected 15 characters, e.g. 33ABCDE1234F1Z5).");
      return;
    }
    const pan = form.pan_number.trim().toUpperCase();
    if (pan && !PAN_REGEX.test(pan)) {
      setError("Invalid PAN format (expected 10 characters, e.g. ABCDE1234F).");
      return;
    }

    const displayName = deriveSupplierDisplayName(form);

    const payload = {
      ...(effectiveCompany && !isEdit ? { company_id: Number(effectiveCompany) } : {}),
      ...(form.supplier_group_id ? { supplier_group_id: Number(form.supplier_group_id) } : { supplier_group_id: null }),
      supplier_type: form.supplier_type,
      supplier_name: form.supplier_name.trim(),
      display_name: displayName || form.supplier_name.trim(),
      contact_person: form.contact_person.trim() || null,
      phone: form.phone.trim() || null,
      alternate_phone: form.alternate_phone.trim() || null,
      email: form.email.trim() || null,
      website: form.website.trim() || null,
      gst_registration_type: form.gst_registration_type,
      gstin: gstin || null,
      pan_number: pan || null,
      ...(form.credit_limit !== "" ? { credit_limit: Number(form.credit_limit) } : {}),
      ...(form.credit_days !== "" ? { credit_days: parseInt(form.credit_days, 10) } : {}),
      ...(!isEdit
        ? {
            opening_balance: Number(form.opening_balance || 0),
            opening_balance_type: form.opening_balance_type,
          }
        : {}),
      status: form.status,
      notes: form.notes.trim() || null,
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Quick Edit Supplier" : "Quick Add Supplier"}
            </h3>
            <p className="text-[11px] text-base-content/55">
              Vendor identity, GST compliance, and AP opening terms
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
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {canSelectCompany && !isEdit && (
            <CompanySelect
              label="Company *"
              value={form.company_id}
              onChange={(val) => setForm((p) => ({ ...p, company_id: val, supplier_group_id: "" }))}
            />
          )}

          <FormSelect
            label="Supplier Group / Tier"
            value={form.supplier_group_id}
            options={groups.map((g) => ({
              value: String(g.id),
              label: g.group_name,
              badge: g.group_code,
            }))}
            onChange={handleGroupChange}
            placeholder="Select supplier tier (optional)"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FormSelect
            label="Supplier Type"
            value={form.supplier_type}
            options={[
              { value: SUPPLIER_TYPES.BUSINESS, label: "Mill / Wholesale B2B" },
              { value: SUPPLIER_TYPES.INDIVIDUAL, label: "Weaver / Artisan" },
            ]}
            onChange={(v) => setForm((p) => ({ ...p, supplier_type: v }))}
          />
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Supplier Code
            </label>
            <div className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-200/55 text-xs sm:text-sm font-mono font-bold flex items-center justify-between gap-2 select-none">
              {isEdit ? (
                <span className="text-primary">{form.supplier_code || "—"}</span>
              ) : (
                <span className="text-base-content/55 font-sans font-semibold">
                  Auto-generated
                </span>
              )}
              <Lock className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
            </div>
          </div>
          <FormSelect
            label="Status"
            value={form.status}
            options={[
              { value: SUPPLIER_STATUSES.ACTIVE, label: "Active" },
              { value: SUPPLIER_STATUSES.INACTIVE, label: "Inactive" },
              { value: SUPPLIER_STATUSES.BLOCKED, label: "Blocked" },
            ]}
            onChange={(v) => setForm((p) => ({ ...p, status: v }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Legal / Mill Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Laxmi Silk Mills Pvt Ltd"
              value={form.supplier_name}
              onChange={(e) => setForm((p) => ({ ...p, supplier_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Display / Trade Name
            </label>
            <input
              type="text"
              placeholder="Defaults to supplier name"
              value={form.display_name}
              onChange={(e) => setForm((p) => ({ ...p, display_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Primary Contact Person
            </label>
            <input
              type="text"
              placeholder="Point of contact"
              value={form.contact_person}
              onChange={(e) => setForm((p) => ({ ...p, contact_person: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">Phone</label>
            <input
              type="text"
              placeholder="+91 9876543210"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">Email</label>
            <input
              type="email"
              placeholder="orders@mill.com"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FormSelect
            label="GST Registration Type"
            value={form.gst_registration_type}
            options={Object.values(SUPPLIER_GST_TYPES).map((t) => ({
              value: t,
              label: SUPPLIER_GST_LABELS[t] || t,
            }))}
            onChange={(v) => setForm((p) => ({ ...p, gst_registration_type: v }))}
          />
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">GSTIN</label>
            <input
              type="text"
              maxLength={15}
              placeholder="15-char GSTIN"
              value={form.gstin}
              onChange={(e) => setForm((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono uppercase text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">PAN Number</label>
            <input
              type="text"
              maxLength={10}
              placeholder="10-char PAN"
              value={form.pan_number}
              onChange={(e) => setForm((p) => ({ ...p, pan_number: e.target.value.toUpperCase() }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono uppercase text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Credit Limit (₹)
            </label>
            <input
              type="number"
              min="0"
              placeholder="From group"
              value={form.credit_limit}
              onChange={(e) => setForm((p) => ({ ...p, credit_limit: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">Credit Days</label>
            <input
              type="number"
              min="0"
              placeholder="From group"
              value={form.credit_days}
              onChange={(e) => setForm((p) => ({ ...p, credit_days: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          {!isEdit && (
            <>
              <div>
                <label className="block text-xs font-bold text-base-content/75 mb-1">
                  Opening Balance (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.opening_balance}
                  onChange={(e) => setForm((p) => ({ ...p, opening_balance: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
                />
              </div>
              <FormSelect
                label="Opening Type"
                value={form.opening_balance_type}
                options={[
                  { value: OPENING_BALANCE_TYPES.PAYABLE, label: "Payable Cr (We Owe)" },
                  { value: OPENING_BALANCE_TYPES.ADVANCE, label: "Advance Dr (Paid)" },
                ]}
                onChange={(v) => setForm((p) => ({ ...p, opening_balance_type: v }))}
              />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">Website</label>
            <input
              type="text"
              placeholder="https://www.mill.in"
              value={form.website}
              onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">Notes</label>
            <input
              type="text"
              placeholder="Fabric specialties, lead time..."
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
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
            {isEdit ? "Update Supplier" : "Create Supplier"}
          </Button>
        </div>
      </form>
    </>
  );
}

