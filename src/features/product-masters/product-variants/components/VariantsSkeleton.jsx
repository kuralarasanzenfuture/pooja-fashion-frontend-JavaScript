import React from "react";

export default function VariantsSkeleton({ viewMode = "table" }) {
  if (viewMode === "card" || viewMode === "cards") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-3xl border border-base-300 bg-base-100 p-5 space-y-4 animate-pulse"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-base-300 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-base-300 rounded-lg" />
                <div className="h-3 w-1/2 bg-base-200 rounded-lg" />
              </div>
            </div>
            <div className="h-12 bg-base-200 rounded-2xl" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-12 bg-base-200 rounded-2xl" />
              <div className="h-12 bg-base-200 rounded-2xl" />
            </div>
            <div className="h-9 bg-base-200 rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300 overflow-hidden shadow-2xs animate-pulse">
      <div className="p-4 border-b border-base-300 bg-base-200/40 flex gap-4">
        <div className="h-4 w-32 bg-base-300 rounded" />
        <div className="h-4 w-24 bg-base-300 rounded" />
        <div className="h-4 w-28 bg-base-300 rounded" />
        <div className="h-4 w-24 bg-base-300 rounded ml-auto" />
      </div>
      <div className="divide-y divide-base-200">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-base-300 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-52 bg-base-300 rounded" />
              <div className="h-3 w-36 bg-base-200 rounded" />
            </div>
            <div className="h-8 w-36 bg-base-200 rounded-xl hidden md:block" />
            <div className="h-8 w-28 bg-base-200 rounded-xl hidden lg:block" />
            <div className="h-8 w-24 bg-base-300 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
