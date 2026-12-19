import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, AlertCircle } from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useEmployeeSummary } from "../hooks/useEmployees.js";
import EmployeeStepWizard from "../components/wizard/EmployeeStepWizard.jsx";
import { extractEmployeeError } from "../../shared/utils/employeeHelper.js";

export default function EmployeeFormPage({ mode = "create" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = mode === "edit" || Boolean(id);

  const {
    data: summaryResp,
    isLoading,
    isError,
    error,
  } = useEmployeeSummary(id, { reveal: "true" }, { enabled: isEdit });

  const existingEmployee = summaryResp?.data || summaryResp || null;

  if (isEdit && isLoading) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center gap-3">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="text-xs font-semibold text-base-content/60">
          Loading employee onboarding details...
        </p>
      </div>
    );
  }

  if (isEdit && (isError || !existingEmployee)) {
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

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        breadcrumbs={[
          { label: "Employees", href: ROUTES.EMPLOYEES },
          ...(isEdit && existingEmployee
            ? [
                {
                  label: existingEmployee.full_name || existingEmployee.employee_code,
                  href: `/employees/${existingEmployee.id}`,
                },
                { label: "Edit Details" },
              ]
            : [{ label: "New Employee" }]),
        ]}
        title={isEdit ? `Edit ${existingEmployee?.full_name || "Employee"}` : "Step-by-Step Employee Onboarding"}
        description="Complete personal identity, work & branch assignment, emergency contacts, bank payout, addresses, and KYC documents."
        actions={
          <Link to={isEdit && existingEmployee ? `/employees/${existingEmployee.id}` : ROUTES.EMPLOYEES}>
            <Button variant="outline" size="sm" icon={ArrowLeft}>
              Back
            </Button>
          </Link>
        }
      />

      <div className="w-full">
        <EmployeeStepWizard
          key={isEdit ? `page-edit-${existingEmployee?.id}` : "page-create"}
          initialData={isEdit ? existingEmployee : null}
          isModal={false}
          onCancel={() =>
            navigate(
              isEdit && existingEmployee?.id
                ? `/employees/${existingEmployee.id}`
                : ROUTES.EMPLOYEES
            )
          }
          onViewEmployee={(emp) => emp?.id && navigate(`/employees/${emp.id}`)}
        />
      </div>
    </div>
  );
}
