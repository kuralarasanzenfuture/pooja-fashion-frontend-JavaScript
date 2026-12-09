import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  X,
  UserPlus,
  Edit2,
  Save,
  Plus,
  Building2,
  User,
  AlertCircle,
  MapPin,
  UserCheck,
  ChevronDown,
  ChevronUp,
  Receipt,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useAllCustomerGroups } from "../hooks/useCustomerGroups.js";
import {
  CUSTOMER_TYPES,
  CUSTOMER_STATUSES,
  GST_REGISTRATION_TYPES,
  GST_TYPE_LABELS,
  CUSTOMER_ADDRESS_TYPES,
  GSTIN_REGEX,
  PAN_REGEX,
  extractList,
  deriveCustomerDisplayName,
} from "../utils/customerHelper.js";

const EMPTY_FORM = {
  company_id: "",
  customer_group_id: "",
  customer_code: "",
  customer_type: CUSTOMER_TYPES.INDIVIDUAL,
  first_name: "",
  last_name: "",
  business_name: "",
  display_name: "",
  phone: "",
  alternate_phone: "",
  email: "",
  gender: "",
  date_of_birth: "",
  anniversary_date: "",
  gst_registration_type: GST_REGISTRATION_TYPES.UNREGISTERED,
  gstin: "",
  pan_number: "",
  credit_limit: "",
  credit_days: "",
  notes: "",
  status: CUSTOMER_STATUSES.ACTIVE,
};

const EMPTY_ADDRESS = {
  enabled: false,
  address_type: CUSTOMER_ADDRESS_TYPES.BOTH,
  address_name: "Primary Address",
  address_line1: "",
  address_line2: "",
  landmark: "",
  city: "",
  district: "",
  state: "",
  state_code: "",
  postal_code: "",
  country: "India",
  is_default_billing: true,
  is_default_shipping: true,
};

const EMPTY_CONTACT = {
  enabled: false,
  contact_name: "",
  designation: "",
  phone: "",
  alternate_phone: "",
  email: "",
  is_primary: true,
};

