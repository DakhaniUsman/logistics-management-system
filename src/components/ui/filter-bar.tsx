"use client";

import React, { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "./button";
import { SearchInput } from "./search-input";
import { cn } from "@/lib/utils";

export interface FilterBarProps {
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  primaryFilters?: React.ReactNode;
  advancedFilters?: React.ReactNode;
  activeFilterCount?: number;
  onResetFilters?: () => void;
  actions?: React.ReactNode;
  className?: string;
}

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search by ID, customer, or route...",
  primaryFilters,
  advancedFilters,
  activeFilterCount = 0,
  onResetFilters,
  actions,
  className,
}: FilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <div
      className={cn(
        "bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-3.5 space-y-3",
        className
      )}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 flex-wrap">
          {onSearchChange !== undefined && (
            <SearchInput
              value={searchValue || ""}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
            />
          )}
          {primaryFilters}
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {advancedFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={SlidersHorizontal}
              onClick={() => setShowAdvanced((v) => !v)}
            >
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </Button>
          )}
          {activeFilterCount > 0 && onResetFilters && (
            <Button type="button" variant="ghost" size="sm" icon={X} onClick={onResetFilters}>
              Reset
            </Button>
          )}
          {actions}
        </div>
      </div>

      {showAdvanced && advancedFilters && (
        <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {advancedFilters}
        </div>
      )}
    </div>
  );
}
