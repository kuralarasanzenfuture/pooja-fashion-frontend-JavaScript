import { useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Users,
  UserPlus,
  Check,
  FileText,
  Plus,
  Trash2,
  Building,
  Building2,
  User,
  MapPin,
  UserCheck,
  UploadCloud,
  Receipt,
  RefreshCw,
  Wallet,
  Link as LinkIcon,
  Calendar,
  AlertCircle,
} from "lucide-react";
import { toast } from "../../../common/components/toast/index.js";
import { Button } from "../../../common/components/ui/buttons/index.js";
import DocumentFileThumb from "../../../common/components/DocumentFileThumb.jsx";
import { ROUTES } from "../../../constants/routes.js";
import { queryKeys } from "../../../query/queryKeys.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import {
  useCustomerSummary,
  useCreateCustomer,
  useUpdateCustomer,
} from "../hooks/useCustomers.js";
import {
  useAllCustomerGroups,
  useCreateCustomerGroup,
} from "../hooks/useCustomerGroups.js";
import { useCreateCustomerAddress } from "../hooks/useCustomerAddresses.js";
import { useCreateCustomerContact } from "../hooks/useCustomerContacts.js";
import { useCreateCustomerDocument } from "../hooks/useCustomerDocuments.js";
import { useCreateCustomerTransaction } from "../hooks/useCustomerTransactions.js";
import CustomerGroupFormModal from "../components/CustomerGroupFormModal.jsx";
import CustomerThumb from "../components/CustomerThumb.jsx";
import {
  CUSTOMER_TYPES,
  CUSTOMER_STATUSES,
  GST_REGISTRATION_TYPES,
  GST_TYPE_LABELS,
  CUSTOMER_ADDRESS_TYPES,
  CUSTOMER_DOCUMENT_TYPES,
  DOCUMENT_TYPE_LABELS,
  INDIAN_STATES,
  GSTIN_REGEX,
  PAN_REGEX,
  extractList,
  extractCustomerError,
  deriveCustomerDisplayName,
  formatCurrency,
  formatFileSize,
} from "../utils/customerHelper.js";

const uid = () => Math.random().toString(36).slice(2, 9);

const createEmptyAddressRow = (isFirst = false) => ({
  key: uid(),
  address_type: CUSTOMER_ADDRESS_TYPES.BOTH,
  address_name: isFirst ? "Primary Address" : "",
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
  is_default_billing: isFirst,
  is_default_shipping: isFirst,
});

const createEmptyContactRow = (isFirst = false) => ({
  key: uid(),
  contact_name: "",
  designation: "",
  phone: "",
  alternate_phone: "",
  email: "",
  is_primary: isFirst,
});

const createEmptyDocRow = () => ({
  key: uid(),
  mode: "file",
  document_type: CUSTOMER_DOCUMENT_TYPES.GST_CERTIFICATE,
  document_number: "",
  remarks: "",
  file: null,
  file_name: "",
  file_url: "",
});

/**
 * CustomerFormPage
 * Full-page Customer creation & edit experience matching ProductFormPage (/products/new).
 */
export default function CustomerFormPage({ mode = "create" }) {
  const { id } = useParams();
  const isEdit = mode === "edit" || Boolean(id);

  const {
    data: summaryResp,
    isLoading,
    isError,
    error,
  } = useCustomerSummary(id, { enabled: isEdit });
  const existingCustomer = summaryResp?.data || summaryResp || null;

  if (isEdit && isLoading) {
    return (
      <div className="min-h-[450px] flex flex-col items-center justify-center gap-3">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="text-xs font-semibold text-base-content/60">
          Loading customer profile for editing...
        </p>
      </div>
    );
  }

  if (isEdit && (isError || !existingCustomer)) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-base-content">Customer Not Found</h2>
        <p className="text-xs text-base-content/60 max-w-md">
          {extractCustomerError(error, "Could not load this customer record.")}
        </p>
        <Link to={ROUTES.CUSTOMERS}>
          <Button variant="outline" size="sm" icon={ArrowLeft}>
            Back to Customers
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <CustomerFormPageBody
      key={isEdit ? `edit-${existingCustomer?.id}` : "create"}
      isEdit={isEdit}
      existingCustomer={existingCustomer}
    />
  );
}

