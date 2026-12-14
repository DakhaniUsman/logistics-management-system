"use client";

import React from "react";
import { Search, Download, RefreshCw, X } from "lucide-react";
import { Button } from "./button";

export interface TableToolbarProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  searchPlaceholder?: string;
  onRefresh?: () => void;
  onExport?: () => void;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
}

export function TableToolbar({
  searchTerm,
  onSearchChange,
  searchPlaceholder = "Search records...",
  onRefresh,
  onExport,
  filters,
  actions,
}: TableToolbarProps) {
  return (
    <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900">
      <div className="relative flex-1 max-w-sm">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full h-9 pl-9 pr-8 text-[13px] bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-md outline-none focus:border-[#2563EB] dark:focus:border-blue-400 focus:ring-2 focus:ring-[#2563EB]/20 transition-colors text-[#172033] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#172033] dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {filters}

        {onExport && (
          <Button variant="outline" size="sm" icon={Download} onClick={onExport}>
            Export
          </Button>
        )}

        {onRefresh && (
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={onRefresh}>
            Refresh
          </Button>
        )}

        {actions}
      </div>
    </div>
  );
}
