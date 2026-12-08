import React from "react";

/**
 * DiscountsSkeleton Component
 * Loading placeholders for Table and Cards view modes.
 */
export default function DiscountsSkeleton({ viewMode = "table", count = 5 }) {
  if (viewMode === "cards") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4 animate-pulse">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="h-40 rounded-2xl bg-base-100 border border-base-200 grid grid-cols-[68%_32%] shadow-xs overflow-hidden"
          >
            <div className="p-4 space-y-3">
              <div className="h-4 bg-base-200 rounded w-1/2" />
              <div className="h-3 bg-base-200 rounded w-3/4" />
              <div className="h-6 bg-base-200 rounded-full w-28" />
            </div>
            <div className="p-4 border-l-2 border-dashed border-base-200 flex flex-col items-center justify-center gap-2">
              <div className="h-7 bg-base-200 rounded w-16" />
              <div className="h-6 bg-base-200 rounded-full w-20" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs animate-pulse">
      <div className="p-4 border-b border-base-200 flex items-center justify-between">
        <div className="h-4 bg-base-200 rounded w-48" />
        <div className="h-4 bg-base-200 rounded w-24" />
      </div>
      <div className="divide-y divide-base-200">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            <div className="h-4 w-8 bg-base-200 rounded shrink-0" />
            <div className="h-[74px] w-80 max-w-full rounded-xl border border-base-200 grid grid-cols-[69%_31%] shrink-0">
              <div className="p-2.5 space-y-2">
                <div className="h-3.5 bg-base-200 rounded w-3/4" />
                <div className="h-3 bg-base-200 rounded w-1/2" />
              </div>
              <div className="p-2 border-l-2 border-dashed border-base-200 flex flex-col items-center justify-center gap-1">
                <div className="h-5 w-12 bg-base-200 rounded" />
                <div className="h-2.5 w-14 bg-base-200 rounded" />
              </div>
            </div>
            <div className="h-4 bg-base-200 rounded w-24 hidden md:block" />
            <div className="h-6 bg-base-200 rounded-full w-20 hidden sm:block" />
            <div className="flex items-center gap-1.5">
              <div className="w-7 h-7 bg-base-200 rounded-lg" />
              <div className="w-7 h-7 bg-base-200 rounded-lg" />
              <div className="w-7 h-7 bg-base-200 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
