"use client";

import React, { useState } from "react";
import { TableColumn } from "@/types/common";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FolderOpen,
} from "lucide-react";
import { TableToolbar } from "./table-toolbar";
import { TableSkeletonRows } from "./skeleton";

interface DataTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  searchPlaceholder?: string;
  searchKey?: keyof T | ((row: T) => string);
  onRowClick?: (row: T) => void;
  actions?: React.ReactNode;
  filters?: React.ReactNode;
  isLoading?: boolean;
  emptyMessage?: string;
  emptyAction?: React.ReactNode;
  pageSize?: number;
  onRefresh?: () => void;
  onExport?: () => void;
  hideToolbar?: boolean;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  searchPlaceholder = "Search records...",
  searchKey,
  onRowClick,
  actions,
  filters,
  isLoading = false,
  emptyMessage = "No matching records found.",
  emptyAction,
  pageSize = 10,
  onRefresh,
  onExport,
  hideToolbar = false,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const filteredData = data.filter((row) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    if (typeof searchKey === "function") {
      return searchKey(row).toLowerCase().includes(q);
    }
    if (searchKey && row[searchKey]) {
      return String(row[searchKey]).toLowerCase().includes(q);
    }
    return JSON.stringify(row).toLowerCase().includes(q);
  });

  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortKey) return 0;
    const valA = (a as Record<string, unknown>)[sortKey];
    const valB = (b as Record<string, unknown>)[sortKey];
    if (valA === valB) return 0;
    if (valA === undefined || valA === null) return 1;
    if (valB === undefined || valB === null) return -1;
    if (String(valA) < String(valB)) return sortOrder === "asc" ? -1 : 1;
    if (String(valA) > String(valB)) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedData.length / pageSize) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const paginatedData = sortedData.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      if (sortOrder === "asc") setSortOrder("desc");
      else {
        setSortKey(null);
        setSortOrder("asc");
      }
    } else {
      setSortKey(key);
      setSortOrder("asc");
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden">
      {!hideToolbar && (
        <TableToolbar
          searchTerm={searchTerm}
          onSearchChange={(t) => {
            setSearchTerm(t);
            setCurrentPage(1);
          }}
          searchPlaceholder={searchPlaceholder}
          filters={filters}
          actions={actions}
          onRefresh={onRefresh}
          onExport={onExport}
        />
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px] text-[#172033] dark:text-slate-200 logistics-table">
          <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 text-[#64748B] dark:text-slate-400 text-[12px] font-medium border-b border-[#E2E8F0] dark:border-slate-800">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "px-4 py-3 font-medium select-none whitespace-nowrap",
                    col.sortable && "cursor-pointer hover:text-[#172033] dark:hover:text-slate-200",
                    col.className
                  )}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <div className="inline-flex items-center gap-1.5">
                    <span>{col.header}</span>
                    {col.sortable && (
                      <span className="shrink-0">
                        {sortKey === col.key ? (
                          sortOrder === "asc" ? (
                            <ArrowUp className="w-3.5 h-3.5 text-[#2563EB]" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-[#2563EB]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 text-[#94A3B8]" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {isLoading ? (
              <TableSkeletonRows rows={Math.min(pageSize, 6)} cols={columns.length} />
            ) : paginatedData.length > 0 ? (
              paginatedData.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={cn(
                    "transition-colors",
                    onRowClick && "cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50"
                  )}
                >
                  {columns.map((col) => {
                    const renderer = col.render || col.accessor;
                    return (
                      <td
                        key={col.key}
                        className={cn("px-4 py-3 whitespace-nowrap align-middle", col.className)}
                      >
                        {renderer
                          ? renderer(row)
                          : ((row as Record<string, unknown>)[col.key] as React.ReactNode)}
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-[#F1F5F9] dark:bg-slate-800 flex items-center justify-center text-[#94A3B8]">
                      <FolderOpen className="w-5 h-5" />
                    </div>
                    <p className="text-[13px] font-medium text-[#172033] dark:text-slate-200">
                      {emptyMessage}
                    </p>
                    {searchTerm && (
                      <p className="text-[12px] text-[#64748B]">
                        Try clearing or adjusting your search query.
                      </p>
                    )}
                    {emptyAction && <div className="mt-2">{emptyAction}</div>}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {sortedData.length > 0 && (
        <div className="px-4 py-2.5 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px] text-[#64748B] dark:text-slate-400 bg-[#F8FAFC] dark:bg-slate-900/50">
          <div>
            Showing{" "}
            <span className="font-medium text-[#172033] dark:text-slate-200">
              {(safePage - 1) * pageSize + 1}
            </span>
            –
            <span className="font-medium text-[#172033] dark:text-slate-200">
              {Math.min(safePage * pageSize, sortedData.length)}
            </span>{" "}
            of{" "}
            <span className="font-medium text-[#172033] dark:text-slate-200">
              {sortedData.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 1 || isLoading}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="p-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-medium text-[#172033] dark:text-slate-200 tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages || isLoading}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="p-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
