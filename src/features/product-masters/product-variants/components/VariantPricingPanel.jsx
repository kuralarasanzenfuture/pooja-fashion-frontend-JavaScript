import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  DollarSign,
  Plus,
  Edit2,
  Trash2,
  History,
  TrendingUp,
  TrendingDown,
  X,
  Check,
  ArrowRight,
  Clock,
  Tag,
  Search,
  ExternalLink,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import Pagination from "../../../../common/components/ui/pagination/Pagination.jsx";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import VariantFilterDropdown from "./VariantFilterDropdown.jsx";
import { toast } from "../../../../common/components/toast/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import {
  PRICE_TYPE_OPTIONS,
  PRICE_TYPE_STYLES,
  formatCurrency,
  calculateDiscountPercentage,
  calculateMarginPercentage,
} from "../utils/variantHelper.js";
import {
  useVariantPriceHistory,
  useCreateProductPrice,
  useUpdateProductPrice,
  useUpdateProductPriceStatus,
  useDeleteProductPrice,
} from "../hooks/useProductVariants.js";
import {
  enrichHistoryWithPriorSnapshots,
  isActualPriceChangeEntry,
  classifyHistoryEvent,
} from "../../price-history/utils/priceHistoryHelper.js";

const extractHistoryList = (resp) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  if (Array.isArray(resp?.data?.history)) return resp.data.history;
  if (Array.isArray(resp?.history)) return resp.history;
  if (Array.isArray(resp?.data?.items)) return resp.data.items;
  return [];
};

const INITIAL_PRICE_FORM = {
  variant_item_id: "",
  price_type: "RETAIL",
  mrp: "",
  selling_price: "",
  min_selling_price: "",
  cost_price: "",
  purchase_price: "",
  currency_code: "INR",
  reason: "",
  is_active: true,
};

/**
 * Multi-Tier Pricing Matrix + Audit History Timeline for a Product Variant.
 */
