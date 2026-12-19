import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  ChevronLeft,
  ChevronRight,
  Bookmark,
  CircleCheck,
  Check,
  Eye,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "../../../../../common/components/toast/index.js";
import { selectCurrentUser } from "../../../../../redux/selectors/authSelectors.js";
import { useCompanies } from "../../../../company/hooks/useCompanies.js";
import { useAllDepartments } from "../../../departments/hooks/useDepartments.js";
import { useAllDesignations } from "../../../designations/hooks/useDesignations.js";
import {
  useCreateEmployee,
  useUpdateEmployee,
  useUploadEmployeePhoto,
  useDeleteEmployeePhoto,
} from "../../hooks/useEmployees.js";
import {
  useCreateBranchAssignment,
  useUpdateBranchAssignment,
  useDeleteBranchAssignment,
} from "../../hooks/useBranchAssignments.js";
import {
  useCreateEmergencyContact,
  useUpdateEmergencyContact,
  useDeleteEmergencyContact,
} from "../../hooks/useEmergencyContacts.js";
import {
  useCreateEmployeeBankAccount,
  useUpdateEmployeeBankAccount,
  useDeleteEmployeeBankAccount,
} from "../../hooks/useEmployeeBankAccounts.js";
import {
  useCreateEmployeeDocument,
  useDeleteEmployeeDocument,
} from "../../../documents/hooks/useEmployeeDocuments.js";
import {
  IFSC_REGEX,
  canUserSelectCompany,
  extractList,
  extractEmployeeError,
  formatIsoToSlashDate,
  parseSlashDateToIso,
  resolveEmployeeAssetUrl,
} from "../../../shared/utils/employeeHelper.js";
import { EmployeeWizardHeader } from "./WizardShared.jsx";
import {
  EMPLOYEE_WIZARD_STEPS,
  WIZARD_ANIMATION_CSS,
} from "./wizardConstants.js";
import WizardStepPersonal from "./WizardStepPersonal.jsx";
import WizardStepWorkBranch from "./WizardStepWorkBranch.jsx";
import WizardStepEmergencyBank from "./WizardStepEmergencyBank.jsx";
import WizardStepAddresses from "./WizardStepAddresses.jsx";
import WizardStepDocuments from "./WizardStepDocuments.jsx";

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const todayIso = () => new Date().toISOString().slice(0, 10);

