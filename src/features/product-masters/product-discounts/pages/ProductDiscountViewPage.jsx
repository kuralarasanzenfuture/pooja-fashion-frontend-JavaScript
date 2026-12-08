import React, { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Calculator,
  Tag,
  Package,
  Layers,
  Star,
  Clock,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import PageHeader from "../../../../common/components/PageHeader.jsx";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { toast } from "../../../../common/components/toast/index.js";
import {
  useProductDiscount,
  useProductDiscountsByProduct,
  useProductDiscountsByDiscount,
  useToggleProductDiscountStatus,
  useSetPrimaryProductDiscount,
  useDeleteProductDiscount,
} from "../hooks/useProductDiscounts.js";
import {
  ProductDiscountFormModal,
  ProductDiscountResolverModal,
  ProductDiscountDeleteModal,
} from "../components/index.js";
import {
  formatDiscountValue,
  formatCurrency,
  formatDateTimeDisplay,
  getMappingScopeMeta,
  getMappingCampaignStatus,
  getCampaignStatusMeta,
  getDiscountErrorMessage,
} from "../utils/productDiscountHelper.js";

const extractArray = (resp) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  return [];
};

export default function ProductDiscountViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [editOpen, setEditOpen] = useState(false);
  const [resolverOpen, setResolverOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const { data: resp, isLoading, isError, refetch } = useProductDiscount(id);
  const mapping = resp?.data || resp;

  const { data: byProductResp } = useProductDiscountsByProduct(
    mapping?.product_id,
    {},
    { enabled: Boolean(mapping?.product_id) }
  );
  const { data: byDiscountResp } = useProductDiscountsByDiscount(
    mapping?.discount_id,
    {},
    { enabled: Boolean(mapping?.discount_id) }
  );

  const toggleStatusMutation = useToggleProductDiscountStatus();
  const setPrimaryMutation = useSetPrimaryProductDiscount();
  const deleteMutation = useDeleteProductDiscount();

  const productSiblings = useMemo(() => extractArray(byProductResp), [byProductResp]);
  const discountSiblings = useMemo(() => extractArray(byDiscountResp), [byDiscountResp]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-pulse">
        <div className="h-9 bg-base-200 rounded-xl w-64" />
        <div className="h-64 bg-base-200 rounded-3xl w-full" />
      </div>
    );
  }

  if (isError || !mapping?.id) {
    return (
      <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-600 border border-rose-500/20 flex items-center justify-center mx-auto">
          <Tag className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-black text-base-content">
            Product Discount Mapping Not Found
          </h3>
          <p className="text-xs text-base-content/60 max-w-md mx-auto">
            Mapping #{id} could not be found or you do not have access to it.
          </p>
        </div>
        <Link to={ROUTES.PRODUCT_DISCOUNTS || "/products/product-discounts"}>
          <Button variant="outline" size="sm" icon={ArrowLeft}>
            Back to Product Discounts
          </Button>
        </Link>
      </div>
    );
  }

  const scope = getMappingScopeMeta(mapping);
  const campStatus = getMappingCampaignStatus(mapping);
  const campMeta = getCampaignStatusMeta(campStatus);

  const handleCopy = () => {
    if (!mapping.discount_code) return;
    navigator.clipboard?.writeText(mapping.discount_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
    toast.success(`Copied promo code "${mapping.discount_code}"`);
  };

  const handleToggleStatus = async () => {
    try {
      await toggleStatusMutation.mutateAsync({
        id: mapping.id,
        is_active: !mapping.is_active,
      });
      toast.success(`Mapping ${!mapping.is_active ? "activated" : "paused"}`);
      refetch();
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to update mapping status"));
    }
  };

  const handleSetPrimary = async () => {
    try {
      await setPrimaryMutation.mutateAsync(mapping.id);
      toast.success("Set as Primary discount");
      refetch();
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to promote mapping"));
    }
  };

  const handleConfirmDelete = async () => {
    try {
      await deleteMutation.mutateAsync(mapping.id);
      toast.success("Mapping removed");
      navigate(ROUTES.PRODUCT_DISCOUNTS || "/products/product-discounts");
    } catch (err) {
      toast.error(getDiscountErrorMessage(err, "Failed to remove mapping"));
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={`${mapping.product_name || `Product #${mapping.product_id}`} — ${
          mapping.discount_code || `Discount #${mapping.discount_id}`
        }`}
        subtitle={`${scope.label} mapping #${mapping.id} · Offer: ${formatDiscountValue(
          mapping.discount_type,
          mapping.discount_value
        )}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Products", href: "/products" },
          {
            label: "Product Discounts",
            href: ROUTES.PRODUCT_DISCOUNTS || "/products/product-discounts",
          },
          { label: `Mapping #${mapping.id}`, active: true },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link to={ROUTES.PRODUCT_DISCOUNTS || "/products/product-discounts"}>
              <Button variant="outline" size="sm" icon={ArrowLeft}>
                Back
              </Button>
            </Link>

            <Button
              variant="outline"
              size="sm"
              icon={Calculator}
              onClick={() => setResolverOpen(true)}
            >
              POS Resolve
            </Button>

            <Button
              variant="clip-six"
              size="sm"
              icon={Edit}
              onClick={() => setEditOpen(true)}
            >
              Edit Mapping
            </Button>

            <div className="tooltip tooltip-bottom tooltip-error" data-tip="Remove Mapping">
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
          {/* Core Summary */}
          <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs space-y-5">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${scope.badgeClass}`}
                  >
                    {scope.label}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${campMeta.pillClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${campMeta.dotColor}`} />
                    {campMeta.label}
                  </span>
                  {mapping.is_primary && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      Primary Offer
                    </span>
                  )}
                </div>

                <h2 className="text-xl font-black text-base-content">
                  {mapping.discount_name || mapping.discount_code}
                </h2>
                <div className="flex items-center gap-2 text-xs text-base-content/70">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 font-mono font-bold px-2.5 py-1 rounded-lg bg-base-200 hover:bg-primary/10 hover:text-primary border border-base-300 cursor-pointer"
                  >
                    <span>{mapping.discount_code}</span>
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <span>· Priority P{mapping.priority ?? 0}</span>
                  {mapping.is_stackable && (
                    <span className="text-primary font-bold">· Stackable</span>
                  )}
                </div>
              </div>

              <div className="text-right">
                <span className="text-[11px] uppercase tracking-wider font-bold text-base-content/50 block">
                  Discount Offer
                </span>
                <span className="text-3xl font-black font-mono text-primary">
                  {formatDiscountValue(mapping.discount_type, mapping.discount_value)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-base-200 text-xs">
              <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-primary" /> Assigned Product / Variant
                </span>
                <div className="space-y-1">
                  <Link
                    to={`/products/${mapping.product_id}`}
                    className="font-bold text-sm text-base-content hover:text-primary inline-flex items-center gap-1"
                  >
                    <span>{mapping.product_name || `Product #${mapping.product_id}`}</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  {mapping.product_code && (
                    <p className="font-mono text-[11px] text-base-content/55">
                      Code: {mapping.product_code}
                    </p>
                  )}
                  {mapping.variant_id ? (
                    <Link
                      to={`/products/variants/${mapping.variant_id}`}
                      className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>
                        {mapping.variant_name || `Variant #${mapping.variant_id}`}
                        {mapping.variant_sku ? ` (${mapping.variant_sku})` : ""}
                      </span>
                    </Link>
                  ) : (
                    <p className="text-base-content/60">Scope: Product-Wide fallback</p>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary" /> Rules & Governance
                </span>
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Min Quantity:</span>
                    <span className="font-mono font-bold">{mapping.minimum_quantity ?? 1}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Max Discount Cap:</span>
                    <span className="font-mono font-bold">
                      {mapping.maximum_discount != null
                        ? formatCurrency(mapping.maximum_discount)
                        : "Uncapped"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Updated By:</span>
                    <span className="font-semibold">
                      {mapping.updated_by_name || mapping.created_by_name || "System"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-base-content/60">Created At:</span>
                    <span className="font-mono">{formatDateTimeDisplay(mapping.created_at)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* All Discounts Assigned to This Product */}
          <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-base-content">
                Other Promotions on {mapping.product_name || `Product #${mapping.product_id}`} (
                {productSiblings.length})
              </h3>
              <Link
                to={`/products/product-discounts?product_id=${mapping.product_id}`}
                className="text-xs font-bold text-primary hover:underline"
              >
                Filter All →
              </Link>
            </div>
            <div className="divide-y divide-base-200">
              {productSiblings.map((item) => (
                <Link
                  key={item.id}
                  to={`/products/product-discounts/${item.id}`}
                  className={`py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-base-200/40 px-2 rounded-xl transition-colors ${
                    String(item.id) === String(mapping.id) ? "bg-primary/5" : ""
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-base-200 border border-base-300">
                      {item.discount_code}
                    </span>
                    <span className="font-semibold truncate">{item.discount_name}</span>
                    {item.variant_name && (
                      <span className="text-[10px] text-indigo-600 font-semibold truncate">
                        ({item.variant_name})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-primary">
                      {formatDiscountValue(item.discount_type, item.discount_value)}
                    </span>
                    {item.is_primary && (
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs space-y-4 text-xs">
            <h3 className="text-sm font-black text-base-content">Mapping Controls</h3>

            <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {mapping.is_active ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-500" />
                )}
                <span className="font-bold">
                  {mapping.is_active ? "Active in POS" : "Paused"}
                </span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(mapping.is_active)}
                disabled={toggleStatusMutation.isPending}
                onChange={handleToggleStatus}
                className="toggle toggle-success toggle-sm"
              />
            </div>

            {!mapping.is_primary && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Star}
                loading={setPrimaryMutation.isPending}
                onClick={handleSetPrimary}
                className="w-full"
              >
                Set as Primary Discount
              </Button>
            )}

            <Link to={`/products/discounts/${mapping.discount_id}`} className="block">
              <Button type="button" variant="outline" size="sm" icon={ExternalLink} className="w-full">
                View Campaign #{mapping.discount_id}
              </Button>
            </Link>
          </div>

          {/* Campaign Products Coverage */}
          <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xs space-y-3 text-xs">
            <h3 className="text-sm font-black text-base-content">
              Products Sharing {mapping.discount_code} ({discountSiblings.length})
            </h3>
            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {discountSiblings.map((sib) => (
                <Link
                  key={sib.id}
                  to={`/products/product-discounts/${sib.id}`}
                  className="p-2.5 rounded-xl border border-base-200 hover:border-primary/40 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-bold truncate">{sib.product_name}</p>
                    <p className="text-[10px] text-base-content/55 truncate">
                      {sib.variant_name || "Product-Wide"}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-base-content/50 shrink-0">
                    #{sib.id}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ProductDiscountFormModal
        isOpen={editOpen}
        initialData={mapping}
        onClose={() => {
          setEditOpen(false);
          refetch();
        }}
      />

      <ProductDiscountResolverModal
        isOpen={resolverOpen}
        defaultCompanyId={mapping.company_id}
        defaultProductId={mapping.product_id}
        defaultVariantId={mapping.variant_id || ""}
        onClose={() => setResolverOpen(false)}
      />

      <ProductDiscountDeleteModal
        isOpen={deleteOpen}
        mapping={mapping}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

