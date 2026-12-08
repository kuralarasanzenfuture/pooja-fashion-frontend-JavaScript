import React from "react";

export default function ProductPricesSkeleton({ viewMode = "table", count = 6 }) {
  if (viewMode === "cards") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-pulse">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="p-5 rounded-3xl bg-base-100 border border-base-200 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="h-5 w-20 bg-base-200 rounded-full" />
              <div className="h-5 w-10 bg-base-200 rounded-full" />
            </div>
            <div className="space-y-1.5">
              <div className="h-4 w-3/4 bg-base-200 rounded" />
              <div className="h-3 w-1/2 bg-base-200 rounded" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="h-12 bg-base-200 rounded-xl" />
              <div className="h-12 bg-base-200 rounded-xl" />
              <div className="h-12 bg-base-200 rounded-xl" />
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
            <div className="space-y-1.5 flex-1">
              <div className="h-4 bg-base-200 rounded w-52" />
              <div className="h-3 bg-base-200 rounded w-32" />
            </div>
            <div className="h-5 bg-base-200 rounded w-24 hidden sm:block" />
            <div className="h-5 bg-base-200 rounded w-24 hidden md:block" />
            <div className="h-6 bg-base-200 rounded-full w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
