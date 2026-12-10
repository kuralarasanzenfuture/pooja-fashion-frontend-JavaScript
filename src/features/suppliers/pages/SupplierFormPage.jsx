import { useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Truck,
  Factory,
  User,
  Check,
  FileText,
  Plus,
  Trash2,
  Building,
  MapPin,
  UserCheck,
  Landmark,
  UploadCloud,
  Receipt,
  RefreshCw,
  Wallet,
  Link as LinkIcon,
  AlertCircle,
  Lock,
} from "lucide-react";
import { toast } from "../../../common/components/toast/index.js";
import { Button } from "../../../common/components/ui/buttons/index.js";
import DocumentFileThumb from "../../../common/components/DocumentFileThumb.jsx";
import { ROUTES } from "../../../constants/routes.js";
import { queryKeys } from "../../../query/queryKeys.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import {
  useSupplierSummary,
  useCreateSupplier,
  useUpdateSupplier,
} from "../hooks/useSuppliers.js";
import {
  useAllSupplierGroups,
  useCreateSupplierGroup,
} from "../hooks/useSupplierGroups.js";
import { createSupplierDocument } from "../services/supplierDocumentService.js";
import SupplierGroupFormModal from "../components/SupplierGroupFormModal.jsx";
import SupplierThumb from "../components/SupplierThumb.jsx";
import SupplierGroupBadge from "../components/SupplierGroupBadge.jsx";
import {
  SUPPLIER_TYPES,
  SUPPLIER_STATUSES,
  SUPPLIER_GST_TYPES,
  SUPPLIER_GST_LABELS,
  SUPPLIER_ADDRESS_TYPES,
  SUPPLIER_ADDRESS_LABELS,
  SUPPLIER_BANK_ACCOUNT_TYPES,
  SUPPLIER_BANK_TYPE_LABELS,
  SUPPLIER_DOCUMENT_TYPES,
  SUPPLIER_DOCUMENT_LABELS,
  OPENING_BALANCE_TYPES,
  INDIAN_STATES,
  GSTIN_REGEX,
  PAN_REGEX,
  IFSC_REGEX,
  extractList,
  extractSupplierError,
  deriveSupplierDisplayName,
  formatFileSize,
} from "../utils/supplierHelper.js";

const uid = () => Math.random().toString(36).slice(2, 9);

const createEmptyAddressRow = (isFirst = false) => ({
  key: uid(),
  address_type: SUPPLIER_ADDRESS_TYPES.OFFICE,
  address_name: isFirst ? "Head Office / Mill" : "",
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

const createEmptyBankRow = (isFirst = false) => ({
  key: uid(),
  bank_name: "",
  branch_name: "",
  account_holder_name: "",
  account_number: "",
  account_type: SUPPLIER_BANK_ACCOUNT_TYPES.CURRENT,
  ifsc_code: "",
  upi_id: "",
  is_primary: isFirst,
});

const createEmptyDocRow = () => ({
  key: uid(),
  mode: "file",
  document_type: SUPPLIER_DOCUMENT_TYPES.GST,
  document_number: "",
  expiry_date: "",
  file: null,
  file_name: "",
  file_url: "",
});

/**
 * SupplierFormPage
 * Full-page Supplier creation & edit workspace supporting inline offices/godowns,
 * contacts, settlement bank accounts, KYC document uploads, and opening AP balances.
 */
export default function SupplierFormPage({ mode = "create" }) {
  const { id } = useParams();
  const isEdit = mode === "edit" || Boolean(id);

  const {
    data: summaryResp,
    isLoading,
    isError,
    error,
  } = useSupplierSummary(id, { enabled: isEdit });
  const existingSupplier = summaryResp?.data || summaryResp || null;

  if (isEdit && isLoading) {
    return (
      <div className="min-h-[450px] flex flex-col items-center justify-center gap-3">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="text-xs font-semibold text-base-content/60">
          Loading supplier profile for editing...
        </p>
      </div>
    );
  }

  if (isEdit && (isError || !existingSupplier)) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-base-content">Supplier Not Found</h2>
        <p className="text-xs text-base-content/60 max-w-md">
          {extractSupplierError(error, "Could not load supplier details.")}
        </p>
        <Link to={ROUTES.SUPPLIERS} className="btn btn-outline btn-sm rounded-xl">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Suppliers
        </Link>
      </div>
    );
  }

  return (
    <SupplierFormWorkspace
      key={isEdit ? `edit-${existingSupplier.id}` : "create"}
      isEdit={isEdit}
      supplierId={id}
      existingSupplier={existingSupplier}
    />
  );
}

