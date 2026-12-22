import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Edit2,
  RefreshCw,
  User,
  MapPin,
  PhoneCall,
  Landmark,
  FileText,
  Phone,
  Mail,
  Building,
  Building2,
  Briefcase,
  Calendar,
  CalendarClock,
  IndianRupee,
  Clock,
  AlertCircle,
  Camera,
  Trash2,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import {
  useEmployeeSummary,
  useUpdateEmployeeStatus,
  useUploadEmployeePhoto,
  useDeleteEmployeePhoto,
} from "../hooks/useEmployees.js";
import EmployeeAvatar from "../components/EmployeeAvatar.jsx";
import EmployeeStatusModal from "../components/EmployeeStatusModal.jsx";
import EmployeeWizardModal from "../components/wizard/EmployeeWizardModal.jsx";
import EmployeeBranchesTab from "../components/profile/EmployeeBranchesTab.jsx";
import EmployeeShiftsTab from "../components/profile/EmployeeShiftsTab.jsx";
import EmployeeAttendanceTab from "../components/profile/EmployeeAttendanceTab.jsx";
import EmployeeSalaryTab from "../components/profile/EmployeeSalaryTab.jsx";
import EmployeeContactsTab from "../components/profile/EmployeeContactsTab.jsx";
import EmployeeBanksTab from "../components/profile/EmployeeBanksTab.jsx";
import EmployeeDocumentsTab from "../components/profile/EmployeeDocumentsTab.jsx";
import {
  EMPLOYEE_CODE_BADGE_CLASS,
  EMPLOYEE_GENDER_LABELS,
  EMPLOYMENT_TYPE_META,
  EMPLOYMENT_STATUS_META,
  calculateAgeFromDob,
  extractEmployeeError,
  formatAddressLines,
  formatDate,
  formatDateTime,
  getDepartmentTheme,
  getDesignationTheme,
} from "../../shared/utils/employeeHelper.js";

