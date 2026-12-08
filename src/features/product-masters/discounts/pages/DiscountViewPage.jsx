import React, { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Tag,
  Calculator,
  Edit,
  Trash2,
  Copy,
  Check,
  Calendar,
  Layers,
  Clock,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { toast } from "../../../../common/components/toast/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import {
  useDiscount,
  useUpdateDiscount,
  useUpdateDiscountStatus,
  useDeleteDiscount,
} from "../hooks/useDiscounts.js";
import {
  DiscountThumb,
  DiscountFormModal,
  DiscountDeleteModal,
  DiscountCalculatorModal,
  DiscountGuidanceHints,
} from "../components/index.js";
import {
  DISCOUNT_TYPES,
  formatDiscountValue,
  formatCurrency,
  computeCampaignStatusClient,
  getCampaignStatusMeta,
  formatDateTimeDisplay,
  calculateDiscountLocal,
  getDiscountErrorMessage,
} from "../utils/discountHelper.js";

/**
 * DiscountViewPage Component
 * Dedicated detail view & bill preview inspector (/products/discounts/:id).
 */
export default function DiscountViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: discountResponse, isLoading, isError, refetch } = useDiscount(id);
  const discount = discountResponse?.data || discountResponse;

  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const updateMutation = useUpdateDiscount();
  const statusMutation = useUpdateDiscountStatus();
  const deleteMutation = useDeleteDiscount();

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-base-300/40 rounded-2xl w-1/3" />
        <div className="h-64 bg-base-300/30 rounded-3xl" />
        <div className="h-48 bg-base-300/30 rounded-3xl" />
      </div>
    );
  }

  if (isError || !discount) {
    return (
      <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-600 border border-rose-500/20 flex items-center justify-center mx-auto">
          <Tag className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-black text-base-content">Discount Campaign Not Found</h3>
          <p className="text-xs text-base-content/60 max-w-md mx-auto">
            The discount campaign #{id} could not be found or you do not have access to it.
          </p>
        </div>
        <Link to={ROUTES.DISCOUNTS || "/products/discounts"}>
          <Button variant="outline" size="sm" icon={ArrowLeft}>
            Back to Discounts
          </Button>
        </Link>
      </div>
    );
  }

  const status = computeCampaignStatusClient(discount);
  const statusMeta = getCampaignStatusMeta(status);
  const sampleQty = Math.max(1, Number(discount.minimum_quantity) || 1);

  const sampleTiers = [1500, 3000, 7500].map((amt) => ({
    amount: amt,
    ...calculateDiscountLocal({
      amount: amt,
      quantity: sampleQty,
      discount_type: discount.discount_type,
      discount_value: discount.discount_value,
      minimum_quantity: discount.minimum_quantity,
      maximum_discount: discount.maximum_discount,
      is_active: discount.is_active,
      start_at: discount.start_at,
      end_at: discount.end_at,
    }),
  }));

  const handleCopyCode = () => {
    if (!discount.discount_code) return;
    navigator.clipboard?.writeText(discount.discount_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
    toast.success(`Promo code "${discount.discount_code}" copied!`);
  };

  const handleToggleStatus = async () => {
    try {
      await statusMutation.mutateAsync({
        id: discount.id,
        is_active: !discount.is_active,
      });
      toast.success(
        `Campaign ${!discount.is_active ? "activated" : "paused"} successfully.`
      );
      refetch();
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to toggle discount status"));
    }
  };

  const handleUpdate = async (payload) => {
    try {
      await updateMutation.mutateAsync({ id: discount.id, ...payload });
      toast.success("Discount campaign updated successfully.");
      setFormOpen(false);
      refetch();
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to update discount"));
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(discount.id);
      toast.success("Discount campaign deleted.");
      navigate(ROUTES.DISCOUNTS || "/products/discounts");
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to delete discount"));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={discount.discount_name}
        subtitle={`Promo Code: ${discount.discount_code} · Offer: ${formatDiscountValue(
          discount.discount_type,
          discount.discount_value
        )}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Product Master", href: "/products" },
          { label: "Discounts", href: ROUTES.DISCOUNTS || "/products/discounts" },
          { label: discount.discount_code || `#${id}`, active: true },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link to={ROUTES.DISCOUNTS || "/products/discounts"}>
              <Button variant="outline" size="sm" icon={ArrowLeft}>
                Back
              </Button>
            </Link>

            <Link to={`/products/product-discounts?discount_id=${discount.id}`}>
              <Button variant="outline" size="sm" icon={Layers}>
                Mapped Products
              </Button>
            </Link>

            <Button
              variant="outline"
              size="sm"
              icon={Calculator}
              onClick={() => setCalculatorOpen(true)}
            >
              Simulate & Stack
            </Button>

            <Button
              variant="clip-six"
              size="sm"
              icon={Edit}
              onClick={() => setFormOpen(true)}
            >
              Edit Campaign
            </Button>

            <div className="tooltip tooltip-bottom tooltip-error" data-tip="Delete Discount">
              <Button
                variant="clip-four"
                size="sm"
                icon={Trash2}
                onClick={() => setDeleteOpen(true)}
              />
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4 min-w-0">
                <DiscountThumb discount={discount} size="xl" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-black text-base-content truncate">
                      {discount.discount_name}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusMeta.pillClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor}`} />
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                      {discount.discount_code}
                    </span>
                    <div
                      className="tooltip tooltip-top"
                      data-tip={copiedCode ? "Copied!" : "Copy promo code"}
                    >
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="text-xs text-base-content/55 hover:text-primary flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedCode ? "Copied" : "Copy Code"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="tooltip tooltip-top"
                data-tip={discount.is_active ? "Pause campaign" : "Enable campaign"}
              >
                <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-xl bg-base-200/60 border border-base-300">
                  <input
                    type="checkbox"
                    checked={Boolean(discount.is_active)}
                    onChange={handleToggleStatus}
                    disabled={statusMutation.isPending}
                    className="toggle toggle-success toggle-sm cursor-pointer"
                  />
                  <span className="text-xs font-bold text-base-content">
                    {discount.is_active ? "POS Active" : "Paused"}
                  </span>
                </label>
              </div>
            </div>

            {/* Bento Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20">
                <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block">
                  Offer Value
                </span>
                <p className="text-2xl font-black text-primary font-mono mt-0.5">
                  {formatDiscountValue(discount.discount_type, discount.discount_value)}
                </p>
                <span className="text-[10px] text-base-content/50 block mt-1">
                  {discount.discount_type === DISCOUNT_TYPES.FIXED_AMOUNT
                    ? "Flat Deduction"
                    : "Percentage Off"}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block">
                  Minimum Qty
                </span>
                <p className="text-2xl font-black text-base-content font-mono mt-0.5">
                  {discount.minimum_quantity ?? 1}
                </p>
                <span className="text-[10px] text-base-content/50 block mt-1">
                  Required cart items
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block">
                  Max Cap Limit
                </span>
                <p className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                  {discount.maximum_discount !== null && discount.maximum_discount !== undefined
                    ? formatCurrency(discount.maximum_discount)
                    : "Unlimited"}
                </p>
                <span className="text-[10px] text-base-content/50 block mt-1">
                  Max discount per order
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block">
                  Priority & Stack
                </span>
                <p className="text-lg font-black text-base-content font-mono mt-1 flex items-center gap-1.5">
                  <span>P{discount.priority ?? 0}</span>
                  {discount.is_stackable && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary/15 text-primary font-sans font-bold">
                      Stack
                    </span>
                  )}
                </p>
                <span className="text-[10px] text-base-content/50 block mt-1">
                  {discount.is_stackable ? "Combines with others" : "Exclusive offer"}
                </span>
              </div>
            </div>

            {/* Schedule & Audit Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-2.5 text-xs">
                <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-primary" /> Validity Schedule
                </span>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Starts At:</span>
                    <span className="font-mono font-semibold text-base-content">
                      {discount.start_at ? formatDateTimeDisplay(discount.start_at) : "Immediately"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Ends At:</span>
                    <span className="font-mono font-semibold text-base-content">
                      {discount.end_at ? formatDateTimeDisplay(discount.end_at) : "Never Expires"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Company:</span>
                    <span className="font-semibold text-base-content">
                      {discount.company_name || `#${discount.company_id}`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-2.5 text-xs">
                <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-primary" /> Governance & Audit
                </span>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Created By:</span>
                    <span className="font-semibold text-base-content">
                      {discount.created_by_name ||
                        (discount.created_by ? `User #${discount.created_by}` : "System")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Created At:</span>
                    <span className="font-mono font-semibold text-base-content">
                      {formatDateTimeDisplay(discount.created_at)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Last Updated:</span>
                    <span className="font-mono font-semibold text-base-content">
                      {formatDateTimeDisplay(discount.updated_at)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DiscountGuidanceHints defaultOpen={true} collapsible compact />
        </div>

        {/* Right Column: POS Checkout Matrix */}
        <div className="space-y-6">
          <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-primary" />
              <h3 className="text-sm font-black text-base-content">POS Bill Tier Preview</h3>
            </div>
            <p className="text-xs text-base-content/60">
              Preview deductions across sample boutique bill totals ({sampleQty} item
              {sampleQty > 1 ? "s" : ""}):
            </p>

            <div className="space-y-2.5">
              {sampleTiers.map((tier) => (
                <div
                  key={tier.amount}
                  className="p-3.5 rounded-2xl bg-base-200/45 border border-base-200 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-base-content">
                      Bill {formatCurrency(tier.amount)}
                    </span>
                    <span className="font-bold text-emerald-600">
                      -{formatCurrency(tier.applied_discount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-base-content/60">
                      {tier.is_applicable
                        ? `${tier.savings_percentage}% savings`
                        : tier.reason_inapplicable}
                    </span>
                    <span className="font-mono font-black text-primary">
                      Pay {formatCurrency(tier.final_amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              icon={Layers}
              onClick={() => setCalculatorOpen(true)}
              className="w-full"
            >
              Open Stacking & Code Simulator
            </Button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <DiscountFormModal
        isOpen={formOpen}
        mode="edit"
        initialData={discount}
        onClose={() => setFormOpen(false)}
        onSubmit={handleUpdate}
        isSubmitting={updateMutation.isPending}
      />

      <DiscountDeleteModal
        isOpen={deleteOpen}
        discount={discount}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        isDeleting={deleteMutation.isPending}
      />

      <DiscountCalculatorModal
        isOpen={calculatorOpen}
        initialDiscount={discount}
        companyId={discount.company_id}
        onClose={() => setCalculatorOpen(false)}
      />
    </div>
  );
}
