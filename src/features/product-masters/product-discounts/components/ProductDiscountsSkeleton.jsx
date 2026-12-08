import React from "react";

export default function ProductDiscountsSkeleton({ viewMode = "table", count = 6 }) {
  if (viewMode === "cards") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4 animate-pulse">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="p-3.5 rounded-3xl bg-base-100 border border-base-200 space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-28 bg-base-200 rounded-full" />
                <div className="h-4 w-3/4 bg-base-200 rounded" />
              </div>
              <div className="h-5 w-10 bg-base-200 rounded-full" />
            </div>
            <div className="h-32 rounded-2xl border border-base-200 grid grid-cols-[68%_32%]">
              <div className="p-3 space-y-2.5">
                <div className="h-4 bg-base-200 rounded w-1/2" />
                <div className="h-3 bg-base-200 rounded w-2/3" />
                <div className="h-6 bg-base-200 rounded-full w-24" />
              </div>
              <div className="p-3 border-l-2 border-dashed border-base-200 flex flex-col items-center justify-center gap-2">
                <div className="h-6 w-14 bg-base-200 rounded" />
                <div className="h-6 w-16 bg-base-200 rounded-full" />
              </div>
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
              <div className="h-4 bg-base-200 rounded w-44" />
              <div className="h-3 bg-base-200 rounded w-28" />
            </div>
            <div className="h-[74px] w-72 rounded-xl border border-base-200 grid grid-cols-[69%_31%] hidden sm:grid shrink-0">
              <div className="p-2.5 space-y-2">
                <div className="h-3.5 bg-base-200 rounded w-3/4" />
                <div className="h-3 bg-base-200 rounded w-1/2" />
              </div>
              <div className="p-2 border-l-2 border-dashed border-base-200 flex flex-col items-center justify-center gap-1">
                <div className="h-5 w-12 bg-base-200 rounded" />
                <div className="h-2.5 w-14 bg-base-200 rounded" />
              </div>
            </div>
            <div className="h-5 bg-base-200 rounded-full w-20 hidden lg:block" />
            <div className="h-6 bg-base-200 rounded-full w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

