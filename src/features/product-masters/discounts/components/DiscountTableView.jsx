import React from "react";
import {
  Eye,
  Edit2,
  Trash2,
  Calculator,
  Layers,
  Tag,
  Calendar,
  ExternalLink,
} from "lucide-react";
import DiscountCouponTicket from "./DiscountCouponTicket.jsx";
import {
  formatCurrency,
  computeCampaignStatusClient,
  getCampaignStatusMeta,
  formatDateTimeDisplay,
} from "../utils/discountHelper.js";

/**
 * DiscountTableView Component
 * Structured high-clarity table featuring multi-colored perforated coupon tickets per row.
 */
export default function DiscountTableView({
  discounts = [],
  onInspect,
  onOpenPage,
  onEdit,
  onDelete,
  onToggleStatus,
  onCalculate,
  onCopyCode,
  copiedKey = null,
  statusUpdatingId = null,
}) {
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-3 text-center w-14">ID</th>
              <th className="py-3.5 px-3 min-w-[330px]">Coupon Ticket</th>
              <th className="py-3.5 px-3">Guardrails</th>
              <th className="py-3.5 px-3">Schedule</th>
              <th className="py-3.5 px-3 text-center">Lifecycle</th>
              <th className="py-3.5 px-3 text-center">Priority & Stack</th>
              <th className="py-3.5 px-3 text-center">Active</th>
              <th className="py-3.5 px-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-base-200 text-xs">
            {discounts.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-base-content/50">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Tag className="w-8 h-8 text-base-content/30" />
                    <p className="font-semibold text-sm">No promotional discounts found</p>
                    <p className="text-xs text-base-content/40">
                      Adjust filters or create a new promotional rule.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              discounts.map((d, idx) => {
                const status = computeCampaignStatusClient(d);
                const statusMeta = getCampaignStatusMeta(status);
                const isUpdating = String(statusUpdatingId) === String(d.id);
                const isCopied = copiedKey === `code-${d.id}` || copiedKey === d.discount_code;

                return (
                  <tr key={d.id} className="hover:bg-base-200/35 transition-colors group">
                    {/* ID */}
                    <td className="py-3 px-3 text-center font-mono text-[11px] font-bold text-base-content/60 align-middle">
                      #{d.id}
                    </td>

                    {/* Colored Coupon Ticket */}
                    <td className="py-2.5 px-3 min-w-[330px] max-w-[390px]">
                      <DiscountCouponTicket
                        discount={d}
                        colorIndex={idx}
                        variant="table"
                        isCopied={isCopied}
                        onCopyCode={(item) => onCopyCode?.(item, `code-${item.id}`)}
                        onInspect={onInspect}
                        subtitle={d.company_name || `Company #${d.company_id}`}
                        stubFooter={
                          onCalculate ? (
                            <button
                              type="button"
                              onClick={() => onCalculate(d)}
                              className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-base-100/95 hover:bg-primary hover:text-primary-content text-base-content border border-base-300/80 shadow-2xs transition-colors cursor-pointer"
                            >
                              Test
                            </button>
                          ) : null
                        }
                      />
                    </td>

                    {/* Conditions / Guardrails */}
                    <td className="py-3 px-3 whitespace-nowrap align-middle">
                      <div className="space-y-0.5 font-mono text-[11px]">
                        <div className="text-base-content/80">
                          <span className="font-sans text-base-content/50">Min Qty: </span>
                          <span className="font-bold">{d.minimum_quantity ?? 1}</span>
                        </div>
                        <div className="text-base-content/80">
                          <span className="font-sans text-base-content/50">Max Cap: </span>
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            {d.maximum_discount !== null && d.maximum_discount !== undefined
                              ? formatCurrency(d.maximum_discount)
                              : "Unlimited"}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Validity Window */}
                    <td className="py-3 px-3 whitespace-nowrap align-middle">
                      {d.start_at || d.end_at ? (
                        <div className="text-[11px] space-y-0.5">
                          <div className="flex items-center gap-1 text-base-content/75">
                            <Calendar className="w-3 h-3 text-base-content/40 shrink-0" />
                            <span>
                              From: {d.start_at ? formatDateTimeDisplay(d.start_at) : "Immediately"}
                            </span>
                          </div>
                          <div className="text-base-content/55 pl-4">
                            Ends: {d.end_at ? formatDateTimeDisplay(d.end_at) : "No expiry"}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-base-200/70 text-base-content/60 border border-base-300">
                          Always Valid
                        </span>
                      )}
                    </td>

                    {/* Computed Campaign Lifecycle Status */}
                    <td className="py-3 px-3 text-center whitespace-nowrap align-middle">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.pillClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor} ${
                            status === "ACTIVE" ? "animate-pulse" : ""
                          }`}
                        />
                        <span>{statusMeta.label}</span>
                      </span>
                    </td>

                    {/* Priority & Stackability */}
                    <td className="py-3 px-3 text-center whitespace-nowrap align-middle">
                      <div className="inline-flex items-center gap-1.5">
                        <div
                          className="tooltip tooltip-top"
                          data-tip="Evaluation priority (higher runs first)"
                        >
                          <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-base-200 text-base-content/80 border border-base-300">
                            P{d.priority ?? 0}
                          </span>
                        </div>
                        {d.is_stackable ? (
                          <div
                            className="tooltip tooltip-top"
                            data-tip="Can combine with other discounts"
                          >
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                              <Layers className="w-3 h-3" /> Stack
                            </span>
                          </div>
                        ) : (
                          <div
                            className="tooltip tooltip-top"
                            data-tip="Exclusive: cannot combine with other offers"
                          >
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-base-200/60 text-base-content/55 border border-base-300">
                              Exclusive
                            </span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Active Switch */}
                    <td className="py-3 px-3 text-center whitespace-nowrap align-middle">
                      <div
                        className="tooltip tooltip-top"
                        data-tip={
                          d.is_active
                            ? "Active: Click to pause campaign"
                            : "Paused: Click to enable campaign"
                        }
                      >
                        <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(d.is_active)}
                            onChange={() => onToggleStatus?.(d)}
                            disabled={isUpdating}
                            className="toggle toggle-success toggle-sm cursor-pointer"
                            aria-label={`Toggle active status for ${d.discount_name}`}
                          />
                        </label>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-right whitespace-nowrap align-middle">
                      <div className="flex items-center justify-end gap-1">
                        {onCalculate && (
                          <div className="tooltip tooltip-left" data-tip="Test in Calculator">
                            <button
                              type="button"
                              onClick={() => onCalculate(d)}
                              className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            >
                              <Calculator className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {onInspect && (
                          <div className="tooltip tooltip-left" data-tip="Quick Preview">
                            <button
                              type="button"
                              onClick={() => onInspect(d)}
                              className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {onOpenPage && (
                          <div className="tooltip tooltip-left" data-tip="Open Campaign Details">
                            <button
                              type="button"
                              onClick={() => onOpenPage(d)}
                              className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {onEdit && (
                          <div className="tooltip tooltip-left" data-tip="Edit Discount">
                            <button
                              type="button"
                              onClick={() => onEdit(d)}
                              className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {onDelete && (
                          <div
                            className="tooltip tooltip-left tooltip-error"
                            data-tip="Delete Discount"
                          >
                            <button
                              type="button"
                              onClick={() => onDelete(d)}
                              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