function buildInitialWizardState(initialData, defaultCompanyId, userCompanyId) {
  const isEdit = Boolean(initialData?.id);
  if (isEdit && initialData) {
    return {
      company_id: initialData.company_id ? String(initialData.company_id) : "",
      user_id: initialData.user_id ? String(initialData.user_id) : "",
      employee_code: initialData.employee_code || "",
      first_name: initialData.first_name || "",
      middle_name: initialData.middle_name || "",
      last_name: initialData.last_name || "",
      email: initialData.email || "",
      mobile: initialData.mobile || "",
      alternate_mobile: initialData.alternate_mobile || "",
      gender: initialData.gender || "",
      date_of_birth: initialData.date_of_birth || "",
      dob_text: formatIsoToSlashDate(initialData.date_of_birth),
      blood_group: initialData.blood_group || "",
      photoPreview: resolveEmployeeAssetUrl(initialData.profile_image_url) || "",
      photoFile: null,
      photoRemoved: false,

      joining_date: initialData.joining_date || todayIso(),
      confirmation_date: initialData.confirmation_date || "",
      leaving_date: initialData.leaving_date || "",
      department_id: initialData.department_id ? String(initialData.department_id) : "",
      designation_id: initialData.designation_id ? String(initialData.designation_id) : "",
      employment_type: initialData.employment_type || "permanent",
      employment_status: initialData.employment_status || "active",
      reporting_manager_id: initialData.reporting_manager_id
        ? String(initialData.reporting_manager_id)
        : "",
      notes: initialData.notes || "",

      current_address_line1: initialData.current_address_line1 || "",
      current_address_line2: initialData.current_address_line2 || "",
      current_area: initialData.current_area || "",
      current_city: initialData.current_city || "",
      current_district: initialData.current_district || "",
      current_state: initialData.current_state || "",
      current_country: initialData.current_country || "India",
      current_postal_code: initialData.current_postal_code || "",

      permanent_address_same_as_current: Boolean(initialData.permanent_address_same_as_current),
      permanent_address_line1: initialData.permanent_address_line1 || "",
      permanent_address_line2: initialData.permanent_address_line2 || "",
      permanent_area: initialData.permanent_area || "",
      permanent_city: initialData.permanent_city || "",
      permanent_district: initialData.permanent_district || "",
      permanent_state: initialData.permanent_state || "",
      permanent_country: initialData.permanent_country || "India",
      permanent_postal_code: initialData.permanent_postal_code || "",

      branch_assignments: (initialData.branch_assignments || []).map((b) => ({
        key: `existing-br-${b.id}`,
        id: String(b.id),
        branch_id: b.branch_id ? String(b.branch_id) : "",
        is_primary: Boolean(b.is_primary),
        effective_from: b.effective_from || todayIso(),
        effective_to: b.effective_to || "",
        assignment_status: b.assignment_status || "active",
      })),

      emergency_contacts: (initialData.emergency_contacts || []).map((c) => ({
        key: `existing-ec-${c.id}`,
        id: String(c.id),
        contact_name: c.contact_name || "",
        relationship: c.relationship || "father",
        mobile: c.mobile || "",
        alternate_mobile: c.alternate_mobile || "",
        is_primary: Boolean(c.is_primary),
      })),

      bank_accounts: (initialData.bank_accounts || []).map((bk) => ({
        key: `existing-bk-${bk.id}`,
        id: String(bk.id),
        bank_name: bk.bank_name || "",
        branch_name: bk.branch_name || "",
        account_holder_name: bk.account_holder_name || "",
        account_number: bk.account_number || "",
        account_number_masked: bk.account_number_masked || "",
        account_number_editable: Boolean(bk.account_number),
        account_type: bk.account_type || "salary",
        ifsc_code: bk.ifsc_code || "",
        is_primary: Boolean(bk.is_primary),
        is_active: bk.is_active !== false,
      })),

      queuedDocs: [],
    };
  }

  return {
    company_id: String(defaultCompanyId || userCompanyId || ""),
    user_id: "",
    employee_code: "",
    first_name: "",
    middle_name: "",
    last_name: "",
    email: "",
    mobile: "",
    alternate_mobile: "",
    gender: "",
    date_of_birth: "",
    dob_text: "",
    blood_group: "",
    photoPreview: "",
    photoFile: null,
    photoRemoved: false,

    joining_date: todayIso(),
    confirmation_date: "",
    leaving_date: "",
    department_id: "",
    designation_id: "",
    employment_type: "permanent",
    employment_status: "active",
    reporting_manager_id: "",
    notes: "",

    current_address_line1: "",
    current_address_line2: "",
    current_area: "",
    current_city: "",
    current_district: "",
    current_state: "",
    current_country: "India",
    current_postal_code: "",

    permanent_address_same_as_current: false,
    permanent_address_line1: "",
    permanent_address_line2: "",
    permanent_area: "",
    permanent_city: "",
    permanent_district: "",
    permanent_state: "",
    permanent_country: "India",
    permanent_postal_code: "",

    branch_assignments: [],
    emergency_contacts: [],
    bank_accounts: [],
    queuedDocs: [],
  };
}