function SupplierFormWorkspace({ isEdit, supplierId, existingSupplier }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(() => {
    if (isEdit && existingSupplier) {
      return {
        company_id: String(existingSupplier.company_id || userCompanyId || ""),
        supplier_group_id: existingSupplier.supplier_group_id
          ? String(existingSupplier.supplier_group_id)
          : "",
        supplier_code: existingSupplier.supplier_code || "",
        supplier_type: existingSupplier.supplier_type || SUPPLIER_TYPES.BUSINESS,
        supplier_name: existingSupplier.supplier_name || "",
        display_name: existingSupplier.display_name || "",
        contact_person: existingSupplier.contact_person || "",
        phone: existingSupplier.phone || "",
        alternate_phone: existingSupplier.alternate_phone || "",
        email: existingSupplier.email || "",
        website: existingSupplier.website || "",
        gst_registration_type:
          existingSupplier.gst_registration_type || SUPPLIER_GST_TYPES.UNREGISTERED,
        gstin: existingSupplier.gstin || "",
        pan_number: existingSupplier.pan_number || "",
        credit_limit:
          existingSupplier.credit_limit !== undefined
            ? String(existingSupplier.credit_limit)
            : "",
        credit_days:
          existingSupplier.credit_days !== undefined ? String(existingSupplier.credit_days) : "",
        opening_balance: String(existingSupplier.opening_balance ?? 0),
        opening_balance_type:
          existingSupplier.opening_balance_type || OPENING_BALANCE_TYPES.PAYABLE,
        status: existingSupplier.status || SUPPLIER_STATUSES.ACTIVE,
        notes: existingSupplier.notes || "",
      };
    }

    return {
      company_id: String(userCompanyId || ""),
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
  });

  const [addresses, setAddresses] = useState(() => (isEdit ? [] : [createEmptyAddressRow(true)]));
  const [contacts, setContacts] = useState(() => (isEdit ? [] : []));
  const [bankAccounts, setBankAccounts] = useState(() => (isEdit ? [] : [createEmptyBankRow(true)]));
  const [documents, setDocuments] = useState(() => (isEdit ? [] : []));
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const createMut = useCreateSupplier();
  const updateMut = useUpdateSupplier();
  const createGroupMut = useCreateSupplierGroup();

  const effectiveCompany = form.company_id || userCompanyId || "";
  const { data: groupsResp } = useAllSupplierGroups(
    effectiveCompany
      ? { company_id: Number(effectiveCompany), is_active: true }
      : { is_active: true },
    { enabled: Boolean(effectiveCompany) || !canSelectCompany }
  );
  const groups = useMemo(() => extractList(groupsResp, ["supplier_groups"]), [groupsResp]);
  const selectedGroup = useMemo(
    () => groups.find((g) => String(g.id) === String(form.supplier_group_id)) || null,
    [groups, form.supplier_group_id]
  );

  const previewName = deriveSupplierDisplayName(form) || "New Supplier";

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

  const handleCreateInlineGroup = async ({ payload }) => {
    const res = await createGroupMut.mutateAsync(payload);
    const created = res?.data || res;
    if (created?.id) {
      setForm((p) => ({
        ...p,
        supplier_group_id: String(created.id),
        ...(p.credit_limit === "" ? { credit_limit: String(created.default_credit_limit ?? 0) } : {}),
        ...(p.credit_days === "" ? { credit_days: String(created.default_credit_days ?? 0) } : {}),
      }));
    }
    toast.success(`Supplier group "${payload.group_name}" created & selected.`);
    return true;
  };

  const updateAddress = (key, field, value) => {
    setAddresses((prev) =>
      prev.map((row) => {
        if (row.key !== key) {
          if (field === "is_default_billing" && value) return { ...row, is_default_billing: false };
          if (field === "is_default_shipping" && value) return { ...row, is_default_shipping: false };
          return row;
        }
        if (field === "state") {
          const match = INDIAN_STATES.find((s) => s.name === value);
          return { ...row, state: value, state_code: match ? match.code : row.state_code };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const updateContact = (key, field, value) => {
    setContacts((prev) =>
      prev.map((row) => {
        if (row.key !== key) {
          if (field === "is_primary" && value) return { ...row, is_primary: false };
          return row;
        }
        return { ...row, [field]: value };
      })
    );
  };

  const updateBank = (key, field, value) => {
    setBankAccounts((prev) =>
      prev.map((row) => {
        if (row.key !== key) {
          if (field === "is_primary" && value) return { ...row, is_primary: false };
          return row;
        }
        return { ...row, [field]: value };
      })
    );
  };

  const updateDoc = (key, patch) => {
    setDocuments((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!isEdit && canSelectCompany && !effectiveCompany) {
      setFormError("Please select a company.");
      return;
    }
    if (!form.supplier_name.trim()) {
      setFormError("Legal / mill supplier name is required.");
      return;
    }
    const gstin = form.gstin.trim().toUpperCase();
    if (gstin && !GSTIN_REGEX.test(gstin)) {
      setFormError("Invalid GSTIN format (expected 15-character GSTIN, e.g. 24ABCDE1234F1Z5).");
      return;
    }
    const pan = form.pan_number.trim().toUpperCase();
    if (pan && !PAN_REGEX.test(pan)) {
      setFormError("Invalid PAN format (expected 10-character PAN, e.g. ABCDE1234F).");
      return;
    }

    const filledBanks = !isEdit
      ? bankAccounts.filter(
          (b) => b.bank_name.trim() || b.account_number.trim() || b.account_holder_name.trim()
        )
      : [];
    for (const b of filledBanks) {
      if (!b.bank_name.trim() || !b.account_holder_name.trim() || !b.account_number.trim()) {
        setFormError("Each added bank account requires Bank Name, Holder Name, and Account Number.");
        return;
      }
      const ifsc = b.ifsc_code.trim().toUpperCase();
      if (ifsc && !IFSC_REGEX.test(ifsc)) {
        setFormError(`Invalid IFSC "${ifsc}" on bank "${b.bank_name}". Expected e.g. HDFC0001234.`);
        return;
      }
    }

    const filledAddresses = !isEdit
      ? addresses
          .filter((a) => a.address_line1.trim())
          .map((a) => ({
            address_type: a.address_type,
            address_name: a.address_name.trim() || null,
            contact_person: a.contact_person.trim() || null,
            phone: a.phone.trim() || null,
            address_line1: a.address_line1.trim(),
            address_line2: a.address_line2.trim() || null,
            city: a.city.trim() || null,
            district: a.district.trim() || null,
            state: a.state.trim() || null,
            state_code: a.state_code.trim() || null,
            postal_code: a.postal_code.trim() || null,
            country: a.country.trim() || "India",
            is_default_billing: a.is_default_billing,
            is_default_shipping: a.is_default_shipping,
            is_active: true,
          }))
      : [];

    const filledContacts = !isEdit
      ? contacts
          .filter((c) => c.contact_name.trim())
          .map((c) => ({
            contact_name: c.contact_name.trim(),
            designation: c.designation.trim() || null,
            phone: c.phone.trim() || null,
            alternate_phone: c.alternate_phone.trim() || null,
            email: c.email.trim() || null,
            is_primary: c.is_primary,
            is_active: true,
          }))
      : [];

    const mappedBanks = filledBanks.map((b) => ({
      bank_name: b.bank_name.trim(),
      branch_name: b.branch_name.trim() || null,
      account_holder_name: b.account_holder_name.trim(),
      account_number: b.account_number.trim(),
      account_type: b.account_type || SUPPLIER_BANK_ACCOUNT_TYPES.CURRENT,
      ifsc_code: b.ifsc_code.trim().toUpperCase() || null,
      upi_id: b.upi_id.trim() || null,
      is_primary: b.is_primary,
      is_active: true,
    }));

    const validDocs = !isEdit
      ? documents.filter((d) =>
          d.mode === "file" ? Boolean(d.file) : Boolean(d.file_name.trim() && d.file_url.trim())
        )
      : [];

    const displayName = deriveSupplierDisplayName(form);

    const payload = {
      ...(effectiveCompany && !isEdit ? { company_id: Number(effectiveCompany) } : {}),
      supplier_group_id: form.supplier_group_id ? Number(form.supplier_group_id) : null,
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
            ...(filledAddresses.length > 0 ? { addresses: filledAddresses } : {}),
            ...(filledContacts.length > 0 ? { contacts: filledContacts } : {}),
            ...(mappedBanks.length > 0 ? { bank_accounts: mappedBanks } : {}),
          }
        : {}),
      status: form.status,
      notes: form.notes.trim() || null,
    };

    setSubmitting(true);
    try {
      let targetSupplierId = supplierId;
      let targetCompanyId = effectiveCompany;

      if (isEdit) {
        await updateMut.mutateAsync({ id: supplierId, data: payload });
        toast.success(`Supplier "${payload.display_name}" updated.`);
      } else {
        const res = await createMut.mutateAsync(payload);
        const created = res?.data || res;
        targetSupplierId = created?.id;
        targetCompanyId = created?.company_id || effectiveCompany;

        let docFailures = 0;
        for (const d of validDocs) {
          try {
            await createSupplierDocument({
              company_id: targetCompanyId,
              supplier_id: targetSupplierId,
              document_type: d.document_type,
              document_number: d.document_number,
              expiry_date: d.expiry_date,
              file: d.mode === "file" ? d.file : null,
              file_name: d.mode === "link" ? d.file_name : d.file?.name || "",
              file_key: d.mode === "link" ? d.file_url : "",
              file_url: d.mode === "link" ? d.file_url : "",
            });
          } catch {
            docFailures += 1;
          }
        }

        if (docFailures > 0) {
          toast.warning(
            `Supplier created, but ${docFailures} document(s) failed to upload — retry on Documents tab.`
          );
        } else {
          toast.success(`Supplier "${created?.display_name || payload.supplier_name}" created.`);
        }
      }

      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
      if (targetSupplierId) {
        qc.invalidateQueries({ queryKey: queryKeys.suppliers.summary(String(targetSupplierId)) });
        navigate(`/suppliers/${targetSupplierId}`);
      } else {
        navigate(ROUTES.SUPPLIERS);
      }
    } catch (err) {
      setFormError(extractSupplierError(err, "Failed to save supplier."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Action Header */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate(isEdit ? `/suppliers/${supplierId}` : ROUTES.SUPPLIERS)}
          >
            Back
          </Button>
          <SupplierThumb
            name={previewName}
            supplierType={form.supplier_type}
            size="md"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-base-content tracking-tight truncate">
                {isEdit ? `Edit ${previewName}` : previewName}
              </h1>
              {selectedGroup && (
                <SupplierGroupBadge
                  name={selectedGroup.group_name}
                  code={selectedGroup.group_code}
                />
              )}
            </div>
            <p className="text-xs text-base-content/55 mt-0.5">
              {isEdit
                ? "Update legal firm details, GST compliance, and AP credit limits."
                : "Onboard a textile mill, weaver, or distributor with offices, bank accounts, KYC, and opening AP."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(isEdit ? `/suppliers/${supplierId}` : ROUTES.SUPPLIERS)}
          >
            Cancel
          </Button>
          <Button
            variant="clip-six"
            size="sm"
            icon={Check}
            loading={submitting}
            onClick={handleSubmit}
          >
            {isEdit ? "Save Changes" : "Create Supplier"}
          </Button>
        </div>
      </div>

      {formError && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Firm Ownership, Group Tier & Classification */}
        <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
              <Building className="w-4 h-4" /> 1. Firm Classification & Supplier Group
            </h2>
            <button
              type="button"
              onClick={() => setGroupModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> New Group Tier
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {canSelectCompany && !isEdit && (
              <CompanySelect
                label="Company *"
                value={form.company_id}
                onChange={(val) =>
                  setForm((p) => ({ ...p, company_id: val, supplier_group_id: "" }))
                }
              />
            )}

            <FormSelect
              label="Supplier Group / Tier"
              value={form.supplier_group_id}
              options={groups.map((g) => ({
                value: String(g.id),
                label: g.group_name,
                badge: g.group_code,
                sub: `₹${Number(g.default_credit_limit || 0).toLocaleString("en-IN")} • Net ${g.default_credit_days}d`,
              }))}
              onChange={handleGroupChange}
              placeholder="Select trade tier (auto-inherits credit terms)"
            />

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Supplier Type
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-base-200">
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, supplier_type: SUPPLIER_TYPES.BUSINESS }))}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    form.supplier_type === SUPPLIER_TYPES.BUSINESS
                      ? "bg-base-100 text-primary shadow-xs"
                      : "text-base-content/60"
                  }`}
                >
                  <Factory className="w-3.5 h-3.5" /> Mill / B2B
                </button>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, supplier_type: SUPPLIER_TYPES.INDIVIDUAL }))}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    form.supplier_type === SUPPLIER_TYPES.INDIVIDUAL
                      ? "bg-base-100 text-primary shadow-xs"
                      : "text-base-content/60"
                  }`}
                >
                  <User className="w-3.5 h-3.5" /> Weaver
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Identity & Contact Information */}
        <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
            <Truck className="w-4 h-4" /> 2. Legal Identity & Primary Contact
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                Legal / Mill Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Kanchipuram Handloom Weavers Co-op"
                value={form.supplier_name}
                onChange={(e) => setForm((p) => ({ ...p, supplier_name: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                Display / Ledger Name
              </label>
              <input
                type="text"
                placeholder="Defaults to Legal Name"
                value={form.display_name}
                onChange={(e) => setForm((p) => ({ ...p, display_name: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                Supplier Code
              </label>
              <div className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-200/55 text-xs sm:text-sm font-mono font-bold flex items-center justify-between gap-2 select-none">
                {isEdit ? (
                  <span className="text-primary">{form.supplier_code || "—"}</span>
                ) : (
                  <span className="text-base-content/55 font-sans font-semibold">
                    Auto-generated by server
                  </span>
                )}
                <Lock className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                Primary Contact Person
              </label>
              <input
                type="text"
                placeholder="Sales / Account Manager"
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
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                Alternate Phone
              </label>
              <input
                type="text"
                placeholder="Secondary number"
                value={form.alternate_phone}
                onChange={(e) => setForm((p) => ({ ...p, alternate_phone: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1">Email</label>
              <input
                type="email"
                placeholder="orders@supplier.com"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>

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

            <FormSelect
              label="Account Status"
              value={form.status}
              options={[
                { value: SUPPLIER_STATUSES.ACTIVE, label: "Active" },
                { value: SUPPLIER_STATUSES.INACTIVE, label: "Inactive" },
                { value: SUPPLIER_STATUSES.BLOCKED, label: "Blocked" },
              ]}
              onChange={(v) => setForm((p) => ({ ...p, status: v }))}
            />
          </div>
        </section>

        {/* 3. Tax Compliance, Credit Policy & Opening AP */}
        <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
            <Receipt className="w-4 h-4" /> 3. GST Compliance & Trade Credit Policy
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                placeholder="e.g. 24ABCDE1234F1Z5"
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
                placeholder="e.g. ABCDE1234F"
                value={form.pan_number}
                onChange={(e) =>
                  setForm((p) => ({ ...p, pan_number: e.target.value.toUpperCase() }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono uppercase text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                Credit Limit (₹)
              </label>
              <input
                type="number"
                min="0"
                placeholder="Inherits from group"
                value={form.credit_limit}
                onChange={(e) => setForm((p) => ({ ...p, credit_limit: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                Credit Days (Net)
              </label>
              <input
                type="number"
                min="0"
                placeholder="Inherits from group"
                value={form.credit_days}
                onChange={(e) => setForm((p) => ({ ...p, credit_days: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>

            {!isEdit && (
              <>
                <div>
                  <label className="block text-xs font-bold text-base-content/75 mb-1 flex items-center gap-1">
                    <Wallet className="w-3.5 h-3.5 text-primary" /> Opening Balance (₹)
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
                  label="Opening Balance Side"
                  value={form.opening_balance_type}
                  options={[
                    { value: OPENING_BALANCE_TYPES.PAYABLE, label: "Payable Cr (We Owe)" },
                    { value: OPENING_BALANCE_TYPES.ADVANCE, label: "Advance Dr (Paid Ahead)" },
                  ]}
                  onChange={(v) => setForm((p) => ({ ...p, opening_balance_type: v }))}
                />
              </>
            )}

            <div className={!isEdit ? "lg:col-span-1" : "lg:col-span-3"}>
              <label className="block text-xs font-bold text-base-content/75 mb-1">
                Notes / Dispatch Terms
              </label>
              <input
                type="text"
                placeholder="Transport preference, saree/fabric specialties..."
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </section>

        {/* Inline Multi-Entity Sections on Create Only */}
        {!isEdit && (
          <>
            {/* 4. Addresses */}
            <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> 4. Offices & Dispatch Warehouses (Optional)
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  icon={Plus}
                  onClick={() => setAddresses((p) => [...p, createEmptyAddressRow(false)])}
                >
                  Add Address
                </Button>
              </div>

              {addresses.map((addr, idx) => (
                <div
                  key={addr.key}
                  className="p-4 rounded-2xl border border-base-300 bg-base-200/25 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-base-content/70">
                      Address #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAddresses((p) => p.filter((x) => x.key !== addr.key))
                      }
                      className="text-rose-500 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <FormSelect
                      label="Type"
                      value={addr.address_type}
                      options={Object.values(SUPPLIER_ADDRESS_TYPES).map((t) => ({
                        value: t,
                        label: SUPPLIER_ADDRESS_LABELS[t] || t,
                      }))}
                      onChange={(v) => updateAddress(addr.key, "address_type", v)}
                    />
                    <div>
                      <label className="block text-xs font-bold text-base-content/75 mb-1">
                        Address Line 1
                      </label>
                      <input
                        type="text"
                        placeholder="Plot / Market shop no."
                        value={addr.address_line1}
                        onChange={(e) => updateAddress(addr.key, "address_line1", e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-base-content/75 mb-1">City</label>
                      <input
                        type="text"
                        placeholder="City"
                        value={addr.city}
                        onChange={(e) => updateAddress(addr.key, "city", e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium focus:outline-none focus:border-primary"
                      />
                    </div>
                    <FormSelect
                      label="State"
                      value={addr.state}
                      options={INDIAN_STATES.map((s) => ({
                        value: s.name,
                        label: s.name,
                        badge: s.code,
                      }))}
                      onChange={(v) => updateAddress(addr.key, "state", v)}
                      searchable={true}
                    />
                    <div>
                      <label className="block text-xs font-bold text-base-content/75 mb-1">
                        PIN Code
                      </label>
                      <input
                        type="text"
                        placeholder="6-digit PIN"
                        value={addr.postal_code}
                        onChange={(e) => updateAddress(addr.key, "postal_code", e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-base-300 bg-base-100 font-mono text-xs font-medium focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div className="flex items-end gap-4 pb-1 text-xs font-semibold">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={addr.is_default_billing}
                          onChange={(e) =>
                            updateAddress(addr.key, "is_default_billing", e.target.checked)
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
                            updateAddress(addr.key, "is_default_shipping", e.target.checked)
                          }
                          className="checkbox checkbox-secondary checkbox-xs"
                        />
                        Default Dispatch
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* 5. Contacts */}
            <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
                  <UserCheck className="w-4 h-4" /> 5. Sales & Accounts Contacts (Optional)
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  icon={Plus}
                  onClick={() =>
                    setContacts((p) => [...p, createEmptyContactRow(p.length === 0)])
                  }
                >
                  Add Contact
                </Button>
              </div>

              {contacts.map((ct, idx) => (
                <div
                  key={ct.key}
                  className="p-4 rounded-2xl border border-base-300 bg-base-200/25 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-base-content/70">
                      Contact #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setContacts((p) => p.filter((x) => x.key !== ct.key))}
                      className="text-rose-500 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      placeholder="Contact Name *"
                      value={ct.contact_name}
                      onChange={(e) => updateContact(ct.key, "contact_name", e.target.value)}
                      className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium focus:outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      placeholder="Designation"
                      value={ct.designation}
                      onChange={(e) => updateContact(ct.key, "designation", e.target.value)}
                      className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium focus:outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      placeholder="Phone"
                      value={ct.phone}
                      onChange={(e) => updateContact(ct.key, "phone", e.target.value)}
                      className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium focus:outline-none focus:border-primary"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="email"
                        placeholder="Email"
                        value={ct.email}
                        onChange={(e) => updateContact(ct.key, "email", e.target.value)}
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium focus:outline-none focus:border-primary"
                      />
                      <label className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={ct.is_primary}
                          onChange={(e) => updateContact(ct.key, "is_primary", e.target.checked)}
                          className="checkbox checkbox-primary checkbox-xs"
                        />
                        Primary
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* 6. Settlement Bank Accounts */}
            <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
                  <Landmark className="w-4 h-4" /> 6. Settlement Bank Accounts (Optional)
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  icon={Plus}
                  onClick={() =>
                    setBankAccounts((p) => [...p, createEmptyBankRow(p.length === 0)])
                  }
                >
                  Add Bank Account
                </Button>
              </div>

              {bankAccounts.map((bk, idx) => (
                <div
                  key={bk.key}
                  className="p-4 rounded-2xl border border-base-300 bg-base-200/25 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-base-content/70">
                      Bank Account #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBankAccounts((p) => p.filter((x) => x.key !== bk.key))}
                      className="text-rose-500 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="Bank Name * (e.g. HDFC Bank)"
                      value={bk.bank_name}
                      onChange={(e) => updateBank(bk.key, "bank_name", e.target.value)}
                      className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium focus:outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      placeholder="Account Holder Name *"
                      value={bk.account_holder_name}
                      onChange={(e) => updateBank(bk.key, "account_holder_name", e.target.value)}
                      className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium focus:outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      placeholder="Account Number *"
                      value={bk.account_number}
                      onChange={(e) => updateBank(bk.key, "account_number", e.target.value)}
                      className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 font-mono text-xs font-medium focus:outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      maxLength={11}
                      placeholder="IFSC Code (e.g. HDFC0001234)"
                      value={bk.ifsc_code}
                      onChange={(e) =>
                        updateBank(bk.key, "ifsc_code", e.target.value.toUpperCase())
                      }
                      className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 font-mono uppercase text-xs font-medium focus:outline-none focus:border-primary"
                    />
                    <FormSelect
                      label="Account Type"
                      value={bk.account_type}
                      options={Object.values(SUPPLIER_BANK_ACCOUNT_TYPES).map((t) => ({
                        value: t,
                        label: SUPPLIER_BANK_TYPE_LABELS[t] || t,
                      }))}
                      onChange={(v) => updateBank(bk.key, "account_type", v)}
                    />
                    <div className="flex items-end justify-between gap-2 pb-1">
                      <input
                        type="text"
                        placeholder="UPI ID (optional)"
                        value={bk.upi_id}
                        onChange={(e) => updateBank(bk.key, "upi_id", e.target.value)}
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-base-300 bg-base-100 font-mono text-xs font-medium focus:outline-none focus:border-primary"
                      />
                      <label className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={bk.is_primary}
                          onChange={(e) => updateBank(bk.key, "is_primary", e.target.checked)}
                          className="checkbox checkbox-primary checkbox-xs"
                        />
                        Primary
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* 7. Documents */}
            <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-black uppercase tracking-wider text-primary flex items-center gap-2">
                  <FileText className="w-4 h-4" /> 7. Compliance & KYC Documents (Optional)
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  icon={Plus}
                  onClick={() => setDocuments((p) => [...p, createEmptyDocRow()])}
                >
                  Attach Document
                </Button>
              </div>

              {documents.map((d) => (
                <div
                  key={d.key}
                  className="p-4 rounded-2xl border border-base-300 bg-base-200/25 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateDoc(d.key, { mode: "file" })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                          d.mode === "file"
                            ? "bg-primary text-primary-content"
                            : "bg-base-100 text-base-content/60"
                        }`}
                      >
                        <UploadCloud className="w-3 h-3" /> File
                      </button>
                      <button
                        type="button"
                        onClick={() => updateDoc(d.key, { mode: "link" })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                          d.mode === "link"
                            ? "bg-primary text-primary-content"
                            : "bg-base-100 text-base-content/60"
                        }`}
                      >
                        <LinkIcon className="w-3 h-3" /> URL Ref
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocuments((p) => p.filter((x) => x.key !== d.key))}
                      className="text-rose-500 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <FormSelect
                      label="Doc Type"
                      value={d.document_type}
                      options={Object.values(SUPPLIER_DOCUMENT_TYPES).map((t) => ({
                        value: t,
                        label: SUPPLIER_DOCUMENT_LABELS[t] || t,
                      }))}
                      onChange={(v) => updateDoc(d.key, { document_type: v })}
                    />
                    <input
                      type="text"
                      placeholder="Document Number"
                      value={d.document_number}
                      onChange={(e) => updateDoc(d.key, { document_number: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 font-mono text-xs font-medium"
                    />
                    <input
                      type="date"
                      value={d.expiry_date}
                      onChange={(e) => updateDoc(d.key, { expiry_date: e.target.value })}
                      title="Expiry Date"
                      className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium"
                    />
                  </div>

                  {d.mode === "file" ? (
                    <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 transition-colors text-xs cursor-pointer">
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.xls,.xlsx,.csv,.txt"
                        onChange={(e) => updateDoc(d.key, { file: e.target.files?.[0] || null })}
                        className="hidden"
                      />
                      {d.file ? (
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <DocumentFileThumb file={d.file} size="sm" />
                          <div className="min-w-0 text-left">
                            <p className="font-bold text-primary truncate">{d.file.name}</p>
                            <p className="text-[11px] text-base-content/55">
                              {formatFileSize(d.file.size)} • Click to replace
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between w-full text-base-content/60 font-medium">
                          <span>Choose PDF, Image, or Office Document</span>
                          <UploadCloud className="w-4 h-4 text-primary shrink-0" />
                        </div>
                      )}
                    </label>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="File Display Name *"
                        value={d.file_name}
                        onChange={(e) => updateDoc(d.key, { file_name: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 text-xs font-medium"
                      />
                      <input
                        type="text"
                        placeholder="Storage URL / Key *"
                        value={d.file_url}
                        onChange={(e) => updateDoc(d.key, { file_url: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-base-300 bg-base-100 font-mono text-xs font-medium"
                      />
                    </div>
                  )}
                </div>
              ))}
            </section>
          </>
        )}

        {/* Bottom Submit Footer */}
        <div className="flex items-center justify-between p-4 rounded-3xl border border-base-300 bg-base-100 shadow-xs">
          <div className="flex items-center gap-2 text-xs text-base-content/55">
            <RefreshCw className="w-3.5 h-3.5 text-primary" />
            <span>
              {isEdit
                ? "Changes update real-time supplier AP & GST records immediately."
                : "Offices, contacts, bank accounts, and opening AP save in one transaction."}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => navigate(isEdit ? `/suppliers/${supplierId}` : ROUTES.SUPPLIERS)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="clip-six" size="sm" icon={Check} loading={submitting}>
              {isEdit ? "Save Changes" : "Create Supplier"}
            </Button>
          </div>
        </div>
      </form>

      <SupplierGroupFormModal
        isOpen={groupModalOpen}
        defaultCompanyId={effectiveCompany}
        saving={createGroupMut.isPending}
        onClose={() => setGroupModalOpen(false)}
        onSubmit={handleCreateInlineGroup}
      />
    </div>
  );
}

