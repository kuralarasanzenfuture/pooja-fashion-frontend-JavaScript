import React, { useState } from "react";
import { HelpCircle, ChevronDown, Layers } from "lucide-react";
import {
  STANDARD_DISCOUNT_TEMPLATES,
  formatDiscountValue,
  formatCurrency,
} from "../utils/discountHelper.js";

/**
 * DiscountGuidanceHints Component
 * Collapsible reference guide showing standard retail promotional rules, caps, priority & stacking behavior.
 */
export default function DiscountGuidanceHints({
  defaultOpen = false,
  collapsible = true,
  compact = false,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="rounded-3xl border border-primary/20 bg-primary/5 p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-black text-base-content tracking-tight uppercase">
              Discounts – Campaign Rules, Priority & Stacking Guide
            </h4>
            <p className="text-[11px] text-base-content/60 font-medium">
              Standard promotional templates, max cap guardrails, and POS checkout evaluation order
            </p>
          </div>
        </div>

        {collapsible && (
          <div className="tooltip tooltip-left" data-tip={isOpen ? "Collapse guide" : "Expand guide"}>
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="p-1.5 rounded-xl hover:bg-primary/10 text-primary transition-colors cursor-pointer"
              aria-label="Toggle campaign guidance"
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
        )}
      </div>

      {isOpen && (
        <div className="space-y-4 pt-1 animate-in fade-in-50 duration-150">
          <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100 shadow-xs">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-base-200 bg-base-200/60 text-[11px] font-bold uppercase tracking-wider text-base-content/70">
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Campaign</th>
                  <th className="py-2.5 px-3 text-center">Offer</th>
                  <th className="py-2.5 px-3 text-center">Min Qty</th>
                  <th className="py-2.5 px-3 text-center">Max Cap</th>
                  <th className="py-2.5 px-3 text-center">Priority / Stack</th>
                  {!compact && <th className="py-2.5 px-3">Retail Use Case</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200 font-mono text-[11px]">
                {STANDARD_DISCOUNT_TEMPLATES.map((tpl) => (
                  <tr key={tpl.discount_code} className="hover:bg-base-200/40 transition-colors">
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-base-content bg-base-200/80 px-2 py-0.5 rounded border border-base-300">
                        {tpl.discount_code}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-sans font-bold text-base-content">
                      {tpl.discount_name}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-primary">
                      {formatDiscountValue(tpl.discount_type, tpl.discount_value)}
                    </td>
                    <td className="py-2.5 px-3 text-center text-base-content/80">
                      {tpl.minimum_quantity ?? "—"}
                    </td>
                    <td className="py-2.5 px-3 text-center text-base-content/80">
                      {tpl.maximum_discount ? formatCurrency(tpl.maximum_discount) : "No cap"}
                    </td>
                    <td className="py-2.5 px-3 text-center font-sans">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-base-200 text-base-content/80 mr-1">
                        P{tpl.priority}
                      </span>
                      {tpl.is_stackable && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                          <Layers className="w-2.5 h-2.5" /> Stackable
                        </span>
                      )}
                    </td>
                    {!compact && (
                      <td className="py-2.5 px-3 font-sans text-base-content/70">{tpl.usage}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-base-content/75">
            <div className="p-3.5 rounded-2xl bg-base-100 border border-base-200">
              <strong className="font-bold text-base-content block mb-1">Priority Order (DESC)</strong>
              When multiple promotions are checked at POS, higher-priority campaigns execute first; non-stackable exclusive rules block lower-priority offers once applied.
            </div>
            <div className="p-3.5 rounded-2xl bg-base-100 border border-base-200">
              <strong className="font-bold text-base-content block mb-1">Maximum Cap Guardrail</strong>
              Percentage discounts can enforce a hard <code className="font-mono text-primary">maximum_discount</code> rupee ceiling per bill to protect couture margins.
            </div>
            <div className="p-3.5 rounded-2xl bg-base-100 border border-base-200">
              <strong className="font-bold text-base-content block mb-1">Automated Schedule Window</strong>
              Campaigns with <code className="font-mono text-primary">start_at</code> / <code className="font-mono text-primary">end_at</code> automatically transition across Scheduled, Live, and Expired states.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