export default function EmployeeStepWizard({
  initialData = null,
  defaultCompanyId = "",
  isModal = false,
  onCancel,
  onSuccess,
  onViewEmployee,
}) {
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";
  const userCompanyName = user?.companyName || user?.company_name || "";
  const isEdit = Boolean(initialData?.id);

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany && !isEdit }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);
  const singleCompanyId = !isEdit && companies.length === 1 ? String(companies[0].id) : "";

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [completedSteps, setCompletedSteps] = useState(() => (isEdit ? [1, 2, 3, 4, 5] : []));
  const [errors, setErrors] = useState({});
  const [removedDocIds, setRemovedDocIds] = useState([]);
  const [savedResult, setSavedResult] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState(() =>
    buildInitialWizardState(initialData, defaultCompanyId, userCompanyId)
  );

  const effectiveCompanyId = isEdit
    ? String(initialData?.company_id || "")
    : canSelectCompany
    ? formData.company_id || singleCompanyId
    : String(userCompanyId || "");

  const dataWithEffectiveCompany = useMemo(
    () => ({ ...formData, company_id: effectiveCompanyId }),
    [formData, effectiveCompanyId]
  );

  const { data: deptsResp } = useAllDepartments(
    { ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}) },
    { enabled: Boolean(effectiveCompanyId) }
  );
  const departments = useMemo(() => extractList(deptsResp, ["departments"]), [deptsResp]);

  const { data: desigsResp } = useAllDesignations(
    { ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}) },
    { enabled: Boolean(effectiveCompanyId) }
  );
  const designations = useMemo(() => extractList(desigsResp, ["designations"]), [desigsResp]);

  // Mutations
  const createEmployeeMut = useCreateEmployee();
  const updateEmployeeMut = useUpdateEmployee();
  const uploadPhotoMut = useUploadEmployeePhoto();
  const deletePhotoMut = useDeleteEmployeePhoto();
  const createBranchMut = useCreateBranchAssignment();
  const updateBranchMut = useUpdateBranchAssignment();
  const deleteBranchMut = useDeleteBranchAssignment();
  const createContactMut = useCreateEmergencyContact();
  const updateContactMut = useUpdateEmergencyContact();
  const deleteContactMut = useDeleteEmergencyContact();
  const createBankMut = useCreateEmployeeBankAccount();
  const updateBankMut = useUpdateEmployeeBankAccount();
  const deleteBankMut = useDeleteEmployeeBankAccount();
  const createDocMut = useCreateEmployeeDocument();
  const deleteDocMut = useDeleteEmployeeDocument();

  const fullName = useMemo(
    () =>
      [formData.first_name, formData.middle_name, formData.last_name]
        .map((p) => (p ? String(p).trim() : ""))
        .filter(Boolean)
        .join(" "),
    [formData.first_name, formData.middle_name, formData.last_name]
  );

  const summaryPreview = useMemo(() => {
    const dept = departments.find((d) => String(d.id) === String(formData.department_id));
    const desig = designations.find((d) => String(d.id) === String(formData.designation_id));
    return {
      fullName,
      mobile: formData.mobile,
      departmentLabel: dept?.department_name || initialData?.department_name || "",
      designationLabel: desig?.designation_name || initialData?.designation_name || "",
      joiningDate: formData.joining_date,
    };
  }, [fullName, formData.mobile, formData.department_id, formData.designation_id, formData.joining_date, departments, designations, initialData]);

  const handleFieldChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "company_id"
        ? {
            department_id: "",
            designation_id: "",
            reporting_manager_id: "",
            user_id: "",
            branch_assignments: [],
          }
        : {}),
    }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleBatchChange = (patch, clearErrorKeys = []) => {
    setFormData((prev) => ({ ...prev, ...patch }));
    if (clearErrorKeys.length > 0) {
      setErrors((prev) => {
        const next = { ...prev };
        clearErrorKeys.forEach((k) => {
          next[k] = undefined;
        });
        return next;
      });
    }
  };

  const handlePhotoChange = (file) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      setErrors((p) => ({ ...p, photo: "Only JPG, PNG, WebP or GIF images are allowed." }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((p) => ({ ...p, photo: "Profile photo cannot exceed 5 MB." }));
      return;
    }
    if (formData.photoPreview && formData.photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(formData.photoPreview);
    }
    const blobUrl = URL.createObjectURL(file);
    setFormData((prev) => ({
      ...prev,
      photoFile: file,
      photoPreview: blobUrl,
      photoRemoved: false,
    }));
    if (errors.photo) setErrors((p) => ({ ...p, photo: undefined }));
  };

  const handleRemovePhoto = () => {
    if (formData.photoPreview && formData.photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(formData.photoPreview);
    }
    setFormData((prev) => ({
      ...prev,
      photoFile: null,
      photoPreview: "",
      photoRemoved: true,
    }));
  };

  // Repeater helpers: Branches
  const handleAddBranchRow = () => {
    setFormData((prev) => {
      const hasPrimary = prev.branch_assignments.some(
        (b) => b.is_primary && b.assignment_status === "active"
      );
      return {
        ...prev,
        branch_assignments: [
          ...prev.branch_assignments,
          {
            key: uid(),
            branch_id: "",
            is_primary: !hasPrimary,
            effective_from: prev.joining_date || todayIso(),
            effective_to: "",
            assignment_status: "active",
          },
        ],
      };
    });
  };

  const handleUpdateBranchRow = (key, field, value) => {
    setFormData((prev) => ({
      ...prev,
      branch_assignments: prev.branch_assignments.map((row) => {
        if (field === "is_primary" && value === true) {
          return row.key === key ? { ...row, is_primary: true } : { ...row, is_primary: false };
        }
        if (row.key !== key) return row;
        const nextRow = { ...row, [field]: value };
        if (field === "assignment_status" && value !== "active") {
          nextRow.is_primary = false;
        }
        return nextRow;
      }),
    }));
  };

  const handleRemoveBranchRow = (key) => {
    setFormData((prev) => ({
      ...prev,
      branch_assignments: prev.branch_assignments.filter((row) => row.key !== key),
    }));
  };

  // Repeater helpers: Contacts
  const handleAddContactRow = () => {
    setFormData((prev) => ({
      ...prev,
      emergency_contacts: [
        ...prev.emergency_contacts,
        {
          key: uid(),
          contact_name: "",
          relationship: "father",
          mobile: "",
          alternate_mobile: "",
          is_primary: prev.emergency_contacts.length === 0,
        },
      ],
    }));
  };

  const handleUpdateContactRow = (key, field, value) => {
    setFormData((prev) => ({
      ...prev,
      emergency_contacts: prev.emergency_contacts.map((row) => {
        if (field === "is_primary" && value === true) {
          return row.key === key ? { ...row, is_primary: true } : { ...row, is_primary: false };
        }
        return row.key === key ? { ...row, [field]: value } : row;
      }),
    }));
  };

  const handleRemoveContactRow = (key) => {
    setFormData((prev) => ({
      ...prev,
      emergency_contacts: prev.emergency_contacts.filter((row) => row.key !== key),
    }));
  };

  // Repeater helpers: Bank Accounts
  const handleAddBankRow = () => {
    setFormData((prev) => {
      const hasPrimary = prev.bank_accounts.some((b) => b.is_primary && b.is_active);
      return {
        ...prev,
        bank_accounts: [
          ...prev.bank_accounts,
          {
            key: uid(),
            bank_name: "",
            branch_name: "",
            account_holder_name: fullName || "",
            account_number: "",
            account_number_masked: "",
            account_number_editable: true,
            account_type: "salary",
            ifsc_code: "",
            is_primary: !hasPrimary,
            is_active: true,
          },
        ],
      };
    });
  };

  const handleUpdateBankRow = (key, field, value) => {
    setFormData((prev) => ({
      ...prev,
      bank_accounts: prev.bank_accounts.map((row) => {
        if (field === "is_primary" && value === true) {
          return row.key === key ? { ...row, is_primary: true } : { ...row, is_primary: false };
        }
        if (row.key !== key) return row;
        const nextRow = { ...row, [field]: value };
        if (field === "is_active" && !value) {
          nextRow.is_primary = false;
        }
        return nextRow;
      }),
    }));
  };

  const handleRemoveBankRow = (key) => {
    setFormData((prev) => ({
      ...prev,
      bank_accounts: prev.bank_accounts.filter((row) => row.key !== key),
    }));
  };

  // Document Queue helpers
  const handleQueueChecklistDoc = (docType, file) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Document file size cannot exceed 10 MB.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      queuedDocs: [
        ...prev.queuedDocs.filter((d) => d.slotKey !== docType),
        {
          key: uid(),
          slotKey: docType,
          document_type: docType,
          document_number: "",
          remarks: "",
          file,
        },
      ],
    }));
  };

  const handleAddExtraDoc = ({ document_type, document_number, remarks, file }) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Document file size cannot exceed 10 MB.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      queuedDocs: [
        ...prev.queuedDocs,
        {
          key: uid(),
          slotKey: null,
          document_type,
          document_number,
          remarks,
          file,
        },
      ],
    }));
  };

  const handleUpdateQueuedDoc = (key, field, value) => {
    setFormData((prev) => ({
      ...prev,
      queuedDocs: prev.queuedDocs.map((d) => (d.key === key ? { ...d, [field]: value } : d)),
    }));
  };

  const handleRemoveQueuedDoc = (key) => {
    setFormData((prev) => ({
      ...prev,
      queuedDocs: prev.queuedDocs.filter((d) => d.key !== key),
    }));
  };

  const handleToggleRemoveExistingDoc = (docId) => {
    const idStr = String(docId);
    setRemovedDocIds((prev) =>
      prev.includes(idStr) ? prev.filter((item) => item !== idStr) : [...prev, idStr]
    );
  };

  const validateStep = (targetStep) => {
    const next = {};
    if (targetStep === 1) {
      if (!isEdit && canSelectCompany && !effectiveCompanyId) {
        next.company_id = "Target company is required.";
      }
      if (!formData.first_name.trim()) {
        next.first_name = "First name is required.";
      }
      const mob = formData.mobile.trim();
      if (!mob) {
        next.mobile = "Mobile number is required.";
      } else if (!/^\d{10,15}$/.test(mob)) {
        next.mobile = "Enter a valid 10–15 digit numeric mobile number.";
      }
      const altMob = formData.alternate_mobile.trim();
      if (altMob && !/^\d{10,15}$/.test(altMob)) {
        next.alternate_mobile = "Enter a valid 10–15 digit numeric mobile number.";
      }
      if (formData.email.trim() && !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
        next.email = "Enter a valid email address.";
      }
      if (
        formData.dob_text.trim() &&
        !parseSlashDateToIso(formData.dob_text, { noFuture: true })
      ) {
        next.date_of_birth = "Enter a valid date of birth (DD/MM/YYYY).";
      }
    }

    if (targetStep === 2) {
      if (!formData.joining_date) {
        next.joining_date = "Joining date is required.";
      }
      if (
        formData.joining_date &&
        formData.leaving_date &&
        formData.leaving_date < formData.joining_date
      ) {
        next.leaving_date = "Leaving date cannot be earlier than joining date.";
      }
      formData.branch_assignments.forEach((b) => {
        if (!b.branch_id || !b.effective_from) {
          next[`branch_${b.key}`] = "Select a branch and effective start date.";
        } else if (b.effective_to && b.effective_to < b.effective_from) {
          next[`branch_${b.key}`] = "Effective-to date cannot be earlier than effective-from date.";
        }
      });
    }

    if (targetStep === 3) {
      formData.emergency_contacts.forEach((c) => {
        const cMob = c.mobile.trim();
        const cAlt = c.alternate_mobile.trim();
        if (!c.contact_name.trim() || !c.relationship || !/^\d{10,15}$/.test(cMob)) {
          next[`contact_${c.key}`] =
            "Contact name, relationship, and 10–15 digit numeric mobile are required.";
        } else if (cAlt && !/^\d{10,15}$/.test(cAlt)) {
          next[`contact_${c.key}`] = "Alternate mobile must contain 10–15 numeric digits.";
        }
      });
      formData.bank_accounts.forEach((bk) => {
        const acc = bk.account_number.trim();
        const needsAccNum = !bk.id || acc !== "";
        if (!bk.bank_name.trim() || !bk.account_holder_name.trim()) {
          next[`bank_${bk.key}`] = "Bank name and account holder name are required.";
        } else if (!bk.id && !/^\d{4,30}$/.test(acc)) {
          next[`bank_${bk.key}`] = "Account number must contain 4–30 numeric digits only.";
        } else if (needsAccNum && acc && !/^\d{4,30}$/.test(acc)) {
          next[`bank_${bk.key}`] = "Account number must contain 4–30 numeric digits only.";
        } else if (bk.ifsc_code.trim() && !IFSC_REGEX.test(bk.ifsc_code.trim().toUpperCase())) {
          next[`bank_${bk.key}`] = "Invalid IFSC format (e.g. SBIN0001234).";
        }
      });
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setCompletedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
    setDirection(1);
    setStep((s) => Math.min(EMPLOYEE_WIZARD_STEPS.length, s + 1));
  };

  const goPrev = () => {
    setDirection(-1);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleStepClick = (targetId) => {
    if (targetId === step) return;
    setDirection(targetId < step ? -1 : 1);
    setStep(targetId);
  };

  const buildCorePayload = (overrideStatus = null) => {
    const syncPerm = Boolean(formData.permanent_address_same_as_current);
    const addrPerm = (suffix) =>
      syncPerm ? formData[`current_${suffix}`] : formData[`permanent_${suffix}`];

    return {
      ...(!isEdit && effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
      user_id: formData.user_id ? Number(formData.user_id) : null,
      ...(formData.employee_code.trim()
        ? { employee_code: formData.employee_code.trim().toUpperCase() }
        : {}),
      first_name: formData.first_name.trim(),
      middle_name: formData.middle_name.trim() || null,
      last_name: formData.last_name.trim() || null,
      email: formData.email.trim() ? formData.email.trim().toLowerCase() : null,
      mobile: formData.mobile.trim(),
      alternate_mobile: formData.alternate_mobile.trim() || null,
      gender: formData.gender || null,
      date_of_birth: formData.date_of_birth || null,
      blood_group: formData.blood_group || null,

      current_address_line1: formData.current_address_line1.trim() || null,
      current_address_line2: formData.current_address_line2.trim() || null,
      current_area: formData.current_area.trim() || null,
      current_city: formData.current_city.trim() || null,
      current_district: formData.current_district.trim() || null,
      current_state: formData.current_state.trim() || null,
      current_country: formData.current_country.trim() || "India",
      current_postal_code: formData.current_postal_code.trim() || null,

      permanent_address_same_as_current: syncPerm,
      permanent_address_line1: addrPerm("address_line1").trim() || null,
      permanent_address_line2: addrPerm("address_line2").trim() || null,
      permanent_area: addrPerm("area").trim() || null,
      permanent_city: addrPerm("city").trim() || null,
      permanent_district: addrPerm("district").trim() || null,
      permanent_state: addrPerm("state").trim() || null,
      permanent_country: addrPerm("country").trim() || "India",
      permanent_postal_code: addrPerm("postal_code").trim() || null,

      joining_date: formData.joining_date,
      confirmation_date: formData.confirmation_date || null,
      leaving_date: formData.leaving_date || null,
      department_id: formData.department_id ? Number(formData.department_id) : null,
      designation_id: formData.designation_id ? Number(formData.designation_id) : null,
      employment_type: formData.employment_type || "permanent",
      employment_status: overrideStatus || formData.employment_status || "active",
      reporting_manager_id: formData.reporting_manager_id
        ? Number(formData.reporting_manager_id)
        : null,
      notes: formData.notes.trim() || null,
    };
  };

  const syncEditSubResources = async (empId, compId) => {
    // 1. Branches diff
    const initBranchIds = (initialData?.branch_assignments || []).map((b) => String(b.id));
    const curBranchIds = formData.branch_assignments.filter((b) => b.id).map((b) => String(b.id));
    for (const delId of initBranchIds.filter((id) => !curBranchIds.includes(id))) {
      await deleteBranchMut.mutateAsync(delId);
    }
    for (const br of formData.branch_assignments) {
      const payload = {
        branch_id: Number(br.branch_id),
        is_primary: br.assignment_status === "active" && Boolean(br.is_primary),
        effective_from: br.effective_from,
        effective_to: br.effective_to || null,
        assignment_status: br.assignment_status || "active",
      };
      if (br.id) {
        await updateBranchMut.mutateAsync({ id: br.id, data: payload });
      } else {
        await createBranchMut.mutateAsync({
          company_id: Number(compId),
          employee_id: Number(empId),
          ...payload,
        });
      }
    }

    // 2. Emergency Contacts diff
    const initContactIds = (initialData?.emergency_contacts || []).map((c) => String(c.id));
    const curContactIds = formData.emergency_contacts.filter((c) => c.id).map((c) => String(c.id));
    for (const delId of initContactIds.filter((id) => !curContactIds.includes(id))) {
      await deleteContactMut.mutateAsync(delId);
    }
    for (const ct of formData.emergency_contacts) {
      const payload = {
        contact_name: ct.contact_name.trim(),
        relationship: ct.relationship,
        mobile: ct.mobile.trim(),
        alternate_mobile: ct.alternate_mobile.trim() || null,
        is_primary: Boolean(ct.is_primary),
      };
      if (ct.id) {
        await updateContactMut.mutateAsync({ id: ct.id, data: payload });
      } else {
        await createContactMut.mutateAsync({
          company_id: Number(compId),
          employee_id: Number(empId),
          ...payload,
        });
      }
    }

    // 3. Bank Accounts diff
    const initBankIds = (initialData?.bank_accounts || []).map((b) => String(b.id));
    const curBankIds = formData.bank_accounts.filter((b) => b.id).map((b) => String(b.id));
    for (const delId of initBankIds.filter((id) => !curBankIds.includes(id))) {
      await deleteBankMut.mutateAsync(delId);
    }
    for (const bk of formData.bank_accounts) {
      const payload = {
        bank_name: bk.bank_name.trim(),
        branch_name: bk.branch_name.trim() || null,
        account_holder_name: bk.account_holder_name.trim(),
        ...(bk.account_number.trim() ? { account_number: bk.account_number.trim() } : {}),
        account_type: bk.account_type || "salary",
        ifsc_code: bk.ifsc_code.trim() ? bk.ifsc_code.trim().toUpperCase() : null,
        is_primary: Boolean(bk.is_active && bk.is_primary),
        is_active: Boolean(bk.is_active),
      };
      if (bk.id) {
        await updateBankMut.mutateAsync({ id: bk.id, data: payload });
      } else {
        await createBankMut.mutateAsync({
          company_id: Number(compId),
          employee_id: Number(empId),
          ...payload,
        });
      }
    }
  };

  const handleSave = async ({ asDraft = false } = {}) => {
    if (isSaving) return;
    const valid1 = validateStep(1);
    if (!valid1) {
      setStep(1);
      return;
    }
    if (!asDraft) {
      if (!validateStep(2)) {
        setStep(2);
        return;
      }
      if (!validateStep(3)) {
        setStep(3);
        return;
      }
    }

    setIsSaving(true);
    try {
      const basePayload = buildCorePayload(asDraft ? "inactive" : null);
      let savedEmp;

      if (isEdit) {
        const res = await updateEmployeeMut.mutateAsync({
          id: initialData.id,
          data: basePayload,
        });
        savedEmp = res?.data || res || initialData;

        if (formData.photoFile instanceof File) {
          const pRes = await uploadPhotoMut.mutateAsync({
            id: savedEmp.id,
            photoFile: formData.photoFile,
            companyId: savedEmp.company_id || effectiveCompanyId,
          });
          savedEmp = pRes?.data || pRes || savedEmp;
        } else if (formData.photoRemoved && initialData?.profile_image_url) {
          await deletePhotoMut.mutateAsync(savedEmp.id);
        }

        await syncEditSubResources(savedEmp.id, savedEmp.company_id || effectiveCompanyId);
      } else {
        const inlineBranches = formData.branch_assignments
          .filter((b) => b.branch_id && b.effective_from)
          .map((b) => ({
            branch_id: Number(b.branch_id),
            is_primary: b.assignment_status === "active" && Boolean(b.is_primary),
            effective_from: b.effective_from,
            effective_to: b.effective_to || null,
            assignment_status: b.assignment_status || "active",
          }));

        const inlineContacts = formData.emergency_contacts
          .filter((c) => c.contact_name.trim() && c.mobile.trim().length >= 5)
          .map((c) => ({
            contact_name: c.contact_name.trim(),
            relationship: c.relationship,
            mobile: c.mobile.trim(),
            alternate_mobile: c.alternate_mobile.trim() || null,
            is_primary: Boolean(c.is_primary),
          }));

        const inlineBanks = formData.bank_accounts
          .filter((b) => b.bank_name.trim() && b.account_holder_name.trim() && b.account_number.trim())
          .map((b) => ({
            bank_name: b.bank_name.trim(),
            branch_name: b.branch_name.trim() || null,
            account_holder_name: b.account_holder_name.trim(),
            account_number: b.account_number.trim(),
            account_type: b.account_type || "salary",
            ifsc_code: b.ifsc_code.trim() ? b.ifsc_code.trim().toUpperCase() : null,
            is_primary: Boolean(b.is_active && b.is_primary),
            is_active: Boolean(b.is_active),
          }));

        const createPayload = {
          ...basePayload,
          ...(inlineBranches.length > 0 ? { branch_assignments: inlineBranches } : {}),
          ...(inlineContacts.length > 0 ? { emergency_contacts: inlineContacts } : {}),
          ...(inlineBanks.length > 0 ? { bank_accounts: inlineBanks } : {}),
        };

        const res = await createEmployeeMut.mutateAsync({
          data: createPayload,
          photoFile: formData.photoFile,
        });
        savedEmp = res?.data || res;
      }

      // Sync removed & newly queued documents
      if (removedDocIds.length > 0) {
        for (const docId of removedDocIds) {
          await deleteDocMut.mutateAsync(docId);
        }
      }

      if (formData.queuedDocs.length > 0 && savedEmp?.id) {
        for (const doc of formData.queuedDocs) {
          await createDocMut.mutateAsync({
            company_id: Number(savedEmp.company_id || effectiveCompanyId),
            employee_id: Number(savedEmp.id),
            document_type: doc.document_type,
            document_number: doc.document_number || "",
            remarks: doc.remarks || "",
            file: doc.file,
          });
        }
      }

      toast.success(
        isEdit
          ? `Employee "${savedEmp.full_name || fullName}" updated.`
          : asDraft
          ? `Employee draft "${savedEmp.full_name || fullName}" saved as Inactive.`
          : `Employee "${savedEmp.full_name || fullName}" onboarded successfully!`
      );

      setSavedResult(savedEmp);
      onSuccess?.(savedEmp);
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save employee details."));
    } finally {
      setIsSaving(false);
    }
  };

  if (savedResult) {
    return (
      <div className="w-full max-w-md mx-auto bg-base-100 rounded-3xl shadow-xl border border-base-300 p-8 sm:p-10 text-center animate-[empPopIn_0.4s_cubic-bezier(0.34,1.56,0.64,1)]">
        <style>{WIZARD_ANIMATION_CSS}</style>
        <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-center mx-auto mb-5">
          <Check className="text-emerald-600" size={30} strokeWidth={2.5} />
        </div>
        <h2 className="text-xl font-black text-base-content mb-1.5">
          {isEdit ? "Employee Updated" : "Employee Onboarded"}
        </h2>
        <p className="text-sm text-base-content/65 mb-2">
          <strong className="text-base-content">
            {savedResult.full_name || fullName}
          </strong>{" "}
          has been saved cleanly
          {savedResult.designation_name ? ` as ${savedResult.designation_name}` : ""}.
        </p>
        {savedResult.employee_code && (
          <div className="inline-flex items-center px-3 py-1 rounded-xl bg-primary/10 text-primary border border-primary/20 font-mono text-xs font-bold mb-6">
            {savedResult.employee_code}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          {onViewEmployee && (
            <button
              type="button"
              onClick={() => onViewEmployee(savedResult)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-content text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
            >
              <Eye className="w-4 h-4" /> View 360 Profile
            </button>
          )}
          {!isEdit && (
            <button
              type="button"
              onClick={() => {
                setSavedResult(null);
                setStep(1);
                setCompletedSteps([]);
                setRemovedDocIds([]);
                setFormData(buildInitialWizardState(null, defaultCompanyId, userCompanyId));
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 text-base-content text-xs font-bold transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Add Another
            </button>
          )}
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 text-base-content/75 text-xs font-bold transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4" /> Done
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full bg-base-100 rounded-3xl shadow-xl border border-base-300 overflow-hidden flex flex-col ${
        isModal ? "max-w-6xl max-h-[90vh]" : ""
      }`}
    >
      <style>{WIZARD_ANIMATION_CSS}</style>

      <EmployeeWizardHeader
        step={step}
        isEdit={isEdit}
        employeeCode={formData.employee_code || initialData?.employee_code}
        completedSteps={completedSteps}
        onStepClick={handleStepClick}
        onClose={onCancel}
      />

      <form
        onSubmit={(e) => e.preventDefault()}
        className={`flex flex-col ${isModal ? "flex-1 min-h-0" : ""}`}
      >
        <div
          className={`px-5 sm:px-7 py-5 ${
            isModal ? "flex-1 min-h-0 overflow-y-auto scrollbar-thin" : ""
          }`}
        >
          <div
            key={step}
            style={{
              animationName: direction === 1 ? "empSlideRight" : "empSlideLeft",
              animationDuration: "0.32s",
              animationTimingFunction: "ease",
            }}
          >
            {step === 1 && (
              <WizardStepPersonal
                data={dataWithEffectiveCompany}
                errors={errors}
                isEdit={isEdit}
                canSelectCompany={canSelectCompany}
                userCompanyName={initialData?.company_name || userCompanyName}
                employeeId={initialData?.id}
                onFieldChange={handleFieldChange}
                onBatchChange={handleBatchChange}
                onPhotoChange={handlePhotoChange}
                onRemovePhoto={handleRemovePhoto}
              />
            )}

            {step === 2 && (
              <WizardStepWorkBranch
                data={dataWithEffectiveCompany}
                errors={errors}
                isEdit={isEdit}
                employeeId={initialData?.id}
                onFieldChange={handleFieldChange}
                onBatchChange={handleBatchChange}
                onAddBranchRow={handleAddBranchRow}
                onUpdateBranchRow={handleUpdateBranchRow}
                onRemoveBranchRow={handleRemoveBranchRow}
              />
            )}

            {step === 3 && (
              <WizardStepEmergencyBank
                data={dataWithEffectiveCompany}
                errors={errors}
                employeeFullName={fullName}
                onAddContactRow={handleAddContactRow}
                onUpdateContactRow={handleUpdateContactRow}
                onRemoveContactRow={handleRemoveContactRow}
                onAddBankRow={handleAddBankRow}
                onUpdateBankRow={handleUpdateBankRow}
                onRemoveBankRow={handleRemoveBankRow}
              />
            )}

            {step === 4 && (
              <WizardStepAddresses
                data={dataWithEffectiveCompany}
                errors={errors}
                onFieldChange={handleFieldChange}
                onBatchChange={handleBatchChange}
                onToggleSameAddress={(checked) =>
                  handleFieldChange("permanent_address_same_as_current", checked)
                }
              />
            )}

            {step === 5 && (
              <WizardStepDocuments
                data={dataWithEffectiveCompany}
                isEdit={isEdit}
                summaryPreview={summaryPreview}
                existingDocs={initialData?.documents || []}
                removedDocIds={removedDocIds}
                onQueueChecklistDoc={handleQueueChecklistDoc}
                onAddExtraDoc={handleAddExtraDoc}
                onUpdateQueuedDoc={handleUpdateQueuedDoc}
                onRemoveQueuedDoc={handleRemoveQueuedDoc}
                onToggleRemoveExistingDoc={handleToggleRemoveExistingDoc}
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 sm:px-8 py-4 border-t border-base-200 bg-base-200/35 flex flex-wrap items-center gap-2.5 shrink-0">
          {step === 1 && !isEdit && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSave({ asDraft: true })}
              className="mr-auto inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-base-content/60 hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
            >
              <Bookmark size={15} /> Save Draft (Inactive)
            </button>
          )}

          {step > 1 && (
            <button
              type="button"
              disabled={isSaving}
              onClick={goPrev}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-base-content border border-base-300 bg-base-100 hover:bg-base-200 px-4 py-2.5 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              <ChevronLeft size={16} /> Previous
            </button>
          )}

          <div className="flex items-center gap-2.5 ml-auto">
            {onCancel && (
              <button
                type="button"
                disabled={isSaving}
                onClick={onCancel}
                className="text-xs sm:text-sm font-semibold text-base-content/60 hover:text-base-content px-3.5 py-2.5 rounded-xl hover:bg-base-200/70 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            )}

            {step < EMPLOYEE_WIZARD_STEPS.length ? (
              <button
                key="wizard-btn-next"
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-primary-content bg-primary hover:opacity-90 active:scale-[0.98] px-5 py-2.5 rounded-xl transition-all duration-150 shadow-sm cursor-pointer"
              >
                Next <ChevronRight size={16} />
              </button>
            ) : (
              <button
                key="wizard-btn-save"
                type="button"
                disabled={isSaving}
                onClick={() => handleSave({ asDraft: false })}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] px-5 py-2.5 rounded-xl transition-all duration-150 shadow-sm cursor-pointer disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <span className="loading loading-spinner loading-xs" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <CircleCheck size={16} />
                    <span>{isEdit ? "Update Employee" : "Save Employee"}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