export default function VariantPricingPanel({
  variant,
  items = [],
  prices = [],
  priceHistory = [],
  onRefresh,
}) {
  const [modal, setModal] = useState({ open: false, mode: "add", price: null });
  const [form, setForm] = useState(INITIAL_PRICE_FORM);
  const [formError, setFormError] = useState("");
  const [tierFilter, setTierFilter] = useState("");
  const [itemFilter, setItemFilter] = useState("");
  const [historyTab, setHistoryTab] = useState("ALL");
  const [historyDirection, setHistoryDirection] = useState("all"); // "all" | "increase" | "decrease"
  const [historySearch, setHistorySearch] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  const { data: fullHistoryResp, isFetching: isHistoryFetching } = useVariantPriceHistory(
    {
      variant_id: variant?.id,
      limit: 100,
      sort_by: "changed_at",
      sort_order: "desc",
    },
    { enabled: Boolean(variant?.id) }
  );

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    modal.open,
    () => setModal({ open: false, mode: "add", price: null })
  );

  const createPriceMutation = useCreateProductPrice();
  const updatePriceMutation = useUpdateProductPrice();
  const statusPriceMutation = useUpdateProductPriceStatus();
  const deletePriceMutation = useDeleteProductPrice();

  const openAddPriceModal = (presetItemId = "", presetTier = "RETAIL") => {
    const defaultItem = items.find((it) => it.is_default) || items[0];
    setForm({
      ...INITIAL_PRICE_FORM,
      variant_item_id: presetItemId ? String(presetItemId) : defaultItem ? String(defaultItem.id) : "",
      price_type: presetTier,
      reason: "New rate assignment",
    });
    setFormError("");
    setModal({ open: true, mode: "add", price: null });
  };

  const openEditPriceModal = (pr) => {
    setForm({
      variant_item_id: pr.variant_item_id ? String(pr.variant_item_id) : "",
      price_type: pr.price_type || "RETAIL",
      mrp: pr.mrp != null ? String(pr.mrp) : "",
      selling_price: pr.selling_price != null ? String(pr.selling_price) : "",
      min_selling_price: pr.min_selling_price != null ? String(pr.min_selling_price) : "",
      cost_price: pr.cost_price != null ? String(pr.cost_price) : "",
      purchase_price: pr.purchase_price != null ? String(pr.purchase_price) : "",
      currency_code: pr.currency_code || "INR",
      reason: "",
      is_active: pr.is_active !== undefined ? Boolean(pr.is_active) : true,
    });
    setFormError("");
    setModal({ open: true, mode: "edit", price: pr });
  };

  const handleSavePrice = async (e) => {
    e.preventDefault();
    setFormError("");

    const mrpVal = form.mrp !== "" ? Number(form.mrp) : null;
    const sellVal = form.selling_price !== "" ? Number(form.selling_price) : null;
    const minVal = form.min_selling_price !== "" ? Number(form.min_selling_price) : null;
    const costVal = form.cost_price !== "" ? Number(form.cost_price) : null;
    const purVal = form.purchase_price !== "" ? Number(form.purchase_price) : null;

    if (sellVal === null && mrpVal === null && costVal === null && purVal === null) {
      setFormError("Enter at least one rate (Selling Price or MRP).");
      return;
    }
    if (mrpVal !== null && sellVal !== null && sellVal > mrpVal) {
      setFormError("Selling price cannot exceed MRP.");
      return;
    }
    if (sellVal !== null && minVal !== null && minVal > sellVal) {
      setFormError("Minimum selling floor price cannot exceed selling price.");
      return;
    }

    try {
      if (modal.mode === "edit" && modal.price?.id) {
        await updatePriceMutation.mutateAsync({
          id: modal.price.id,
          data: {
            price_type: form.price_type,
            mrp: mrpVal,
            selling_price: sellVal,
            min_selling_price: minVal,
            cost_price: costVal,
            purchase_price: purVal,
            is_active: Boolean(form.is_active),
            reason: form.reason?.trim() || "Rate adjusted via Variant Pricing panel",
          },
        });
        toast.success("Price updated & logged to audit history.");
      } else {
        const matchingExisting =
          prices.find(
            (p) =>
              p.price_type === form.price_type &&
              p.is_active &&
              (!form.variant_item_id ||
                String(p.variant_item_id || "") === String(form.variant_item_id))
          ) ||
          prices.find(
            (p) =>
              p.price_type === form.price_type &&
              (!form.variant_item_id ||
                String(p.variant_item_id || "") === String(form.variant_item_id))
          );

        if (matchingExisting?.id) {
          await updatePriceMutation.mutateAsync({
            id: matchingExisting.id,
            data: {
              price_type: form.price_type,
              mrp: mrpVal,
              selling_price: sellVal,
              min_selling_price: minVal,
              cost_price: costVal,
              purchase_price: purVal,
              is_active: Boolean(form.is_active),
              reason: form.reason?.trim() || "Price tier revision via Variant Pricing panel",
            },
          });
          toast.success("Price updated & logged to audit history.");
        } else {
          await createPriceMutation.mutateAsync({
            company_id: String(variant.company_id),
            product_id: String(variant.product_id),
            variant_id: String(variant.id),
            variant_item_id: form.variant_item_id ? String(form.variant_item_id) : undefined,
            price_type: form.price_type,
            mrp: mrpVal,
            selling_price: sellVal,
            min_selling_price: minVal,
            cost_price: costVal,
            purchase_price: purVal,
            currency_code: form.currency_code || "INR",
            is_active: Boolean(form.is_active),
            reason: form.reason?.trim() || "Initial tier configuration",
          });
          toast.success("Price tier saved & recorded in audit history.");
        }
      }
      setModal({ open: false, mode: "add", price: null });
      onRefresh?.();
    } catch (err) {
      const msg = err?.response?.data?.message || "Failed to save price.";
      setFormError(msg);
      toast.error(msg);
    }
  };

  const handleToggleStatus = async (pr) => {
    try {
      const next = !pr.is_active;
      await statusPriceMutation.mutateAsync({
        id: pr.id,
        is_active: next,
        reason: next ? "Re-activated from Variant Command Center" : "Deactivated from Variant Command Center",
      });
      toast.success(`Price tier ${next ? "activated" : "deactivated"}.`);
      onRefresh?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update price status.");
    }
  };

  const handleDeletePrice = async (pr) => {
    try {
      await deletePriceMutation.mutateAsync(pr.id);
      toast.success("Price record removed.");
      onRefresh?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete price.");
    }
  };

  // Compute tier summary cards (active price for each tier)
  const tierSummary = useMemo(() => {
    return PRICE_TYPE_OPTIONS.map((opt) => {
      const match =
        prices.find((p) => p.price_type === opt.value && p.is_active) ||
        prices.find((p) => p.price_type === opt.value) ||
        null;
      return { ...opt, price: match };
    });
  }, [prices]);

  const filteredPrices = useMemo(() => {
    return prices.filter((p) => {
      if (tierFilter && p.price_type !== tierFilter) return false;
      if (itemFilter && String(p.variant_item_id) !== String(itemFilter)) return false;
      return true;
    });
  }, [prices, tierFilter, itemFilter]);

  const enrichedHistory = useMemo(() => {
    const apiRows = extractHistoryList(fullHistoryResp);
    const propRows = Array.isArray(priceHistory) ? priceHistory : [];
    const seen = new Set();
    const combined = [];
    for (const r of [...apiRows, ...propRows]) {
      const k = r?.id != null ? `id:${r.id}` : JSON.stringify([r?.changed_at, r?.price_type, r?.new_selling_price]);
      if (!seen.has(k)) {
        seen.add(k);
        combined.push(r);
      }
    }
    combined.sort((a, b) => {
      const tA = a?.changed_at ? new Date(a.changed_at).getTime() : 0;
      const tB = b?.changed_at ? new Date(b.changed_at).getTime() : 0;
      if (tB !== tA) return tB - tA;
      return (Number(b?.id) || 0) - (Number(a?.id) || 0);
    });
    return enrichHistoryWithPriorSnapshots(combined).filter(isActualPriceChangeEntry);
  }, [fullHistoryResp, priceHistory]);

  const serverTotalHistory = Number(
    fullHistoryResp?.meta?.total ?? fullHistoryResp?.pagination?.total ?? enrichedHistory.length
  );

  const historyTabs = useMemo(() => {
    const counts = { ALL: enrichedHistory.length };
    for (const opt of PRICE_TYPE_OPTIONS) {
      counts[opt.value] = 0;
    }
    for (const row of enrichedHistory) {
      const pt = (row.price_type || "RETAIL").toUpperCase();
      counts[pt] = (counts[pt] || 0) + 1;
    }
    return [
      { id: "ALL", label: `All Changes (${counts.ALL})`, icon: History },
      ...PRICE_TYPE_OPTIONS.map((opt) => ({
        id: opt.value,
        label: `${opt.value.charAt(0) + opt.value.slice(1).toLowerCase()} (${counts[opt.value] || 0})`,
      })),
    ];
  }, [enrichedHistory]);

  const tierScopedHistory = useMemo(() => {
    if (historyTab === "ALL") return enrichedHistory;
    return enrichedHistory.filter(
      (h) => (h.price_type || "RETAIL").toUpperCase() === historyTab
    );
  }, [enrichedHistory, historyTab]);

  const directionCounts = useMemo(() => {
    let increase = 0;
    let decrease = 0;
    for (const row of tierScopedHistory) {
      const ev = classifyHistoryEvent(row);
      if (ev.key === "increase") increase += 1;
      else if (ev.key === "decrease") decrease += 1;
    }
    return { all: tierScopedHistory.length, increase, decrease };
  }, [tierScopedHistory]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return tierScopedHistory.filter((h) => {
      if (historyDirection !== "all") {
        const ev = classifyHistoryEvent(h);
        if (ev.key !== historyDirection) return false;
      }
      if (!q) return true;
      const txt = [
        h.price_type,
        h.reason,
        h.changed_by_name,
        h.old_selling_price,
        h.new_selling_price,
        h.old_mrp,
        h.new_mrp,
        h.old_cost_price,
        h.new_cost_price,
      ]
        .filter((v) => v !== null && v !== undefined && v !== "")
        .join(" ")
        .toLowerCase();
      return txt.includes(q);
    });
  }, [tierScopedHistory, historyDirection, historySearch]);

  const totalHistoryPages = Math.max(1, Math.ceil(filteredHistory.length / historyPageSize));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const paginatedHistory = useMemo(() => {
    const start = (safeHistoryPage - 1) * historyPageSize;
    return filteredHistory.slice(start, start + historyPageSize);
  }, [filteredHistory, safeHistoryPage, historyPageSize]);

  const isSaving = createPriceMutation.isPending || updatePriceMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-base-content">
            Multi-Tier Pricing Matrix & Rate Audit
          </h3>
          <p className="text-xs text-base-content/60">
            Configure Retail POS, Wholesale B2B, Festive Special, and Online rates per size SKU with automatic historical auditing.
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          disabled={items.length === 0}
          onClick={() => openAddPriceModal()}
        >
          Add / Update Price
        </Button>
      </div>

      {items.length === 0 && (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 font-medium">
          This variant has no Size/Unit SKU items yet. Add at least one SKU in the "Size & Unit SKUs" tab before setting prices.
        </div>
      )}

      {/* 4 Channel Tier Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {tierSummary.map((tier) => {
          const pr = tier.price;
          const discount = pr ? calculateDiscountPercentage(pr.mrp, pr.selling_price) : null;
          return (
            <div
              key={tier.value}
              className="rounded-2xl border border-base-300 bg-base-200/35 p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    PRICE_TYPE_STYLES[tier.value] || "bg-base-200 border-base-300"
                  }`}
                >
                  {tier.value}
                </span>
                <button
                  type="button"
                  disabled={items.length === 0}
                  onClick={() => (pr ? openEditPriceModal(pr) : openAddPriceModal("", tier.value))}
                  className="text-[11px] font-bold text-primary hover:underline cursor-pointer disabled:opacity-40"
                >
                  {pr ? "Revise" : "+ Set"}
                </button>
              </div>
              <div>
                <p className="text-xl font-black font-mono text-base-content">
                  {pr?.selling_price != null ? formatCurrency(pr.selling_price, pr.currency_code) : "Not set"}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-base-content/55 mt-0.5">
                  {pr?.mrp != null && <span>MRP {formatCurrency(pr.mrp, pr.currency_code, false)}</span>}
                  {discount > 0 && <span className="text-emerald-600 font-bold">({discount}% off)</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Bar for Price Table */}
      <div className="flex flex-wrap items-center gap-2">
        <VariantFilterDropdown
          label="All Price Tiers"
          value={tierFilter}
          icon={Tag}
          minWidth="min-w-[155px]"
          options={[
            { value: "", label: "All Price Tiers", icon: Tag },
            ...PRICE_TYPE_OPTIONS.map((o) => ({
              value: o.value,
              label: o.value,
            })),
          ]}
          onChange={setTierFilter}
        />
        {items.length > 1 && (
          <VariantFilterDropdown
            label={`All Size SKUs (${items.length})`}
            value={itemFilter}
            minWidth="min-w-[175px]"
            options={[
              { value: "", label: `All Size SKUs (${items.length})` },
              ...items.map((it) => ({
                value: String(it.id),
                label: it.size?.name || it.size?.code || "STD",
                badge: it.sku,
              })),
            ]}
            onChange={setItemFilter}
          />
        )}
      </div>

      {/* Price Rows Table */}
      {filteredPrices.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border border-base-300 bg-base-200/30">
          <DollarSign className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-base-content">No pricing tiers configured</h4>
          <p className="text-xs text-base-content/60 mt-1">
            Add Retail, Wholesale, or Special pricing tiers to enable POS checkout and margin tracking.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-base-300 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
              <tr>
                <th className="py-3 px-4">SKU / Size</th>
                <th className="py-3 px-4">Tier</th>
                <th className="py-3 px-4">MRP</th>
                <th className="py-3 px-4">Selling Price</th>
                <th className="py-3 px-4">Min Floor</th>
                <th className="py-3 px-4">Cost / Purchase</th>
                <th className="py-3 px-4">Margin</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200">
              {filteredPrices.map((pr) => {
                const margin = calculateMarginPercentage(pr.cost_price, pr.selling_price);
                const disc = calculateDiscountPercentage(pr.mrp, pr.selling_price);
                return (
                  <tr key={pr.id} className="hover:bg-base-200/40">
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-primary block">
                        {pr.variant_item_sku || pr.variant_sku || "Default"}
                      </span>
                      {pr.size_name && (
                        <span className="text-[10px] text-base-content/55">
                          Size: {pr.size_name} {pr.unit_code ? `(${pr.unit_code})` : ""}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          PRICE_TYPE_STYLES[pr.price_type] || "bg-base-200"
                        }`}
                      >
                        {pr.price_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-base-content/80">
                      {formatCurrency(pr.mrp, pr.currency_code)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-extrabold text-sm text-base-content">
                        {formatCurrency(pr.selling_price, pr.currency_code)}
                      </span>
                      {disc > 0 && (
                        <span className="ml-1.5 text-[10px] font-bold text-emerald-600">
                          -{disc}%
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-base-content/70">
                      {formatCurrency(pr.min_selling_price, pr.currency_code)}
                    </td>
                    <td className="py-3 px-4 font-mono text-base-content/70">
                      <span>{formatCurrency(pr.cost_price, pr.currency_code)}</span>
                      {pr.purchase_price != null && (
                        <span className="block text-[10px] text-base-content/45">
                          Pur: {formatCurrency(pr.purchase_price, pr.currency_code)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {margin !== null ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
                          {margin}%
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(pr)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                          pr.is_active
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                            : "bg-base-200 text-base-content/50 border-base-300"
                        }`}
                      >
                        {pr.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="Revise price (logs audit history)">
                          <button
                            type="button"
                            onClick={() => openEditPriceModal(pr)}
                            className="p-1.5 rounded-lg text-base-content/50 hover:text-amber-600 hover:bg-amber-500/10 cursor-pointer"
                            aria-label="Revise price"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete price record">
                          <button
                            type="button"
                            onClick={() => handleDeletePrice(pr)}
                            className="p-1.5 rounded-lg text-base-content/50 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                            aria-label="Delete price record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB-BASED PRICE CHANGE HISTORY (Handles Large Volumes & Changing History Only) */}
      <div className="space-y-4 pt-4 border-t border-base-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              <h4 className="text-sm font-extrabold text-base-content">
                Price Change History ({enrichedHistory.length})
              </h4>
              {isHistoryFetching && (
                <span className="loading loading-spinner loading-xs text-primary" />
              )}
            </div>
            <p className="text-[11px] text-base-content/55 mt-0.5">
              Showing only revisions where Selling Price, MRP, Cost, or Purchase rate changed.
              {serverTotalHistory > 100 && (
                <span className="ml-1 font-semibold text-primary">
                  (Latest 100 audit records loaded — open Full Audit Ledger for complete archive)
                </span>
              )}
            </p>
          </div>

          {variant?.id && (
            <Link
              to={`/products/price-history?variant_id=${variant.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-base-300 bg-base-100 hover:border-primary/50 hover:text-primary text-xs font-bold transition-colors"
            >
              <span>Full Audit Ledger</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Tier Tabs + Search & Direction Filter Controls */}
        <div className="rounded-2xl border border-base-300 bg-base-200/25 p-3 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="overflow-x-auto scrollbar-none pb-0.5">
              <SlidingTabs
                variant="segmented"
                size="xs"
                activeTab={historyTab}
                onChange={(nextTab) => {
                  setHistoryTab(nextTab);
                  setHistoryPage(1);
                }}
                tabs={historyTabs}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Direction Quick Filter Pills */}
              <div className="inline-flex items-center rounded-xl border border-base-300 bg-base-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setHistoryDirection("all");
                    setHistoryPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    historyDirection === "all"
                      ? "bg-base-content text-base-100"
                      : "text-base-content/65 hover:text-base-content"
                  }`}
                >
                  All ({directionCounts.all})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHistoryDirection("increase");
                    setHistoryPage(1);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    historyDirection === "increase"
                      ? "bg-emerald-600 text-white"
                      : "text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"
                  }`}
                >
                  <TrendingUp className="w-3 h-3" />
                  <span>Up ({directionCounts.increase})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHistoryDirection("decrease");
                    setHistoryPage(1);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    historyDirection === "decrease"
                      ? "bg-rose-600 text-white"
                      : "text-rose-700 dark:text-rose-300 hover:bg-rose-500/10"
                  }`}
                >
                  <TrendingDown className="w-3 h-3" />
                  <span>Down ({directionCounts.decrease})</span>
                </button>
              </div>

              {/* Search within changes */}
              <div className="relative min-w-[200px] flex-1 sm:flex-none">
                <Search className="w-3.5 h-3.5 text-base-content/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => {
                    setHistorySearch(e.target.value);
                    setHistoryPage(1);
                  }}
                  placeholder="Search reason, actor, rate..."
                  className="w-full sm:w-52 pl-8 pr-7 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
                />
                {historySearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistorySearch("");
                      setHistoryPage(1);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content cursor-pointer"
                    aria-label="Clear history search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <AnimatedTabContent activeTab={`${historyTab}:${historyDirection}`}>
            {filteredHistory.length === 0 ? (
              <div className="p-8 rounded-2xl border border-base-300 bg-base-100 text-center space-y-1.5">
                <p className="text-xs font-bold text-base-content">
                  {enrichedHistory.length === 0
                    ? "No price changes recorded yet"
                    : "No price changes match this tab or filter"}
                </p>
                <p className="text-[11px] text-base-content/55 max-w-md mx-auto">
                  {enrichedHistory.length === 0
                    ? "Initial rate setups and unchanged status logs are excluded; only actual Selling, MRP, Cost, or Purchase revisions appear here."
                    : "Try switching tabs, clearing the search query, or viewing All directions."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl border border-base-300 bg-base-100 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                      <tr>
                        <th className="py-2.5 px-4">Timestamp</th>
                        <th className="py-2.5 px-4">Tier</th>
                        <th className="py-2.5 px-4">Selling Price Change</th>
                        <th className="py-2.5 px-4">MRP Change</th>
                        <th className="py-2.5 px-4">Cost / Purchase Change</th>
                        <th className="py-2.5 px-4">Reason</th>
                        <th className="py-2.5 px-4 text-right">Changed By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base-200">
                      {paginatedHistory.map((h) => {
                  const getDiff = (oldVal, newVal) =>
                    oldVal != null && newVal != null ? Number(newVal) - Number(oldVal) : null;
                  const sellDiff = getDiff(h.old_selling_price, h.new_selling_price);
                  const mrpDiff = getDiff(h.old_mrp, h.new_mrp);
                  const costDiff = getDiff(h.old_cost_price, h.new_cost_price);
                  const purDiff = getDiff(h.old_purchase_price, h.new_purchase_price);

                  const renderInlineDelta = (diffVal) => {
                    if (diffVal === null || diffVal === 0) return null;
                    const up = diffVal > 0;
                    return (
                      <span
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${
                          up
                            ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                            : "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30"
                        }`}
                      >
                        {up ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                        {up ? `+${formatCurrency(diffVal)}` : formatCurrency(diffVal)}
                      </span>
                    );
                  };

                  return (
                    <tr
                      key={h.id}
                      className={`transition-colors ${
                        sellDiff !== null && sellDiff > 0
                          ? "shadow-[inset_3px_0_0_#10b981] hover:bg-emerald-500/[0.04]"
                          : sellDiff !== null && sellDiff < 0
                          ? "shadow-[inset_3px_0_0_#f43f5e] hover:bg-rose-500/[0.04]"
                          : "hover:bg-base-200/35"
                      }`}
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap text-base-content/70">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-base-content/40" />
                          {h.changed_at ? new Date(h.changed_at).toLocaleString() : "—"}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            PRICE_TYPE_STYLES[h.price_type] || "bg-base-200"
                          }`}
                        >
                          {h.price_type}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={
                              sellDiff !== null && sellDiff !== 0
                                ? "line-through text-base-content/45"
                                : "text-base-content/50"
                            }
                          >
                            {h.old_selling_price != null ? formatCurrency(h.old_selling_price) : "—"}
                          </span>
                          <ArrowRight
                            className={`w-3 h-3 ${
                              sellDiff !== null && sellDiff > 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : sellDiff !== null && sellDiff < 0
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-base-content/40"
                            }`}
                          />
                          <span
                            className={`font-bold ${
                              sellDiff !== null && sellDiff > 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : sellDiff !== null && sellDiff < 0
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-base-content"
                            }`}
                          >
                            {h.new_selling_price != null ? formatCurrency(h.new_selling_price) : "—"}
                          </span>
                          {renderInlineDelta(sellDiff)}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-base-content/70">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={mrpDiff ? "line-through text-base-content/45" : ""}>
                            {h.old_mrp != null ? formatCurrency(h.old_mrp, "INR", false) : "—"}
                          </span>
                          <span>→</span>
                          <span
                            className={`font-bold ${
                              mrpDiff !== null && mrpDiff > 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : mrpDiff !== null && mrpDiff < 0
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-base-content"
                            }`}
                          >
                            {h.new_mrp != null ? formatCurrency(h.new_mrp, "INR", false) : "—"}
                          </span>
                          {renderInlineDelta(mrpDiff)}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-base-content/70">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={costDiff ? "line-through text-base-content/45" : ""}>
                              {h.old_cost_price != null ? formatCurrency(h.old_cost_price, "INR", false) : "—"}
                            </span>
                            <span>→</span>
                            <span
                              className={`font-bold ${
                                costDiff !== null && costDiff > 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : costDiff !== null && costDiff < 0
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-base-content"
                              }`}
                            >
                              {h.new_cost_price != null ? formatCurrency(h.new_cost_price, "INR", false) : "—"}
                            </span>
                            {renderInlineDelta(costDiff)}
                          </div>
                          {purDiff !== null && purDiff !== 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-base-content/60">
                              <span>Pur:</span>
                              <span className="line-through text-base-content/45">
                                {h.old_purchase_price != null
                                  ? formatCurrency(h.old_purchase_price, "INR", false)
                                  : "—"}
                              </span>
                              <span>→</span>
                              <span className="font-bold text-base-content">
                                {h.new_purchase_price != null
                                  ? formatCurrency(h.new_purchase_price, "INR", false)
                                  : "—"}
                              </span>
                              {renderInlineDelta(purDiff)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-base-content/80 max-w-[200px] truncate">
                        {h.reason || "—"}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold text-base-content/75">
                        {h.changed_by_name || "System"}
                      </td>
                    </tr>
                  );
                })}
                    </tbody>
                  </table>
                </div>

                {filteredHistory.length > 5 && (
                  <div className="pt-1">
                    <Pagination
                      currentPage={safeHistoryPage}
                      totalItems={filteredHistory.length}
                      pageSize={historyPageSize}
                      pageSizeOptions={[5, 10, 20, 50]}
                      onPageChange={setHistoryPage}
                      onPageSizeChange={(nextSize) => {
                        setHistoryPageSize(Number(nextSize) || 10);
                        setHistoryPage(1);
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </AnimatedTabContent>
        </div>
      </div>

      {/* Add / Edit Price Modal */}
      {isRendered && (
        <div
          className={backdropClasses}
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-lg rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-base-content">
                  {modal.mode === "edit" ? "Update Price Tier" : "Set Variant SKU Price Tier"}
                </h3>
                <p className="text-xs text-base-content/60">
                  Changes automatically expire overlapping prior active rates and write an audit log.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePrice} className="p-6 space-y-4">
              {modal.mode === "add" && (
                <FormSelect
                  label="Target Size / Unit SKU *"
                  value={form.variant_item_id}
                  options={items.map((it) => ({
                    value: String(it.id),
                    label: `${it.size?.name || "Standard"} (${it.sku})`,
                    sub: it.unit?.name,
                  }))}
                  onChange={(val) => setForm((p) => ({ ...p, variant_item_id: val }))}
                />
              )}

              <FormSelect
                label="Price Tier *"
                value={form.price_type}
                options={PRICE_TYPE_OPTIONS}
                onChange={(val) => setForm((p) => ({ ...p, price_type: val }))}
                searchable={false}
              />

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-base-content/75">MRP (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.mrp}
                    onChange={(e) => setForm((p) => ({ ...p, mrp: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 font-mono focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-base-content/75">Selling Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.selling_price}
                    onChange={(e) => setForm((p) => ({ ...p, selling_price: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 font-mono focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-base-content/75">Cost Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost_price}
                    onChange={(e) => setForm((p) => ({ ...p, cost_price: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 font-mono focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-base-content/75">Purchase Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.purchase_price}
                    onChange={(e) => setForm((p) => ({ ...p, purchase_price: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 font-mono focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-base-content/75">Min Selling Floor (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.min_selling_price}
                    onChange={(e) => setForm((p) => ({ ...p, min_selling_price: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 font-mono focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-base-content/75">Audit Reason</label>
                  <input
                    type="text"
                    value={form.reason}
                    onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                    placeholder="e.g. Festive Season Revision"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 font-semibold">
                  {formError}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClose}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="clip-six" size="sm" icon={Check} loading={isSaving}>
                  {isSaving ? "Saving..." : "Save Price & Log Audit"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