export default function EmployeeViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");
  const [revealSensitive, setRevealSensitive] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);

  const {
    data: summaryResp,
    isLoading,
    isError,
    error,
    refetch,
  } = useEmployeeSummary(id, { reveal: revealSensitive ? "true" : "false" });

  const statusMut = useUpdateEmployeeStatus();
  const uploadPhotoMut = useUploadEmployeePhoto();
  const deletePhotoMut = useDeleteEmployeePhoto();

  const employee = summaryResp?.data || summaryResp || null;

  if (isLoading) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center gap-3">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="text-xs font-semibold text-base-content/60">
          Loading employee 360 profile...
        </p>
      </div>
    );
  }

  if (isError || !employee) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-base-content">Employee Not Found</h2>
        <p className="text-xs text-base-content/60 max-w-md">
          {extractEmployeeError(error, "Could not load this employee profile.")}
        </p>
        <Link to={ROUTES.EMPLOYEES}>
          <Button variant="outline" size="sm" icon={ArrowLeft}>
            Back to Employees
          </Button>
        </Link>
      </div>
    );
  }

  const branches = employee.branch_assignments || [];
  const shiftAssignments = employee.shift_assignments || [];
  const salaryHistory = employee.salary_history || [];
  const contacts = employee.emergency_contacts || [];
  const banks = employee.bank_accounts || [];
  const documents = employee.documents || [];

  const statusMeta =
    EMPLOYMENT_STATUS_META[employee.employment_status] || EMPLOYMENT_STATUS_META.inactive;
  const typeMeta =
    EMPLOYMENT_TYPE_META[employee.employment_type] || EMPLOYMENT_TYPE_META.permanent;
  const deptTheme = employee.department_name
    ? getDepartmentTheme(employee.department_name, employee.department_code)
    : null;
  const desigTheme = employee.designation_name
    ? getDesignationTheme(
        employee.designation_name,
        employee.designation_code,
        employee.department_name
      )
    : null;

  const handlePhotoUpload = async (file) => {
    if (!file) return;
    try {
      await uploadPhotoMut.mutateAsync({
        id: employee.id,
        photoFile: file,
        companyId: employee.company_id,
      });
      toast.success("Profile photo updated.");
      refetch();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to upload photo."));
    }
  };

  const handlePhotoDelete = async () => {
    try {
      await deletePhotoMut.mutateAsync(employee.id);
      toast.success("Profile photo removed.");
      refetch();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to remove photo."));
    }
  };

  const handleStatusSave = async ({ id: empId, data }) => {
    try {
      await statusMut.mutateAsync({ id: empId, data });
      toast.success(`Employment status changed to ${data.employment_status}.`);
      refetch();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to update status."));
      return false;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Employees", href: ROUTES.EMPLOYEES },
          { label: employee.full_name || employee.employee_code },
        ]}
        title={employee.full_name}
        description={`${employee.employee_code} • ${
          employee.designation_name || "Store Staff"
        }${employee.department_name ? ` (${employee.department_name})` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => navigate(ROUTES.EMPLOYEES)}
            >
              Directory
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={() => setStatusModalOpen(true)}
            >
              Change Status
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Edit2}
              onClick={() => setWizardOpen(true)}
            >
              Edit Details (Wizard)
            </Button>
          </div>
        }
      />

      {/* Profile Hero Banner */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
          <div className="relative group shrink-0">
            <EmployeeAvatar employee={employee} size="xl" showStatusDot={true} />
            <label
              className="absolute inset-0 rounded-2xl bg-black/45 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
              title="Change photo"
            >
              <Camera className="w-5 h-5" />
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePhotoUpload(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-black text-base-content">{employee.full_name}</h2>
              <span className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold ${EMPLOYEE_CODE_BADGE_CLASS}`}>
                {employee.employee_code}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusMeta.badge}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                {statusMeta.label}
              </span>
              <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${typeMeta.badge}`}>
                {typeMeta.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-base-content/70">
              {employee.department_name && (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg font-bold border ${deptTheme.badge}`}>
                  <Building2 className="w-3.5 h-3.5" /> {employee.department_name}
                </span>
              )}
              {employee.designation_name && (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg font-bold border ${desigTheme.badge}`}>
                  <Briefcase className="w-3.5 h-3.5" /> {employee.designation_name}
                </span>
              )}
              {employee.primary_branch_name && (
                <span className="inline-flex items-center gap-1 text-base-content/75 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-primary" /> {employee.primary_branch_name}
                </span>
              )}
              {employee.company_name && (
                <span className="inline-flex items-center gap-1 text-base-content/60">
                  <Building className="w-3.5 h-3.5" /> {employee.company_name}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-base-content/70">
              {employee.mobile && (
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-primary" /> {employee.mobile}
                </span>
              )}
              {employee.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-primary" /> {employee.email}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-primary" /> Joined{" "}
                {formatDate(employee.joining_date)}
              </span>
              {employee.profile_image_url && (
                <button
                  type="button"
                  onClick={handlePhotoDelete}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Remove Photo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 360 Navigation Tabs */}
      <SlidingTabs
        tabs={[
          { id: "overview", icon: User, label: "Overview" },
          { id: "branches", icon: MapPin, label: `Branches (${branches.length})` },
          { id: "shifts", icon: CalendarClock, label: `Shifts (${shiftAssignments.length})` },
          { id: "attendance", icon: Clock, label: "Attendance & Logs" },
          { id: "salary", icon: IndianRupee, label: `Salary (${salaryHistory.length})` },
          { id: "contacts", icon: PhoneCall, label: `Emergency Contacts (${contacts.length})` },
          { id: "banks", icon: Landmark, label: `Bank Accounts (${banks.length})` },
          { id: "documents", icon: FileText, label: `Documents (${documents.length})` },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      <AnimatedTabContent activeTab={activeTab}>
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-primary border-b border-base-200 pb-2">
                Personal & Identity
              </h3>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-base-content/50 font-semibold">Full Name</dt>
                  <dd className="font-bold text-base-content mt-0.5">{employee.full_name || "—"}</dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Gender</dt>
                  <dd className="font-bold text-base-content mt-0.5">
                    {EMPLOYEE_GENDER_LABELS[employee.gender] || employee.gender || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Date of Birth</dt>
                  <dd className="font-bold text-base-content mt-0.5">
                    {employee.date_of_birth
                      ? `${formatDate(employee.date_of_birth)} (${calculateAgeFromDob(employee.date_of_birth)})`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Blood Group</dt>
                  <dd className="font-bold text-base-content mt-0.5">{employee.blood_group || "—"}</dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Mobile</dt>
                  <dd className="font-mono font-bold text-base-content mt-0.5">{employee.mobile || "—"}</dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Alternate Mobile</dt>
                  <dd className="font-mono font-bold text-base-content mt-0.5">
                    {employee.alternate_mobile || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Email</dt>
                  <dd className="font-bold text-base-content mt-0.5 truncate">{employee.email || "—"}</dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Linked ERP Login</dt>
                  <dd className="font-mono font-bold text-base-content mt-0.5">
                    {employee.username || "None"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-primary border-b border-base-200 pb-2">
                Employment & Reporting
              </h3>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-base-content/50 font-semibold">Department</dt>
                  <dd className="font-bold text-base-content mt-0.5">
                    {employee.department_name || "Unassigned"}
                  </dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Designation</dt>
                  <dd className="font-bold text-base-content mt-0.5">
                    {employee.designation_name || "Unassigned"}
                  </dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Joining Date</dt>
                  <dd className="font-bold text-base-content mt-0.5">
                    {formatDate(employee.joining_date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Confirmation Date</dt>
                  <dd className="font-bold text-base-content mt-0.5">
                    {formatDate(employee.confirmation_date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Reporting Manager</dt>
                  <dd className="font-bold text-base-content mt-0.5">
                    {employee.reporting_manager_name
                      ? `${employee.reporting_manager_name} (${employee.reporting_manager_code})`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-base-content/50 font-semibold">Leaving Date</dt>
                  <dd className="font-bold text-base-content mt-0.5">
                    {formatDate(employee.leaving_date)}
                  </dd>
                </div>
              </dl>
              {employee.notes && (
                <div className="pt-3 border-t border-base-200 text-xs">
                  <span className="text-base-content/50 font-semibold block mb-1">HR Notes</span>
                  <p className="text-base-content/80 leading-relaxed">{employee.notes}</p>
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs space-y-3 lg:col-span-2">
              <h3 className="text-sm font-black uppercase tracking-wider text-primary border-b border-base-200 pb-2">
                Addresses & Audit Trail
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-base-200/45 border border-base-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 block mb-1">
                    Current / Residential Address
                  </span>
                  <p className="text-base-content/85 leading-relaxed">
                    {formatAddressLines(employee, "current_")}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-base-200/45 border border-base-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 block mb-1">
                    Permanent Address{" "}
                    {employee.permanent_address_same_as_current ? "(Same as Current)" : ""}
                  </span>
                  <p className="text-base-content/85 leading-relaxed">
                    {formatAddressLines(employee, "permanent_")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-base-content/50 pt-2">
                <span>Created: {formatDateTime(employee.created_at)}</span>
                <span>Last Updated: {formatDateTime(employee.updated_at)}</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === "branches" && (
          <EmployeeBranchesTab employee={employee} branches={branches} onChanged={refetch} />
        )}

        {activeTab === "shifts" && (
          <EmployeeShiftsTab
            employee={employee}
            shiftAssignments={shiftAssignments}
            onChanged={refetch}
          />
        )}

        {activeTab === "attendance" && (
          <EmployeeAttendanceTab employee={employee} onChanged={refetch} />
        )}

        {activeTab === "salary" && (
          <EmployeeSalaryTab
            employee={employee}
            salaryHistory={salaryHistory}
            onChanged={refetch}
          />
        )}

        {activeTab === "contacts" && (
          <EmployeeContactsTab employee={employee} contacts={contacts} onChanged={refetch} />
        )}

        {activeTab === "banks" && (
          <EmployeeBanksTab
            employee={employee}
            banks={banks}
            revealSensitive={revealSensitive}
            onToggleReveal={() => setRevealSensitive((p) => !p)}
            onChanged={refetch}
          />
        )}

        {activeTab === "documents" && (
          <EmployeeDocumentsTab employee={employee} documents={documents} onChanged={refetch} />
        )}
      </AnimatedTabContent>

      <EmployeeWizardModal
        isOpen={wizardOpen}
        employeeId={employee.id}
        defaultCompanyId={employee.company_id}
        onClose={() => setWizardOpen(false)}
        onSuccess={() => refetch()}
      />

      <EmployeeStatusModal
        isOpen={statusModalOpen}
        employee={employee}
        saving={statusMut.isPending}
        onClose={() => setStatusModalOpen(false)}
        onSubmit={handleStatusSave}
      />
    </div>
  );
}
