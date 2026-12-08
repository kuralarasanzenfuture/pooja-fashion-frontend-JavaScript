import React from "react";

export default function ProductsSkeleton({ viewMode = "table" }) {
  if (viewMode === "cards") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="bg-base-100 rounded-3xl border border-base-300 p-4 space-y-3 animate-pulse"
          >
            <div className="w-full h-36 bg-base-200 rounded-2xl" />
            <div className="h-4 bg-base-200 rounded-lg w-3/4" />
            <div className="h-3 bg-base-200 rounded-lg w-1/2" />
            <div className="pt-3 border-t border-base-200 flex justify-between items-center">
              <div className="h-4 bg-base-200 rounded w-16" />
              <div className="h-4 bg-base-200 rounded w-12" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300 overflow-hidden shadow-2xs">
      <div className="p-4 space-y-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 py-3 animate-pulse">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-base-200 shrink-0" />
              <div className="space-y-2">
                <div className="h-4 bg-base-200 rounded-md w-40" />
                <div className="h-3 bg-base-200 rounded-md w-24" />
              </div>
            </div>
            <div className="h-4 bg-base-200 rounded-md w-28 hidden md:block" />
            <div className="h-4 bg-base-200 rounded-md w-20 hidden lg:block" />
            <div className="h-4 bg-base-200 rounded-md w-16" />
            <div className="h-6 bg-base-200 rounded-full w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

