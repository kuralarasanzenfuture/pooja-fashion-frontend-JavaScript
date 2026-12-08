import React from "react";

/**
 * PriceHistorySkeleton Component
 * Shimmer placeholders for Table and Timeline view modes.
 */
export default function PriceHistorySkeleton({ viewMode = "table", count = 6 }) {
  if (viewMode === "timeline") {
    return (
      <div className="space-y-4 animate-pulse">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="rounded-3xl bg-base-100 border border-base-200 p-5 space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-base-200 shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-4 bg-base-200 rounded w-48" />
                  <div className="h-3 bg-base-200 rounded w-32" />
                </div>
              </div>
              <div className="h-6 bg-base-200 rounded-full w-24" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="h-14 bg-base-200 rounded-2xl" />
              <div className="h-14 bg-base-200 rounded-2xl" />
              <div className="h-14 bg-base-200 rounded-2xl" />
              <div className="h-14 bg-base-200 rounded-2xl" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs animate-pulse">
      <div className="p-4 border-b border-base-200 flex items-center justify-between">
        <div className="h-4 bg-base-200 rounded w-56" />
        <div className="h-4 bg-base-200 rounded w-28" />
      </div>
      <div className="divide-y divide-base-200">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-1.5 w-44">
              <div className="h-3.5 bg-base-200 rounded w-32" />
              <div className="h-3 bg-base-200 rounded w-24" />
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="h-4 bg-base-200 rounded w-48" />
              <div className="h-3 bg-base-200 rounded w-32" />
            </div>
            <div className="h-5 bg-base-200 rounded w-36 hidden md:block" />
            <div className="h-6 bg-base-200 rounded-full w-20" />
            <div className="flex items-center gap-1.5">
              <div className="w-7 h-7 bg-base-200 rounded-lg" />
              <div className="w-7 h-7 bg-base-200 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