function CustomerFormPageBody({ isEdit, existingCustomer }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const authUser = useSelector((state) => state.auth?.user);
  const userRole = String(authUser?.roleCode || authUser?.role || "").toUpperCase();
  const userCompanyId = authUser?.companyId || authUser?.company_id || "";
  const canSelectCompany = (userRole === "SUPERADMIN" || userRole === "ADMIN") && !userCompanyId;

  const [companyId, setCompanyId] = useState(() =>
    isEdit && existingCustomer?.company_id
      ? String(existingCustomer.company_id)
      : userCompanyId
      ? String(userCompanyId)
      : ""
  );
  const effectiveCompanyId = isEdit
    ? existingCustomer?.company_id
      ? String(existingCustomer.company_id)
      : ""
    : canSelectCompany
    ? companyId
    : String(userCompanyId || "");

  const [customerGroupId, setCustomerGroupId] = useState(() =>
    existingCustomer?.customer_group_id ? String(existingCustomer.customer_group_id) : ""
  );
  const [customerType, setCustomerType] = useState(
    () => existingCustomer?.customer_type || CUSTOMER_TYPES.INDIVIDUAL
  );
  const [customerCode, setCustomerCode] = useState(
    () => existingCustomer?.customer_code || ""
  );
  const [status, setStatus] = useState(
    () => existingCustomer?.status || CUSTOMER_STATUSES.ACTIVE
  );
  const [firstName, setFirstName] = useState(() => existingCustomer?.first_name || "");
  const [lastName, setLastName] = useState(() => existingCustomer?.last_name || "");
  const [businessName, setBusinessName] = useState(() => existingCustomer?.business_name || "");
  const [displayName, setDisplayName] = useState(() => existingCustomer?.display_name || "");
  const [phone, setPhone] = useState(() => existingCustomer?.phone || "");
  const [alternatePhone, setAlternatePhone] = useState(
    () => existingCustomer?.alternate_phone || ""
  );
  const [email, setEmail] = useState(() => existingCustomer?.email || "");
  const [gender, setGender] = useState(() => existingCustomer?.gender || "");
  const [dateOfBirth, setDateOfBirth] = useState(() =>
    existingCustomer?.date_of_birth ? String(existingCustomer.date_of_birth).slice(0, 10) : ""
  );
  const [anniversaryDate, setAnniversaryDate] = useState(() =>
    existingCustomer?.anniversary_date
      ? String(existingCustomer.anniversary_date).slice(0, 10)
      : ""
  );

  const [gstRegType, setGstRegType] = useState(
    () => existingCustomer?.gst_registration_type || GST_REGISTRATION_TYPES.UNREGISTERED
  );
  const [gstin, setGstin] = useState(() => existingCustomer?.gstin || "");
  const [panNumber, setPanNumber] = useState(() => existingCustomer?.pan_number || "");
  const [creditLimit, setCreditLimit] = useState(() =>
    existingCustomer?.credit_limit !== undefined && existingCustomer?.credit_limit !== null
      ? String(existingCustomer.credit_limit)
      : ""
  );
  const [creditDays, setCreditDays] = useState(() =>
    existingCustomer?.credit_days !== undefined && existingCustomer?.credit_days !== null
      ? String(existingCustomer.credit_days)
      : ""
  );
  const [creditTouched, setCreditTouched] = useState(() => Boolean(isEdit));
  const [notes, setNotes] = useState(() => existingCustomer?.notes || "");

  // Optional Opening Ledger Balance (Create mode only)
  const [openingBalanceSide, setOpeningBalanceSide] = useState("debit");
  const [openingBalanceAmt, setOpeningBalanceAmt] = useState("");
  const [openingBalanceDate, setOpeningBalanceDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [openingBalanceDesc, setOpeningBalanceDesc] = useState("");

  // Repeatable Sub-resource Builders (Addresses, Contacts, KYC Docs)
  const [addresses, setAddresses] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [docs, setDocs] = useState([]);

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [isRefreshingLookups, setIsRefreshingLookups] = useState(false);
  const [errors, setErrors] = useState({});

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
      { value: "", label: "No Group / Standard Cash & Carry" },
      ...groups.map((g) => ({
        value: String(g.id),
        label: g.group_name,
        sub: `${g.group_code} • ₹${g.default_credit_limit ?? 0} / ${g.default_credit_days ?? 0}d`,
      })),
    ],
    [groups]
  );

  const createCustomerMut = useCreateCustomer();
  const updateCustomerMut = useUpdateCustomer();
  const createGroupMut = useCreateCustomerGroup();
  const createAddrMut = useCreateCustomerAddress();
  const createContactMut = useCreateCustomerContact();
  const createDocMut = useCreateCustomerDocument();
  const createTxMut = useCreateCustomerTransaction();

  const isSaving =
    createCustomerMut.isPending ||
    updateCustomerMut.isPending ||
    createAddrMut.isPending ||
    createContactMut.isPending ||
    createDocMut.isPending ||
    createTxMut.isPending;

  const suggestedDisplayName = deriveCustomerDisplayName({
    customer_type: customerType,
    first_name: firstName,
    last_name: lastName,
    business_name: businessName,
    display_name: "",
  });

  const handleGroupChange = (val) => {
    setCustomerGroupId(val);
    if (!creditTouched && !isEdit) {
      const picked = groups.find((g) => String(g.id) === String(val));
      if (picked) {
        setCreditLimit(String(picked.default_credit_limit ?? 0));
        setCreditDays(String(picked.default_credit_days ?? 0));
      }
    }
  };

  const handleRefreshLookups = async () => {
    setIsRefreshingLookups(true);
    try {
      await queryClient.invalidateQueries({ queryKey: queryKeys.customerGroups.all });
      toast.success("Customer groups refreshed.");
    } finally {
      setIsRefreshingLookups(false);
    }
  };

  const updateAddressRow = (key, field, value) => {
    setAddresses((prev) =>
      prev.map((row) => {
        if (field === "is_default_billing" && value === true) {
          return row.key === key
            ? { ...row, is_default_billing: true }
            : { ...row, is_default_billing: false };
        }
        if (field === "is_default_shipping" && value === true) {
          return row.key === key
            ? { ...row, is_default_shipping: true }
            : { ...row, is_default_shipping: false };
        }
        if (row.key !== key) return row;
        if (field === "state") {
          const match = INDIAN_STATES.find((s) => s.name === value);
          return {
            ...row,
            state: value,
            state_code: match ? match.code : row.state_code,
          };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const updateContactRow = (key, field, value) => {
    setContacts((prev) =>
      prev.map((row) => {
        if (field === "is_primary" && value === true) {
          return row.key === key ? { ...row, is_primary: true } : { ...row, is_primary: false };
        }
        return row.key === key ? { ...row, [field]: value } : row;
      })
    );
  };

  const updateDocRow = (key, field, value) => {
    setDocs((prev) => prev.map((d) => (d.key === key ? { ...d, [field]: value } : d)));
  };

  const validate = () => {
    const next = {};
    if (!isEdit && canSelectCompany && !companyId) {
      next.company = "Target company entity is required.";
    }
    if (!displayName.trim() && !businessName.trim() && !firstName.trim()) {
      next.displayName = "Provide Display Name, Business Name, or First Name.";
    }
    if (customerCode.trim() && !/^[A-Za-z0-9_-]+$/.test(customerCode.trim())) {
      next.customerCode = "Customer code allows letters, numbers, hyphens, and underscores only.";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Invalid email format.";
    }
    const cleanGstin = gstin.trim().toUpperCase();
    if (cleanGstin && !GSTIN_REGEX.test(cleanGstin)) {
      next.gstin = "Invalid 15-character Indian GSTIN (e.g. 33ABCDE1234F1Z5).";
    }
    const cleanPan = panNumber.trim().toUpperCase();
    if (cleanPan && !PAN_REGEX.test(cleanPan)) {
      next.panNumber = "Invalid 10-character PAN (e.g. ABCDE1234F).";
    }
    if (creditLimit !== "" && (Number.isNaN(Number(creditLimit)) || Number(creditLimit) < 0)) {
      next.creditLimit = "Credit limit cannot be negative.";
    }
    if (
      creditDays !== "" &&
      (Number.isNaN(Number(creditDays)) ||
        !Number.isInteger(Number(creditDays)) ||
        Number(creditDays) < 0)
    ) {
      next.creditDays = "Credit days must be a non-negative integer.";
    }

    addresses.forEach((a, idx) => {
      if (!a.address_line1.trim() || !a.city.trim() || !a.state.trim()) {
        next[`addr_${a.key}`] = `Address #${idx + 1} requires Address Line 1, City, and State.`;
      }
    });

    contacts.forEach((c, idx) => {
      if (!c.contact_name.trim()) {
        next[`contact_${c.key}`] = `Contact #${idx + 1} requires Contact Name.`;
      } else if (c.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) {
        next[`contact_${c.key}`] = `Contact #${idx + 1} has invalid email format.`;
      }
    });

    docs.forEach((d, idx) => {
      if (d.mode === "file" && !d.file) {
        next[`doc_${d.key}`] = `Document #${idx + 1} needs a selected file.`;
      } else if (d.mode === "metadata" && !d.file_name.trim()) {
        next[`doc_${d.key}`] = `Document #${idx + 1} needs a File Name.`;
      }
    });

    return next;
  };

  const handleSave = async (asDraft = false) => {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error("Please resolve highlighted validation errors.");
      return;
    }

    const resolvedDisplayName = displayName.trim() || suggestedDisplayName;
    const effectiveStatus = asDraft ? CUSTOMER_STATUSES.INACTIVE : status;

    const payload = {
      ...(!isEdit && effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
      customer_group_id: customerGroupId ? Number(customerGroupId) : null,
      ...(customerCode.trim() ? { customer_code: customerCode.trim().toUpperCase() } : {}),
      customer_type: customerType,
      first_name: firstName.trim() || null,
      last_name: lastName.trim() || null,
      business_name: businessName.trim() || null,
      display_name: resolvedDisplayName,
      phone: phone.trim() || null,
      alternate_phone: alternatePhone.trim() || null,
      email: email.trim() ? email.trim().toLowerCase() : null,
      gender: gender.trim() || null,
      date_of_birth: dateOfBirth || null,
      anniversary_date: anniversaryDate || null,
      gst_registration_type: gstRegType,
      gstin: gstin.trim() ? gstin.trim().toUpperCase() : null,
      pan_number: panNumber.trim() ? panNumber.trim().toUpperCase() : null,
      ...(creditLimit !== "" ? { credit_limit: Number(creditLimit) } : {}),
      ...(creditDays !== "" ? { credit_days: parseInt(creditDays, 10) } : {}),
      notes: notes.trim() || null,
      status: effectiveStatus,
    };

    const addressPayloads = addresses.map((a) => ({
      address_type: a.address_type,
      address_name: a.address_name.trim() || null,
      contact_person: a.contact_person.trim() || null,
      phone: a.phone.trim() || null,
      address_line1: a.address_line1.trim(),
      address_line2: a.address_line2.trim() || null,
      landmark: a.landmark.trim() || null,
      city: a.city.trim(),
      district: a.district.trim() || null,
      state: a.state.trim(),
      state_code: a.state_code.trim() ? a.state_code.trim().toUpperCase() : null,
      postal_code: a.postal_code.trim() || null,
      country: a.country.trim() || "India",
      is_default_billing: Boolean(a.is_default_billing),
      is_default_shipping: Boolean(a.is_default_shipping),
      is_active: true,
    }));

    const contactPayloads = contacts.map((c) => ({
      contact_name: c.contact_name.trim(),
      designation: c.designation.trim() || null,
      phone: c.phone.trim() || null,
      alternate_phone: c.alternate_phone.trim() || null,
      email: c.email.trim() ? c.email.trim().toLowerCase() : null,
      is_primary: Boolean(c.is_primary),
      is_active: true,
    }));

    try {
      let savedCustomer;
      if (isEdit) {
        const res = await updateCustomerMut.mutateAsync({
          id: existingCustomer.id,
          data: payload,
        });
        savedCustomer = res?.data || res || existingCustomer;

        for (const addr of addressPayloads) {
          await createAddrMut.mutateAsync({
            ...addr,
            company_id: Number(savedCustomer.company_id || effectiveCompanyId),
            customer_id: Number(savedCustomer.id),
          });
        }
        for (const ct of contactPayloads) {
          await createContactMut.mutateAsync({
            ...ct,
            company_id: Number(savedCustomer.company_id || effectiveCompanyId),
            customer_id: Number(savedCustomer.id),
          });
        }
      } else {
        const createBody = {
          ...payload,
          ...(addressPayloads.length > 0 ? { addresses: addressPayloads } : {}),
          ...(contactPayloads.length > 0 ? { contacts: contactPayloads } : {}),
        };
        const res = await createCustomerMut.mutateAsync(createBody);
        savedCustomer = res?.data || res;

        const obVal = Number(openingBalanceAmt || 0);
        if (obVal > 0 && savedCustomer?.id) {
          await createTxMut.mutateAsync({
            company_id: Number(savedCustomer.company_id || effectiveCompanyId),
            customer_id: Number(savedCustomer.id),
            transaction_type: "opening_balance",
            ...(openingBalanceDate ? { transaction_date: openingBalanceDate } : {}),
            debit_amount: openingBalanceSide === "debit" ? obVal : 0,
            credit_amount: openingBalanceSide === "credit" ? obVal : 0,
            description:
              openingBalanceDesc.trim() ||
              `Initial opening ${openingBalanceSide === "debit" ? "receivable" : "advance"} balance`,
          });
        }
      }

      if (docs.length > 0 && savedCustomer?.id) {
        for (const d of docs) {
          await createDocMut.mutateAsync({
            company_id: Number(savedCustomer.company_id || effectiveCompanyId),
            customer_id: Number(savedCustomer.id),
            document_type: d.document_type,
            document_number: d.document_number.trim() || null,
            remarks: d.remarks.trim() || null,
            ...(d.mode === "file"
              ? { file: d.file }
              : {
                  file_name: d.file_name.trim(),
                  file_key: d.file_url.trim() || d.file_name.trim(),
                  file_url: d.file_url.trim() || null,
                }),
          });
        }
      }

      toast.success(
        isEdit
          ? `Customer "${resolvedDisplayName}" updated successfully.`
          : `Customer "${resolvedDisplayName}" created successfully.`
      );
      navigate(savedCustomer?.id ? `/customers/${savedCustomer.id}` : ROUTES.CUSTOMERS);
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to save customer."));
    }
  };

  const previewName = displayName.trim() || suggestedDisplayName || "New Customer";
  const selectedGroup = groups.find((g) => String(g.id) === String(customerGroupId));

  return (
    <div className="min-h-screen pb-24 animate-in fade-in-50 duration-200 space-y-6">
      {/* Top Action Header Bar matching ProductFormPage */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-base-200">
        <div className="flex items-center gap-3">
          <Link
            to={isEdit && existingCustomer?.id ? `/customers/${existingCustomer.id}` : ROUTES.CUSTOMERS}
            className="w-10 h-10 rounded-2xl bg-base-200/80 hover:bg-base-200 text-base-content/70 hover:text-base-content flex items-center justify-center transition-all shadow-2xs"
            aria-label="Back to Customers"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold shadow-2xs">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-base-content tracking-tight">
                {isEdit ? "Edit Customer" : "Add New Customer"}
              </h1>
              <p className="text-xs text-base-content/55 hidden sm:block">
                Configure customer identity, buyer tier, GSTIN compliance, addresses, contacts & KYC documents
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {!isEdit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={FileText}
              onClick={() => handleSave(true)}
              disabled={isSaving}
            >
              Save Inactive
            </Button>
          )}
          <Button
            type="button"
            variant="clip-six"
            size="sm"
            icon={Check}
            onClick={() => handleSave(false)}
            loading={isSaving}
          >
            {isEdit ? "Save Changes" : "Add Customer"}
          </Button>
        </div>
      </div>

      {/* TOP 12-COL GRID: Master Details (7) + Profile Preview & Tax/Credit Policy (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7): Core Customer Profile */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-base-100 rounded-3xl border border-base-300 p-6 sm:p-7 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-base-200 pb-3">
              <h2 className="text-base font-bold text-base-content tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                Customer Master Details
              </h2>
              <span className="text-[11px] font-mono text-base-content/45 uppercase">
                Identity & Segmentation
              </span>
            </div>

            {/* Company Entity */}
            {!isEdit && canSelectCompany ? (
              <CompanySelect
                value={companyId}
                onChange={(val) => {
                  setCompanyId(val ? String(val) : "");
                  setCustomerGroupId("");
                  if (errors.company) setErrors((p) => ({ ...p, company: undefined }));
                }}
                error={errors.company}
                required={true}
                placeholder="-- Select Target Company --"
                helperText="Select the store or company this customer account belongs to."
              />
            ) : (
              <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Building className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-base-content/50 uppercase tracking-wider block">
                      Target Company Entity
                    </span>
                    <span className="text-xs font-bold text-base-content">
                      {existingCustomer?.company_name ||
                        authUser?.companyName ||
                        authUser?.company_name ||
                        (effectiveCompanyId ? `Company #${effectiveCompanyId}` : "Assigned Company")}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {isEdit ? "Locked Tenant" : "Auto Assigned"}
                </span>
              </div>
            )}

            {/* Code + Type Toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-base-content/75">Customer Code</label>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    Optional / Auto
                  </span>
                </div>
                <input
                  type="text"
                  value={customerCode}
                  onChange={(e) => {
                    setCustomerCode(e.target.value.toUpperCase());
                    if (errors.customerCode) setErrors((p) => ({ ...p, customerCode: undefined }));
                  }}
                  placeholder="Auto (e.g. CUS-0001)"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-200/40 border font-mono font-bold text-base-content focus:outline-none ${
                    errors.customerCode
                      ? "border-rose-500"
                      : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.customerCode && (
                  <p className="text-xs text-rose-500">{errors.customerCode}</p>
                )}
              </div>

              <div className="sm:col-span-7 space-y-1.5">
                <label className="text-xs font-bold text-base-content/75 block">
                  Customer Type
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-base-200 border border-base-300">
                  {[
                    { id: CUSTOMER_TYPES.INDIVIDUAL, label: "Individual / Retail", icon: User },
                    { id: CUSTOMER_TYPES.BUSINESS, label: "Business / Wholesale", icon: Building2 },
                  ].map((opt) => {
                    const active = customerType === opt.id;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCustomerType(opt.id)}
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
            </div>

            {/* Customer Group with Quick + Add Group & Refresh */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-base-content/75">
                  Customer Group & Tier
                </span>
                <div className="flex items-center gap-1.5">
                  <div className="tooltip tooltip-bottom" data-tip="Sync Customer Groups">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={RefreshCw}
                      onClick={handleRefreshLookups}
                      loading={isRefreshingLookups}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="clip-six"
                    size="sm"
                    icon={Plus}
                    onClick={() => setGroupModalOpen(true)}
                  >
                    Add Group
                  </Button>
                </div>
              </div>

              <FormSelect
                label="Customer Group"
                value={customerGroupId}
                options={groupOptions}
                onChange={handleGroupChange}
                placeholder={
                  effectiveCompanyId ? "— Select Customer Group —" : "Select Company first"
                }
                disabled={!effectiveCompanyId}
                badge={`${groups.length} active`}
              />
            </div>

            {/* Identity Names */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {customerType === CUSTOMER_TYPES.BUSINESS && (
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-base-content/75">
                    Business / Boutique Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Sri Lakshmi Textiles & Silks Pvt Ltd"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content/75">First Name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content/75">Last Name</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-base-content/75">
                  Display / Ledger Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    if (errors.displayName) setErrors((p) => ({ ...p, displayName: undefined }));
                  }}
                  placeholder={suggestedDisplayName || "Name printed on bills & khata ledger"}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border focus:outline-none ${
                    errors.displayName
                      ? "border-rose-500"
                      : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.displayName && (
                  <p className="text-xs text-rose-500">{errors.displayName}</p>
                )}
              </div>
            </div>

            {/* Phone, Alt Phone, Email */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content/75">Mobile / Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content/75">Alternate Phone</label>
                <input
                  type="text"
                  value={alternatePhone}
                  onChange={(e) => setAlternatePhone(e.target.value)}
                  placeholder="WhatsApp / Landline"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content/75">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="accounts@boutique.in"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border focus:outline-none ${
                    errors.email ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.email && <p className="text-xs text-rose-500">{errors.email}</p>}
              </div>
            </div>

            {/* Personal Milestones & Gender */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormSelect
                label="Gender"
                value={gender}
                options={[
                  { value: "Female", label: "Female" },
                  { value: "Male", label: "Male" },
                  { value: "Other", label: "Other" },
                ]}
                onChange={setGender}
                placeholder="Select gender..."
                searchable={false}
              />

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content/75 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-base-content/45" /> Date of Birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content/75 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-base-content/45" /> Anniversary Date
                </label>
                <input
                  type="date"
                  value={anniversaryDate}
                  onChange={(e) => setAnniversaryDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-base-content/75">
                Customer Notes & Fit Preferences
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery preferences, alteration measurements, billing remarks..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
              />
            </div>

            {/* Account Status Cards */}
            <div className="pt-3 border-t border-base-200 space-y-2">
              <label className="text-xs font-bold text-base-content/75 block">
                Account Operational Status
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    id: "active",
                    title: "Active",
                    sub: "POS & credit ready",
                    ring: "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300",
                  },
                  {
                    id: "inactive",
                    title: "Inactive",
                    sub: "Dormant account",
                    ring: "border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-300",
                  },
                  {
                    id: "blocked",
                    title: "Blocked",
                    sub: "Hold credit sales",
                    ring: "border-rose-500/40 bg-rose-500/5 text-rose-700 dark:text-rose-300",
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatus(opt.id)}
                    className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                      status === opt.id
                        ? `${opt.ring} ring-1 ring-primary/30`
                        : "border-base-300 bg-base-100 hover:bg-base-200/40"
                    }`}
                  >
                    <p className="text-xs font-extrabold">{opt.title}</p>
                    <p className="text-[10px] opacity-75">{opt.sub}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5): Live Summary Preview + GST Tax & Credit Policy + Opening Balance */}
        <div className="lg:col-span-5 space-y-6">
          {/* Live Identity Card Preview */}
          <div className="bg-base-100 rounded-3xl border border-base-300 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3.5">
              <CustomerThumb name={previewName} customerType={customerType} size="lg" />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                  Live Customer Card
                </span>
                <h3 className="text-base font-black text-base-content truncate">{previewName}</h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs">
                  <span className="px-2 py-0.5 rounded bg-base-200 font-mono font-bold text-[11px]">
                    {customerCode.trim() || "AUTO-CODE"}
                  </span>
                  {selectedGroup && (
                    <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-bold text-[11px]">
                      {selectedGroup.group_name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-base-200 text-xs">
              <div className="p-2.5 rounded-xl bg-base-200/50">
                <span className="text-[10px] text-base-content/50 uppercase font-bold block">
                  Credit Limit
                </span>
                <span className="font-mono font-black text-base-content">
                  {creditLimit !== ""
                    ? formatCurrency(creditLimit, false)
                    : selectedGroup
                    ? formatCurrency(selectedGroup.default_credit_limit, false)
                    : "₹0"}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-base-200/50">
                <span className="text-[10px] text-base-content/50 uppercase font-bold block">
                  Credit Terms
                </span>
                <span className="font-mono font-black text-base-content">
                  {creditDays !== ""
                    ? `${creditDays} Days`
                    : selectedGroup
                    ? `${selectedGroup.default_credit_days} Days`
                    : "0 Days"}
                </span>
              </div>
            </div>
          </div>

          {/* GST & Credit Policy Card */}
          <div className="bg-base-100 rounded-3xl border border-base-300 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-base-200 pb-3">
              <h2 className="text-base font-bold text-base-content flex items-center gap-2">
                <Receipt className="w-4 h-4 text-primary" />
                GST Tax & Credit Policy
              </h2>
            </div>

            <FormSelect
              label="GST Registration Type"
              value={gstRegType}
              options={Object.entries(GST_TYPE_LABELS).map(([k, v]) => ({ value: k, label: v }))}
              onChange={setGstRegType}
              searchable={false}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-base-content/75">GSTIN (15-char)</label>
                <input
                  type="text"
                  maxLength={15}
                  value={gstin}
                  onChange={(e) => {
                    setGstin(e.target.value.toUpperCase());
                    if (errors.gstin) setErrors((p) => ({ ...p, gstin: undefined }));
                  }}
                  placeholder="33ABCDE1234F1Z5"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-100 border font-mono text-sm ${
                    errors.gstin ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.gstin && <p className="text-[11px] text-rose-500">{errors.gstin}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-base-content/75">PAN Number</label>
                <input
                  type="text"
                  maxLength={10}
                  value={panNumber}
                  onChange={(e) => {
                    setPanNumber(e.target.value.toUpperCase());
                    if (errors.panNumber) setErrors((p) => ({ ...p, panNumber: undefined }));
                  }}
                  placeholder="ABCDE1234F"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-100 border font-mono text-sm ${
                    errors.panNumber ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.panNumber && (
                  <p className="text-[11px] text-rose-500">{errors.panNumber}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 pt-2 border-t border-base-200">
              <div className="space-y-1">
                <label className="text-xs font-bold text-base-content/75">Credit Limit (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={creditLimit}
                  onChange={(e) => {
                    setCreditTouched(true);
                    setCreditLimit(e.target.value);
                  }}
                  placeholder={selectedGroup ? String(selectedGroup.default_credit_limit ?? 0) : "0"}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-100 border font-mono text-sm ${
                    errors.creditLimit ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.creditLimit && (
                  <p className="text-[11px] text-rose-500">{errors.creditLimit}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-base-content/75">Credit Days</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={creditDays}
                  onChange={(e) => {
                    setCreditTouched(true);
                    setCreditDays(e.target.value);
                  }}
                  placeholder={selectedGroup ? String(selectedGroup.default_credit_days ?? 0) : "0"}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-base-100 border font-mono text-sm ${
                    errors.creditDays ? "border-rose-500" : "border-base-300 focus:border-primary"
                  }`}
                />
                {errors.creditDays && (
                  <p className="text-[11px] text-rose-500">{errors.creditDays}</p>
                )}
              </div>
            </div>
          </div>

          {/* Opening Khata Balance (Create Mode Optional) */}
          {!isEdit && (
            <div className="bg-base-100 rounded-3xl border border-base-300 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-base-200 pb-3">
                <h2 className="text-base font-bold text-base-content flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-primary" />
                  Opening Khata Balance (Optional)
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-base-200 border border-base-300">
                {[
                  { id: "debit", label: "Receivable Due (Dr)" },
                  { id: "credit", label: "Customer Advance (Cr)" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOpeningBalanceSide(opt.id)}
                    className={`py-2 px-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      openingBalanceSide === opt.id
                        ? "bg-primary text-primary-content shadow-xs"
                        : "text-base-content/70 hover:text-base-content"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-base-content/75">Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={openingBalanceAmt}
                    onChange={(e) => setOpeningBalanceAmt(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-base-100 border border-base-300 font-mono text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-base-content/75">As-Of Date</label>
                  <input
                    type="date"
                    value={openingBalanceDate}
                    onChange={(e) => setOpeningBalanceDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-base-100 border border-base-300 text-sm"
                  />
                </div>
              </div>

              <input
                type="text"
                value={openingBalanceDesc}
                onChange={(e) => setOpeningBalanceDesc(e.target.value)}
                placeholder="Opening khata carry-forward narration..."
                className="w-full px-3.5 py-2 rounded-xl bg-base-100 border border-base-300 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* SECTION 3: BILLING & SHIPPING ADDRESSES */}
      <div className="bg-base-100 rounded-3xl border border-base-300 p-6 sm:p-7 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-base-content flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              Billing & Shipping Addresses
              {isEdit && existingCustomer?.addresses?.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-base-200 text-base-content/70">
                  {existingCustomer.addresses.length} saved
                </span>
              )}
            </h2>
            <p className="text-xs text-base-content/55 mt-0.5">
              Add one or more billing/delivery addresses with GST state codes.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={Plus}
            onClick={() =>
              setAddresses((prev) => [...prev, createEmptyAddressRow(prev.length === 0)])
            }
          >
            Add Address
          </Button>
        </div>

        {addresses.length === 0 ? (
          <p className="text-xs text-base-content/50 py-2">
            No new addresses queued. Click <strong>Add Address</strong> to attach billing or shipping destinations.
          </p>
        ) : (
          <div className="space-y-4">
            {addresses.map((addr, idx) => (
              <div
                key={addr.key}
                className="p-4 sm:p-5 rounded-2xl bg-base-200/35 border border-base-300 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    Address #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAddresses((p) => p.filter((x) => x.key !== addr.key))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>

                {errors[`addr_${addr.key}`] && (
                  <p className="text-xs text-rose-500 font-semibold">{errors[`addr_${addr.key}`]}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FormSelect
                    label="Address Type"
                    size="sm"
                    value={addr.address_type}
                    options={[
                      { value: "both", label: "Billing & Shipping" },
                      { value: "billing", label: "Billing Only" },
                      { value: "shipping", label: "Shipping Only" },
                    ]}
                    onChange={(v) => updateAddressRow(addr.key, "address_type", v)}
                    searchable={false}
                  />
                  <div>
                    <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                      Label (e.g. Boutique Showroom)
                    </label>
                    <input
                      type="text"
                      value={addr.address_name}
                      onChange={(e) => updateAddressRow(addr.key, "address_name", e.target.value)}
                      placeholder="Showroom / Warehouse"
                      className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                      Site Phone
                    </label>
                    <input
                      type="text"
                      value={addr.phone}
                      onChange={(e) => updateAddressRow(addr.key, "phone", e.target.value)}
                      placeholder="Delivery phone"
                      className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                      Address Line 1 <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={addr.address_line1}
                      onChange={(e) => updateAddressRow(addr.key, "address_line1", e.target.value)}
                      placeholder="Door no, street, complex"
                      className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                      Address Line 2 / Area
                    </label>
                    <input
                      type="text"
                      value={addr.address_line2}
                      onChange={(e) => updateAddressRow(addr.key, "address_line2", e.target.value)}
                      placeholder="Locality"
                      className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                      City <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={addr.city}
                      onChange={(e) => updateAddressRow(addr.key, "city", e.target.value)}
                      placeholder="City"
                      className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                    />
                  </div>
                  <FormSelect
                    label="State *"
                    size="sm"
                    value={addr.state}
                    options={INDIAN_STATES.map((s) => ({
                      value: s.name,
                      label: s.name,
                      sub: `Code ${s.code}`,
                    }))}
                    onChange={(v) => updateAddressRow(addr.key, "state", v)}
                    placeholder="Pick state..."
                    searchable={true}
                  />
                  <div>
                    <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                      State Code
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      value={addr.state_code}
                      onChange={(e) =>
                        updateAddressRow(addr.key, "state_code", e.target.value.toUpperCase())
                      }
                      placeholder="33"
                      className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                      Postal PIN
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={addr.postal_code}
                      onChange={(e) => updateAddressRow(addr.key, "postal_code", e.target.value)}
                      placeholder="641001"
                      className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addr.is_default_billing}
                      onChange={(e) =>
                        updateAddressRow(addr.key, "is_default_billing", e.target.checked)
                      }
                      className="checkbox checkbox-primary checkbox-xs"
                    />
                    Default Billing
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addr.is_default_shipping}
                      onChange={(e) =>
                        updateAddressRow(addr.key, "is_default_shipping", e.target.checked)
                      }
                      className="checkbox checkbox-primary checkbox-xs"
                    />
                    Default Shipping
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 4: CONTACTS & KYC DOCUMENTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Authorized Contacts */}
        <div className="bg-base-100 rounded-3xl border border-base-300 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-base-200 pb-3">
            <div>
              <h2 className="text-base font-bold text-base-content flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                Contact Persons
                {isEdit && existingCustomer?.contacts?.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-base-200 text-base-content/70">
                    {existingCustomer.contacts.length} saved
                  </span>
                )}
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={Plus}
              onClick={() =>
                setContacts((prev) => [...prev, createEmptyContactRow(prev.length === 0)])
              }
            >
              Add Contact
            </Button>
          </div>

          {contacts.length === 0 ? (
            <p className="text-xs text-base-content/50 py-2">
              No secondary contacts queued yet.
            </p>
          ) : (
            <div className="space-y-3">
              {contacts.map((ct, idx) => (
                <div
                  key={ct.key}
                  className="p-4 rounded-2xl bg-base-200/35 border border-base-300 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-primary">Contact #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setContacts((p) => p.filter((x) => x.key !== ct.key))}
                      className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                  {errors[`contact_${ct.key}`] && (
                    <p className="text-xs text-rose-500">{errors[`contact_${ct.key}`]}</p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={ct.contact_name}
                      onChange={(e) =>
                        updateContactRow(ct.key, "contact_name", e.target.value)
                      }
                      placeholder="Contact Name *"
                      className="px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                    />
                    <input
                      type="text"
                      value={ct.designation}
                      onChange={(e) =>
                        updateContactRow(ct.key, "designation", e.target.value)
                      }
                      placeholder="Designation (Buyer / Manager)"
                      className="px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                    />
                    <input
                      type="text"
                      value={ct.phone}
                      onChange={(e) => updateContactRow(ct.key, "phone", e.target.value)}
                      placeholder="Phone"
                      className="px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                    />
                    <input
                      type="email"
                      value={ct.email}
                      onChange={(e) => updateContactRow(ct.key, "email", e.target.value)}
                      placeholder="Email"
                      className="px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ct.is_primary}
                      onChange={(e) => updateContactRow(ct.key, "is_primary", e.target.checked)}
                      className="checkbox checkbox-primary checkbox-xs"
                    />
                    Primary Contact
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* KYC Documents */}
        <div className="bg-base-100 rounded-3xl border border-base-300 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-base-200 pb-3">
            <div>
              <h2 className="text-base font-bold text-base-content flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-indigo-600" />
                KYC & Trade Documents
                {isEdit && existingCustomer?.documents?.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-base-200 text-base-content/70">
                    {existingCustomer.documents.length} saved
                  </span>
                )}
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={Plus}
              onClick={() => setDocs((prev) => [...prev, createEmptyDocRow()])}
            >
              Add Document
            </Button>
          </div>

          {docs.length === 0 ? (
            <p className="text-xs text-base-content/50 py-2">
              No documents queued. Attach GST certificate, PAN, or agreement copies.
            </p>
          ) : (
            <div className="space-y-3">
              {docs.map((doc, idx) => (
                <div
                  key={doc.key}
                  className="p-4 rounded-2xl bg-base-200/35 border border-base-300 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-primary">Document #{idx + 1}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateDocRow(
                            doc.key,
                            "mode",
                            doc.mode === "file" ? "metadata" : "file"
                          )
                        }
                        className="text-[11px] font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <LinkIcon className="w-3 h-3" />
                        {doc.mode === "file" ? "Use URL instead" : "Upload File"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDocs((p) => p.filter((x) => x.key !== doc.key))}
                        className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                  {errors[`doc_${doc.key}`] && (
                    <p className="text-xs text-rose-500">{errors[`doc_${doc.key}`]}</p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <FormSelect
                      label="Document Type"
                      size="sm"
                      value={doc.document_type}
                      options={Object.entries(DOCUMENT_TYPE_LABELS).map(([k, v]) => ({
                        value: k,
                        label: v,
                      }))}
                      onChange={(v) => updateDocRow(doc.key, "document_type", v)}
                      searchable={false}
                    />
                    <div>
                      <label className="block text-[11px] font-bold text-base-content/70 mb-1">
                        Document No
                      </label>
                      <input
                        type="text"
                        value={doc.document_number}
                        onChange={(e) =>
                          updateDocRow(doc.key, "document_number", e.target.value)
                        }
                        placeholder="Number / Reference"
                        className="w-full px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                      />
                    </div>
                  </div>

                  {doc.mode === "file" ? (
                    <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-dashed border-base-300 bg-base-100 text-xs cursor-pointer hover:border-primary">
                      {doc.file ? (
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <DocumentFileThumb file={doc.file} size="sm" />
                          <div className="min-w-0 text-left">
                            <p className="truncate font-bold text-primary">{doc.file.name}</p>
                            <p className="text-[11px] text-base-content/55">
                              {formatFileSize(doc.file.size)} • Click to replace
                            </p>
                          </div>
                        </div>
                      ) : (
                        <>
                          <span className="truncate font-medium text-base-content/65">
                            Choose file (PDF, JPG, PNG, DOC up to 10MB)
                          </span>
                          <UploadCloud className="w-4 h-4 text-primary shrink-0" />
                        </>
                      )}
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.txt,.csv,.doc,.docx,.xls,.xlsx"
                        onChange={(e) =>
                          updateDocRow(doc.key, "file", e.target.files?.[0] || null)
                        }
                      />
                    </label>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={doc.file_name}
                        onChange={(e) => updateDocRow(doc.key, "file_name", e.target.value)}
                        placeholder="File name *"
                        className="px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                      />
                      <input
                        type="text"
                        value={doc.file_url}
                        onChange={(e) => updateDocRow(doc.key, "file_url", e.target.value)}
                        placeholder="https://..."
                        className="px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky Action Footer */}
      <div className="p-4 rounded-3xl bg-base-100 border border-base-300 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-base-content/60 flex items-center gap-2">
          <Users className="w-4 h-4 text-primary" />
          <span>
            Ready to save <strong className="text-base-content">{previewName}</strong> with{" "}
            {addresses.length} address(es), {contacts.length} contact(s), {docs.length} document(s).
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to={ROUTES.CUSTOMERS}>
            <Button type="button" variant="outline" size="sm" disabled={isSaving}>
              Cancel
            </Button>
          </Link>
          {!isEdit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={FileText}
              onClick={() => handleSave(true)}
              disabled={isSaving}
            >
              Save Inactive
            </Button>
          )}
          <Button
            type="button"
            variant="clip-six"
            size="sm"
            icon={Check}
            onClick={() => handleSave(false)}
            loading={isSaving}
          >
            {isEdit ? "Save Changes" : "Add Customer"}
          </Button>
        </div>
      </div>

      <CustomerGroupFormModal
        isOpen={groupModalOpen}
        defaultCompanyId={effectiveCompanyId}
        saving={createGroupMut.isPending}
        onClose={() => setGroupModalOpen(false)}
        onSubmit={async ({ payload }) => {
          try {
            const res = await createGroupMut.mutateAsync(payload);
            const created = res?.data || res;
            if (created?.id) {
              setCustomerGroupId(String(created.id));
              if (!creditTouched && !isEdit) {
                setCreditLimit(String(created.default_credit_limit ?? 0));
                setCreditDays(String(created.default_credit_days ?? 0));
              }
            }
            toast.success(`Customer group "${created?.group_name || payload.group_name}" created.`);
            return true;
          } catch (err) {
            toast.error(extractCustomerError(err, "Failed to create customer group."));
            return false;
          }
        }}
      />
    </div>
  );
}

