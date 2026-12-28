import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  CreditCard,
  Plus,
  RefreshCw,
  Building,
  Sparkles,
  Pencil,
  Trash2,
  Receipt,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { queryKeys } from "../../../query/queryKeys.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { getAllPaymentMethods, createPaymentMethod } from "../services/paymentMethodService.js";
import {
  usePaymentMethods,
  useSeedDefaultPaymentMethods,
  useCreatePaymentMethod,
  useUpdatePaymentMethod,
  useUpdatePaymentMethodStatus,
  useDeletePaymentMethod,
} from "../hooks/usePaymentMethods.js";
import PosSearchBar from "../components/PosSearchBar.jsx";
import { PaymentMethodTypeBadge } from "../components/PosStatusBadge.jsx";
import PaymentMethodModal from "../components/PaymentMethodModal.jsx";
import PaymentMethodSeedModal from "../components/PaymentMethodSeedModal.jsx";
import PosConfirmActionModal from "../components/PosConfirmActionModal.jsx";
import {
  POS_CODE_BADGE_CLASS,
  PAYMENT_METHOD_TYPES,
  PAYMENT_METHOD_TYPE_LABELS,
  buildCompanyFilterOptions,
  extractList,
  extractMeta,
  extractPosError,
} from "../utils/posHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function PaymentMethodsPage() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [companyFilter, setCompanyFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const qc = useQueryClient();
  const [formModal, setFormModal] = useState({ open: false, data: null });
  const [seedModalOpen, setSeedModalOpen] = useState(false);
  const [seedingManual, setSeedingManual] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companyOptions = useMemo(
    () => buildCompanyFilterOptions(companiesResp),
    [companiesResp]
  );

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(typeFilter ? { method_type: typeFilter } : {}),
      ...(statusFilter === "active"
        ? { is_active: true }
        : statusFilter === "inactive"
        ? { is_active: false }
        : {}),
    }),
    [page, limit, search, activeCompanyScope, typeFilter, statusFilter]
  );

  const { data: listResp, isFetching, refetch } = usePaymentMethods(queryParams);
  const rows = useMemo(() => extractList(listResp, ["payment_methods"]), [listResp]);
  const meta = extractMeta(listResp, page, limit, rows.length);

  const seedDefaults = useSeedDefaultPaymentMethods();
  const createMethod = useCreatePaymentMethod();
  const updateMethod = useUpdatePaymentMethod();
  const updateStatus = useUpdatePaymentMethodStatus();
  const deleteMethod = useDeletePaymentMethod();

  const handleSave = async (payload, done) => {
    try {
      if (formModal.data?.id) {
        await updateMethod.mutateAsync({ id: formModal.data.id, data: payload });
        toast.success("Payment method updated");
      } else {
        await createMethod.mutateAsync(payload);
        toast.success("Payment method created");
      }
      setFormModal({ open: false, data: null });
      done?.();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to save payment method"));
    }
  };

  const handleSeedConfirm = async (companyId, rowsToSeed, isAllMissing) => {
    setSeedingManual(true);
    try {
      if (isAllMissing) {
        const res = await seedDefaults.mutateAsync({ company_id: Number(companyId) });
        const list = extractList(res, ["payment_methods"]);
        toast.success(
          `Seeded default payment methods successfully (${list.length || rowsToSeed.length} active tender types).`
        );
        return true;
      }

      const existingResp = await getAllPaymentMethods({ company_id: Number(companyId) });
      const existingCodes = new Set(
        extractList(existingResp, ["payment_methods"]).map((m) =>
          String(m.method_code || "").toUpperCase()
        )
      );

      let seeded = 0;
      let skipped = 0;
      for (const pm of rowsToSeed) {
        const code = String(pm.method_code || "").toUpperCase();
        if (existingCodes.has(code)) {
          skipped += 1;
          continue;
        }
        await createPaymentMethod({
          company_id: Number(companyId),
          method_code: code,
          method_name: pm.method_name,
          method_type: pm.method_type,
          requires_reference: Boolean(pm.requires_reference),
          display_order: Number(pm.display_order || 0),
          is_active: true,
        });
        existingCodes.add(code);
        seeded += 1;
      }

      qc.invalidateQueries({ queryKey: queryKeys.paymentMethods.all });
      toast.success(
        `Seeded ${seeded} payment method(s)${skipped > 0 ? `, skipped ${skipped} existing` : ""}.`
      );
      refetch();
      return true;
    } catch (err) {
      toast.error(extractPosError(err, "Failed to seed default payment methods"));
      return false;
    } finally {
      setSeedingManual(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMethod.mutateAsync(deleteTarget.id);
      toast.success("Payment method deleted");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractPosError(err, "Failed to delete payment method"));
    }
  };

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="POS Tender & Payment Methods"
        subtitle="Configure accepted Cash, UPI, Card, Bank Transfer & Customer Credit options at billing"
        icon={CreditCard}
        accent="violet"
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            />
            <Button
              variant="outline"
              size="sm"
              icon={Receipt}
              onClick={() => navigate(`${ROUTES.BILLING}?view=new`)}
            >
              POS Terminal
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Sparkles}
              onClick={() => setSeedModalOpen(true)}
            >
              Seed Default Tenders
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => setFormModal({ open: true, data: null })}
            >
              Add Tender
            </Button>
          </div>
        }
      />

      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PosSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            onClear={() => {
              setSearch("");
              setPage(1);
            }}
            placeholder="Search payment tender name or code... (Press /)"
            className="w-full lg:max-w-xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200">
          <MasterFilterDropdown
            label="Tender Type"
            value={typeFilter}
            onChange={(val) => {
              setTypeFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Types" },
              ...Object.values(PAYMENT_METHOD_TYPES).map((t) => ({
                value: t,
                label: PAYMENT_METHOD_TYPE_LABELS[t] || t,
              })),
            ]}
          />

          <MasterFilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[
              { value: "", label: "All Statuses" },
              { value: "active", label: "Active Only" },
              { value: "inactive", label: "Inactive Only" },
            ]}
          />

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setPage(1);
              }}
              options={companyOptions}
            />
          )}

          {(search || typeFilter || statusFilter || companyFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setTypeFilter("");
                setStatusFilter("");
                setCompanyFilter("");
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <CreditCard className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No payment methods configured</h4>
          <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
            Seed standard Cash, UPI, Card, Bank Transfer & Customer Credit tenders in one click.
          </p>
          <Button
            className="mt-4"
            variant="clip-six"
            size="sm"
            icon={Sparkles}
            onClick={() => setSeedModalOpen(true)}
          >
            Seed Default Tenders Now
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-center w-16">ID</th>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Payment method</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-center">Reference required</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {rows.map((m) => (
                  <tr key={m.id} className="hover:bg-base-200/35 transition-colors">
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md">
                        #{m.id}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={POS_CODE_BADGE_CLASS}>{m.method_code}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-base-content">{m.method_name}</div>
                      <div className="text-[11px] text-base-content/55 font-mono">
                        Display Order #{m.display_order}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex flex-col gap-0.5 items-start">
                        <PaymentMethodTypeBadge type={m.method_type} />
                        <span className="font-mono text-[10px] text-base-content/50 px-1">
                          {m.method_type}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      {m.requires_reference ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300">
                          Yes
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800/70 dark:text-slate-300">
                          No
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="tooltip tooltip-right" data-tip="Toggle Active / Inactive">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await updateStatus.mutateAsync({ id: m.id, is_active: !m.is_active });
                              toast.success("Tender status updated");
                            } catch (err) {
                              toast.error(extractPosError(err));
                            }
                          }}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                            m.is_active
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {m.is_active ? "Active" : "Inactive"}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <div className="tooltip tooltip-left tooltip-primary" data-tip="Edit Tender">
                          <button
                            type="button"
                            onClick={() => setFormModal({ open: true, data: m })}
                            className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer"
                            aria-label="Edit Tender"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Tender">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(m)}
                            className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                            aria-label="Delete Tender"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        page={meta.page}
        limit={meta.limit}
        total={meta.total}
        totalPages={meta.totalPages}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
      />

      <PaymentMethodModal
        isOpen={formModal.open}
        initialData={formModal.data}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createMethod.isPending || updateMethod.isPending}
        onClose={() => setFormModal({ open: false, data: null })}
        onSubmit={handleSave}
      />

      <PaymentMethodSeedModal
        isOpen={seedModalOpen}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        seeding={seedDefaults.isPending || seedingManual}
        onClose={() => setSeedModalOpen(false)}
        onConfirm={handleSeedConfirm}
      />

      <PosConfirmActionModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Payment Method"
        description={`Delete ${deleteTarget?.method_name}? Methods referenced in sales cannot be removed.`}
        highlightCode={deleteTarget?.method_code}
        confirmLabel="Delete Tender"
        tone="danger"
        loading={deleteMethod.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