export default function CustomerFormModal(props) {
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
        className={`w-full max-w-4xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <CustomerFormBody
          key={initialData?.id ? `edit-${initialData.id}` : "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function CustomerFormBody({
  initialData = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          company_id: initialData.company_id ? String(initialData.company_id) : "",
          customer_group_id: initialData.customer_group_id
            ? String(initialData.customer_group_id)
            : "",
          customer_code: initialData.customer_code || "",
          customer_type: initialData.customer_type || CUSTOMER_TYPES.INDIVIDUAL,
          first_name: initialData.first_name || "",
          last_name: initialData.last_name || "",
          business_name: initialData.business_name || "",
          display_name: initialData.display_name || "",
          phone: initialData.phone || "",
          alternate_phone: initialData.alternate_phone || "",
          email: initialData.email || "",
          gender: initialData.gender || "",
          date_of_birth: initialData.date_of_birth
            ? String(initialData.date_of_birth).slice(0, 10)
            : "",
          anniversary_date: initialData.anniversary_date
            ? String(initialData.anniversary_date).slice(0, 10)
            : "",
          gst_registration_type:
            initialData.gst_registration_type || GST_REGISTRATION_TYPES.UNREGISTERED,
          gstin: initialData.gstin || "",
          pan_number: initialData.pan_number || "",
          credit_limit:
            initialData.credit_limit !== undefined && initialData.credit_limit !== null
              ? String(initialData.credit_limit)
              : "",
          credit_days:
            initialData.credit_days !== undefined && initialData.credit_days !== null
              ? String(initialData.credit_days)
              : "",
          notes: initialData.notes || "",
          status: initialData.status || CUSTOMER_STATUSES.ACTIVE,
        }
      : {
          ...EMPTY_FORM,
          company_id: String(userCompanyId || defaultCompanyId || ""),
        }
  );
  const [inlineAddress, setInlineAddress] = useState(EMPTY_ADDRESS);
  const [inlineContact, setInlineContact] = useState(EMPTY_CONTACT);
  const [creditTouched, setCreditTouched] = useState(() => Boolean(isEdit && initialData));
  const [errors, setErrors] = useState({});

  const effectiveCompanyId = isEdit
    ? initialData?.company_id
    : canSelectCompany
    ? form.company_id
    : userCompanyId;

  const { data: groupsResp } = useAllCustomerGroups(
    {
      is_active: true,
      ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
    },
    { enabled: Boolean(effectiveCompanyId) }
  );

  const groups = useMemo(() => extractList(groupsResp, ["customer_groups"]), [groupsResp]);
  const groupOptions = useMemo(
    () => [
      { value: "", label: "No Group / Standard Terms" },
      ...groups.map((g) => ({
        value: String(g.id),
        label: g.group_name,
        sub: `${g.group_code} • ₹${g.default_credit_limit ?? 0} / ${g.default_credit_days ?? 0}d`,
      })),
    ],
    [groups]
  );

  const setField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "company_id" && value !== prev.company_id) {
        next.customer_group_id = "";
      }
      if (field === "customer_group_id" && !creditTouched && !isEdit) {
        const picked = groups.find((g) => String(g.id) === String(value));
        if (picked) {
          next.credit_limit = String(picked.default_credit_limit ?? 0);
          next.credit_days = String(picked.default_credit_days ?? 0);
        }
      }
      return next;
    });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const suggestedDisplayName = deriveCustomerDisplayName({
    customer_type: form.customer_type,
    first_name: form.first_name,
    last_name: form.last_name,
    business_name: form.business_name,
    display_name: "",
  });

  const validate = () => {
    const errs = {};
    if (!isEdit && canSelectCompany && !form.company_id) {
      errs.company_id = "Target company is required.";
    }
    if (!form.display_name.trim() && !form.business_name.trim() && !form.first_name.trim()) {
      errs.display_name = "Provide Display Name, Business Name, or First Name.";
    }
    if (form.customer_code.trim() && !/^[A-Za-z0-9_-]+$/.test(form.customer_code.trim())) {
      errs.customer_code = "Letters, numbers, hyphens, underscores only.";
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = "Invalid email address format.";
    }
    const cleanGstin = form.gstin.trim().toUpperCase();
    if (cleanGstin && !GSTIN_REGEX.test(cleanGstin)) {
      errs.gstin = "Invalid 15-char Indian GSTIN (e.g. 33ABCDE1234F1Z5).";
    }
    const cleanPan = form.pan_number.trim().toUpperCase();
    if (cleanPan && !PAN_REGEX.test(cleanPan)) {
      errs.pan_number = "Invalid 10-char PAN (e.g. ABCDE1234F).";
    }
    if (form.credit_limit !== "" && (Number.isNaN(Number(form.credit_limit)) || Number(form.credit_limit) < 0)) {
      errs.credit_limit = "Credit limit cannot be negative.";
    }
    if (
      form.credit_days !== "" &&
      (Number.isNaN(Number(form.credit_days)) ||
        !Number.isInteger(Number(form.credit_days)) ||
        Number(form.credit_days) < 0)
    ) {
      errs.credit_days = "Credit days must be a non-negative integer.";
    }

    if (!isEdit && inlineAddress.enabled) {
      if (!inlineAddress.address_line1.trim()) errs.addr_line1 = "Address line 1 is required.";
      if (!inlineAddress.city.trim()) errs.addr_city = "City is required.";
      if (!inlineAddress.state.trim()) errs.addr_state = "State is required.";
    }
    if (!isEdit && inlineContact.enabled) {
      if (!inlineContact.contact_name.trim()) errs.contact_name = "Contact person name is required.";
      if (inlineContact.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inlineContact.email.trim())) {
        errs.contact_email = "Invalid contact email.";
      }
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const resolvedDisplayName = form.display_name.trim() || suggestedDisplayName;

    const payload = {
      ...(!isEdit && canSelectCompany && form.company_id
        ? { company_id: Number(form.company_id) }
        : !isEdit && userCompanyId
        ? { company_id: Number(userCompanyId) }
        : {}),
      customer_group_id: form.customer_group_id ? Number(form.customer_group_id) : null,
      ...(form.customer_code.trim()
        ? { customer_code: form.customer_code.trim().toUpperCase() }
        : {}),
      customer_type: form.customer_type,
      first_name: form.first_name.trim() || null,
      last_name: form.last_name.trim() || null,
      business_name: form.business_name.trim() || null,
      display_name: resolvedDisplayName,
      phone: form.phone.trim() || null,
      alternate_phone: form.alternate_phone.trim() || null,
      email: form.email.trim() ? form.email.trim().toLowerCase() : null,
      gender: form.gender.trim() || null,
      date_of_birth: form.date_of_birth || null,
      anniversary_date: form.anniversary_date || null,
      gst_registration_type: form.gst_registration_type,
      gstin: form.gstin.trim() ? form.gstin.trim().toUpperCase() : null,
      pan_number: form.pan_number.trim() ? form.pan_number.trim().toUpperCase() : null,
      ...(form.credit_limit !== "" ? { credit_limit: Number(form.credit_limit) } : {}),
      ...(form.credit_days !== "" ? { credit_days: parseInt(form.credit_days, 10) } : {}),
      notes: form.notes.trim() || null,
      status: form.status,
    };

    if (!isEdit && inlineAddress.enabled) {
      payload.addresses = [
        {
          address_type: inlineAddress.address_type,
          address_name: inlineAddress.address_name.trim() || null,
          address_line1: inlineAddress.address_line1.trim(),
          address_line2: inlineAddress.address_line2.trim() || null,
          landmark: inlineAddress.landmark.trim() || null,
          city: inlineAddress.city.trim(),
          district: inlineAddress.district.trim() || null,
          state: inlineAddress.state.trim(),
          state_code: inlineAddress.state_code.trim() || null,
          postal_code: inlineAddress.postal_code.trim() || null,
          country: inlineAddress.country.trim() || "India",
          is_default_billing: Boolean(inlineAddress.is_default_billing),
          is_default_shipping: Boolean(inlineAddress.is_default_shipping),
          is_active: true,
        },
      ];
    }

    if (!isEdit && inlineContact.enabled) {
      payload.contacts = [
        {
          contact_name: inlineContact.contact_name.trim(),
          designation: inlineContact.designation.trim() || null,
          phone: inlineContact.phone.trim() || null,
          alternate_phone: inlineContact.alternate_phone.trim() || null,
          email: inlineContact.email.trim() ? inlineContact.email.trim().toLowerCase() : null,
          is_primary: Boolean(inlineContact.is_primary),
          is_active: true,
        },
      ];
    }

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-base-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              {isEdit ? <Edit2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-lg font-black text-base-content tracking-tight">
                {isEdit ? "Update Customer Profile" : "Add New Customer"}
              </h2>
              <p className="text-xs text-base-content/60">
                Manage retail buyers, B2B boutiques, GST compliance, and credit policy.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Row 1: Company, Group & Type */}
          <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {!isEdit && canSelectCompany && (
                <CompanySelect
                  value={form.company_id}
                  onChange={(val) => setField("company_id", val ? String(val) : "")}
                  required={true}
                  error={errors.company_id}
                  label="Target Company"
                  placeholder="-- Select Company --"
                />
              )}

              <FormSelect
                label="Customer Group / Tier"
                value={form.customer_group_id}
                options={groupOptions}
                onChange={(val) => setField("customer_group_id", val)}
                placeholder="Select Customer Group..."
                badge={effectiveCompanyId ? `${groups.length} groups` : "Pick company first"}
                disabled={!effectiveCompanyId}
              />
            </div>

            {/* Type Toggle & Code & Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  Customer Type
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-base-200 border border-base-300">
                  {[
                    { id: CUSTOMER_TYPES.INDIVIDUAL, label: "Individual", icon: User },
                    { id: CUSTOMER_TYPES.BUSINESS, label: "Business / B2B", icon: Building2 },
                  ].map((opt) => {
                    const active = form.customer_type === opt.id;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setField("customer_type", opt.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? "bg-primary text-primary-content shadow-xs"
                            : "text-base-content/70 hover:text-base-content"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  Customer Code{" "}
                  <span className="text-[10px] font-normal text-base-content/50">
                    (auto if blank)
                  </span>
                </label>
                <input
                  type="text"
                  value={form.customer_code}
                  onChange={(e) => setField("customer_code", e.target.value.toUpperCase())}
                  placeholder="CUS-0001"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-100 border font-mono text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.customer_code ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.customer_code && (
                  <p className="mt-1 text-xs text-rose-500">{errors.customer_code}</p>
                )}
              </div>

              <FormSelect
                label="Account Status"
                value={form.status}
                options={[
                  { value: "active", label: "Active (Operational)" },
                  { value: "inactive", label: "Inactive (Dormant)" },
                  { value: "blocked", label: "Blocked (Credit Hold)" },
                ]}
                onChange={(val) => setField("status", val)}
                searchable={false}
              />
            </div>
          </div>

          {/* Section 2: Identity & Contact */}
          <div className="space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> Identity & Direct Contact
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {form.customer_type === CUSTOMER_TYPES.BUSINESS && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                    Business / Boutique Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.business_name}
                    onChange={(e) => setField("business_name", e.target.value)}
                    placeholder="e.g. Sri Lakshmi Silk House"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  First Name
                </label>
                <input
                  type="text"
                  value={form.first_name}
                  onChange={(e) => setField("first_name", e.target.value)}
                  placeholder="First name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  Last Name
                </label>
                <input
                  type="text"
                  value={form.last_name}
                  onChange={(e) => setField("last_name", e.target.value)}
                  placeholder="Last name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
                />
              </div>

              <div className={form.customer_type === CUSTOMER_TYPES.BUSINESS ? "sm:col-span-2" : "sm:col-span-2"}>
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  Display / Ledger Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.display_name}
                  onChange={(e) => setField("display_name", e.target.value)}
                  placeholder={suggestedDisplayName || "Name printed on bills & khata"}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border text-sm text-base-content focus:outline-none ${
                    errors.display_name ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.display_name && (
                  <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.display_name}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="sm:col-span-1 lg:col-span-2">
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  Mobile / Phone
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
                />
              </div>

              <div className="sm:col-span-1 lg:col-span-2">
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  Alternate Phone
                </label>
                <input
                  type="text"
                  value={form.alternate_phone}
                  onChange={(e) => setField("alternate_phone", e.target.value)}
                  placeholder="Optional landline / WhatsApp"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
                />
              </div>

              <div className="sm:col-span-1 lg:col-span-2">
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  placeholder="customer@example.com"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border text-sm text-base-content focus:outline-none ${
                    errors.email ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email}</p>}
              </div>

              <div className="lg:col-span-2">
                <FormSelect
                  label="Gender"
                  value={form.gender}
                  options={[
                    { value: "Female", label: "Female" },
                    { value: "Male", label: "Male" },
                    { value: "Other", label: "Other" },
                  ]}
                  onChange={(val) => setField("gender", val)}
                  placeholder="Select gender (optional)"
                  searchable={false}
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={form.date_of_birth}
                  onChange={(e) => setField("date_of_birth", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  Anniversary Date
                </label>
                <input
                  type="date"
                  value={form.anniversary_date}
                  onChange={(e) => setField("anniversary_date", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* Section 3: GST Compliance & Credit Terms */}
          <div className="space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" /> Tax & Credit Policy
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-2">
                <FormSelect
                  label="GST Registration Type"
                  value={form.gst_registration_type}
                  options={Object.entries(GST_TYPE_LABELS).map(([k, v]) => ({
                    value: k,
                    label: v,
                  }))}
                  onChange={(val) => setField("gst_registration_type", val)}
                  searchable={false}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">GSTIN</label>
                <input
                  type="text"
                  maxLength={15}
                  value={form.gstin}
                  onChange={(e) => setField("gstin", e.target.value.toUpperCase())}
                  placeholder="33ABCDE1234F1Z5"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border font-mono text-sm text-base-content focus:outline-none ${
                    errors.gstin ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.gstin && <p className="mt-1 text-[11px] text-rose-500">{errors.gstin}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                  PAN Number
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={form.pan_number}
                  onChange={(e) => setField("pan_number", e.target.value.toUpperCase())}
                  placeholder="ABCDE1234F"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border font-mono text-sm text-base-content focus:outline-none ${
                    errors.pan_number ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.pan_number && (
                  <p className="mt-1 text-[11px] text-rose-500">{errors.pan_number}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                    Limit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.credit_limit}
                    onChange={(e) => {
                      setCreditTouched(true);
                      setField("credit_limit", e.target.value);
                    }}
                    placeholder="Auto"
                    className={`w-full px-2.5 py-2.5 rounded-xl bg-base-200/40 border font-mono text-sm text-base-content focus:outline-none ${
                      errors.credit_limit ? "border-rose-500" : "border-base-300 focus:border-primary"
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-base-content/75 mb-1.5">Days</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.credit_days}
                    onChange={(e) => {
                      setCreditTouched(true);
                      setField("credit_days", e.target.value);
                    }}
                    placeholder="Auto"
                    className={`w-full px-2.5 py-2.5 rounded-xl bg-base-200/40 border font-mono text-sm text-base-content focus:outline-none ${
                      errors.credit_days ? "border-rose-500" : "border-base-300 focus:border-primary"
                    }`}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setField("notes", e.target.value)}
                placeholder="Measurement preferences, alteration instructions, credit remarks..."
                className="w-full px-3.5 py-2 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Inline Address & Contact on Create */}
          {!isEdit && (
            <div className="space-y-3 pt-2 border-t border-base-200">
              {/* Inline Address */}
              <div className="rounded-2xl border border-base-300 bg-base-200/30 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setInlineAddress((p) => ({ ...p, enabled: !p.enabled }))}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-base-content hover:bg-base-200/60 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    Add Primary Address Now (Optional)
                  </span>
                  {inlineAddress.enabled ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                {inlineAddress.enabled && (
                  <div className="p-4 pt-2 border-t border-base-300 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                        Address Line 1 <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={inlineAddress.address_line1}
                        onChange={(e) =>
                          setInlineAddress((p) => ({ ...p, address_line1: e.target.value }))
                        }
                        placeholder="Door no, street, complex"
                        className={`w-full px-3 py-2 rounded-xl bg-base-100 border text-xs ${
                          errors.addr_line1 ? "border-rose-500" : "border-base-300"
                        }`}
                      />
                      {errors.addr_line1 && (
                        <p className="text-[11px] text-rose-500 mt-0.5">{errors.addr_line1}</p>
                      )}
                    </div>
                    <div>
                      <FormSelect
                        label="Address Type"
                        size="sm"
                        value={inlineAddress.address_type}
                        options={[
                          { value: "both", label: "Billing & Shipping" },
                          { value: "billing", label: "Billing Only" },
                          { value: "shipping", label: "Shipping Only" },
                        ]}
                        onChange={(val) =>
                          setInlineAddress((p) => ({ ...p, address_type: val }))
                        }
                        searchable={false}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                        City <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={inlineAddress.city}
                        onChange={(e) =>
                          setInlineAddress((p) => ({ ...p, city: e.target.value }))
                        }
                        placeholder="City"
                        className={`w-full px-3 py-2 rounded-xl bg-base-100 border text-xs ${
                          errors.addr_city ? "border-rose-500" : "border-base-300"
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                        State <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={inlineAddress.state}
                        onChange={(e) =>
                          setInlineAddress((p) => ({ ...p, state: e.target.value }))
                        }
                        placeholder="e.g. Tamil Nadu"
                        className={`w-full px-3 py-2 rounded-xl bg-base-100 border text-xs ${
                          errors.addr_state ? "border-rose-500" : "border-base-300"
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                        Postal PIN
                      </label>
                      <input
                        type="text"
                        maxLength={10}
                        value={inlineAddress.postal_code}
                        onChange={(e) =>
                          setInlineAddress((p) => ({ ...p, postal_code: e.target.value }))
                        }
                        placeholder="641001"
                        className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 text-xs font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Inline Contact */}
              <div className="rounded-2xl border border-base-300 bg-base-200/30 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setInlineContact((p) => ({ ...p, enabled: !p.enabled }))}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-base-content hover:bg-base-200/60 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    Add Primary Contact Person Now (Optional)
                  </span>
                  {inlineContact.enabled ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                {inlineContact.enabled && (
                  <div className="p-4 pt-2 border-t border-base-300 grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                        Contact Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={inlineContact.contact_name}
                        onChange={(e) =>
                          setInlineContact((p) => ({ ...p, contact_name: e.target.value }))
                        }
                        placeholder="Purchase manager / owner"
                        className={`w-full px-3 py-2 rounded-xl bg-base-100 border text-xs ${
                          errors.contact_name ? "border-rose-500" : "border-base-300"
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                        Designation
                      </label>
                      <input
                        type="text"
                        value={inlineContact.designation}
                        onChange={(e) =>
                          setInlineContact((p) => ({ ...p, designation: e.target.value }))
                        }
                        placeholder="Accountant / Buyer"
                        className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                        Phone
                      </label>
                      <input
                        type="text"
                        value={inlineContact.phone}
                        onChange={(e) =>
                          setInlineContact((p) => ({ ...p, phone: e.target.value }))
                        }
                        placeholder="9876543210"
                        className="w-full px-3 py-2 rounded-xl bg-base-100 border border-base-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={inlineContact.email}
                        onChange={(e) =>
                          setInlineContact((p) => ({ ...p, email: e.target.value }))
                        }
                        placeholder="contact@firm.in"
                        className={`w-full px-3 py-2 rounded-xl bg-base-100 border text-xs ${
                          errors.contact_email ? "border-rose-500" : "border-base-300"
                        }`}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="pt-4 border-t border-base-200 flex items-center justify-end gap-2.5">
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
              {isEdit ? "Save Profile" : "Create Customer"}
            </Button>
          </div>
        </form>
    </>
  );
}

