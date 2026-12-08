import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  X,
  Layers,
  Search,
  CheckCircle2,
  AlertCircle,
  Star,
  CheckSquare,
  Square,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useAllDiscounts } from "../../discounts/hooks/useDiscounts.js";
import { DiscountCampaignPicker } from "../../discounts/components/index.js";
import { useBulkAssignProductDiscount } from "../hooks/useProductDiscounts.js";
import { getDiscountErrorMessage } from "../utils/productDiscountHelper.js";
import { toast } from "../../../../common/components/toast/index.js";

const extractArray = (resp, keys = []) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  for (const k of keys) {
    if (Array.isArray(resp?.[k])) return resp[k];
    if (Array.isArray(resp?.data?.[k])) return resp.data[k];
  }
  if (Array.isArray(resp?.data?.items)) return resp.data.items;
  return [];
};

export default function ProductDiscountBulkAssignModal({
  isOpen = false,
  defaultCompanyId = "",
  defaultDiscountId = "",
  onClose,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const user = useSelector((state) => state.auth.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [companyId, setCompanyId] = useState("");
  const [discountId, setDiscountId] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [productSearch, setProductSearch] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [resultSummary, setResultSummary] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setCompanyId(String(userCompanyId || defaultCompanyId || ""));
    setDiscountId(String(defaultDiscountId || ""));
    setSelectedIds([]);
    setProductSearch("");
    setIsPrimary(false);
    setIsActive(true);
    setResultSummary(null);
    setErrorMsg("");
  }, [isOpen, userCompanyId, defaultCompanyId, defaultDiscountId]);

  const effectiveCompanyId = canSelectCompany ? companyId : userCompanyId;

  const { data: productsResp, isLoading: productsLoading } = useProducts(
    {
      limit: 100,
      ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
    },
    { enabled: isOpen }
  );

  const { data: discountsResp, isLoading: discountsLoading } = useAllDiscounts(
    {
      ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
    },
    { enabled: isOpen }
  );

  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const discounts = useMemo(
    () => extractArray(discountsResp, ["discounts", "items"]),
    [discountsResp]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      const name = String(p.product_name || p.name || "").toLowerCase();
      const code = String(p.product_code || "").toLowerCase();
      return name.includes(q) || code.includes(q);
    });
  }, [products, productSearch]);

  const bulkAssignMutation = useBulkAssignProductDiscount();

  const toggleProduct = (idStr) => {
    setSelectedIds((prev) =>
      prev.includes(idStr) ? prev.filter((x) => x !== idStr) : [...prev, idStr]
    );
  };

  const handleSelectAllVisible = () => {
    const visibleIds = filteredProducts.map((p) => String(p.id));
    setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setResultSummary(null);

    if (canSelectCompany && !companyId) {
      setErrorMsg("Select a company first.");
      return;
    }
    if (!discountId) {
      setErrorMsg("Please choose a discount campaign.");
      return;
    }
    if (selectedIds.length === 0) {
      setErrorMsg("Select at least one product for bulk assignment.");
      return;
    }

    try {
      const resp = await bulkAssignMutation.mutateAsync({
        ...(effectiveCompanyId ? { company_id: String(effectiveCompanyId) } : {}),
        discount_id: String(discountId),
        product_ids: selectedIds,
        is_primary: Boolean(isPrimary),
        is_active: Boolean(isActive),
      });
      const payload = resp?.data || resp;
      setResultSummary(payload);
      toast.success(
        `Assigned to ${payload?.assigned_count ?? 0} product(s)${
          payload?.skipped_count ? ` (${payload.skipped_count} skipped)` : ""
        }`
      );
    } catch (err) {
      const msg = getDiscountErrorMessage(err, "Bulk assignment failed");
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-4xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-primary/5 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">
                Bulk Assign Discount Campaign
              </h3>
              <p className="text-xs text-base-content/60">
                Map one promotional rule across multiple catalog products via{" "}
                <span className="font-mono">/bulk-assign</span>
              </p>
            </div>
          </div>
          <div className="tooltip tooltip-left" data-tip="Close">
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {canSelectCompany && (
            <CompanySelect
              value={companyId}
              onChange={(val) => {
                setCompanyId(val);
                setDiscountId("");
                setSelectedIds([]);
              }}
              required
              label="Target Company"
            />
          )}

          <DiscountCampaignPicker
            label="Discount Campaign"
            required
            discounts={discounts}
            value={discountId}
            onChange={setDiscountId}
            loading={discountsLoading}
            placeholder="Search coupons by code, name, or % / ₹ offer..."
          />

          {/* Products Multi-Select Checklist */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/70">
                Select Target Products ({selectedIds.length} selected)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllVisible}
                  className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                >
                  Select All ({filteredProducts.length})
                </button>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-base-content/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Filter products by name or code..."
                className="input input-sm input-bordered w-full pl-8 rounded-xl"
              />
            </div>

            <div className="max-h-56 overflow-y-auto rounded-2xl border border-base-300 divide-y divide-base-200 bg-base-100">
              {productsLoading ? (
                <div className="p-4 text-center text-base-content/50">Loading products...</div>
              ) : filteredProducts.length === 0 ? (
                <div className="p-6 text-center text-base-content/50">
                  No matching products found for this company.
                </div>
              ) : (
                filteredProducts.map((p) => {
                  const idStr = String(p.id);
                  const checked = selectedIds.includes(idStr);
                  return (
                    <button
                      key={idStr}
                      type="button"
                      onClick={() => toggleProduct(idStr)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        checked ? "bg-primary/5" : "hover:bg-base-200/40"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-base-content/35 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-base-content truncate">
                            {p.product_name || p.name || `Product #${p.id}`}
                          </p>
                          {p.product_code && (
                            <p className="text-[10px] font-mono text-base-content/55 truncate">
                              {p.product_code}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-base-content/45 shrink-0">
                        #{p.id}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" />
                <span className="font-semibold text-base-content">Promote Primary</span>
              </div>
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="toggle toggle-warning toggle-sm"
              />
            </label>

            <label className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
              <span className="font-semibold text-base-content">Activate Immediately</span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="toggle toggle-success toggle-sm"
              />
            </label>
          </div>

          {/* Summary Report after Submission */}
          {resultSummary && (
            <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  Assigned: {resultSummary.assigned_count ?? 0} · Skipped:{" "}
                  {resultSummary.skipped_count ?? 0}
                </span>
              </div>
              {Array.isArray(resultSummary.skipped) && resultSummary.skipped.length > 0 && (
                <div className="space-y-1 max-h-28 overflow-y-auto text-[11px] text-base-content/70">
                  {resultSummary.skipped.map((sk, i) => (
                    <div key={`${sk.product_id}-${i}`} className="font-mono">
                      • Product #{sk.product_id}: {sk.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              disabled={bulkAssignMutation.isPending}
            >
              {resultSummary ? "Done" : "Cancel"}
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={Layers}
              loading={bulkAssignMutation.isPending}
            >
              Assign to {selectedIds.length || 0} Product{selectedIds.length === 1 ? "" : "s"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

